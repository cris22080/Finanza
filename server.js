const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const marketDataService = require('./market_data_service');
const marketProviders = require('./market_provider_service');
const portfolioDb = require('./portfolio_db');
const aiAgent = require('./ai_agent_interface');

function loadLocalEnvironment() {
  const envFile = path.join(__dirname, '.env');
  if (!fs.existsSync(envFile)) return;
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[1] in process.env) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}
loadLocalEnvironment();

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');
const SESSION_DAYS = 7;
const sessions = new Map();
const loginAttempts = new Map();
const startedAt = Date.now();
const publicFiles = new Set(['/index.html', '/styles.css', '/app.js']);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify({ users: [] }, null, 2));

function readStore() { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
function writeStore(store) {
  const temp = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(store, null, 2), { mode: 0o600 });
  fs.renameSync(temp, DATA_FILE);
}
function response(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(JSON.stringify(data));
}
function message(res, status, error, extra = {}) { return response(res, status, { error, ...extra }); }
function localAddresses() {
  return Object.values(os.networkInterfaces()).flatMap(items => items || [])
    .filter(item => item.family === 'IPv4' && !item.internal)
    .map(item => item.address);
}
function requestIsSecure(req) {
  return Boolean(req.socket.encrypted) || isTrustedHttpsProxy(req);
}
function isTrustedHttpsProxy(req) {
  if (process.env.TRUST_PROXY_TLS !== '1' || req.headers['x-forwarded-proto'] !== 'https') return false;
  const expected = process.env.TRUST_PROXY_SECRET || '';
  const supplied = req.headers['x-lume-proxy-secret'] || '';
  if (!expected || !supplied) return false;
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && crypto.timingSafeEqual(expectedBytes, suppliedBytes);
}
function isLoopback(req) {
  return /^(::1|::ffff:127\.|127\.)/.test(req.socket.remoteAddress || '');
}
function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map(item => item.trim().split(/=(.*)/s).slice(0, 2)).filter(([key, value]) => key && value !== undefined));
}
function authCookie(token, secure) {
  return `lume_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure ? '; Secure' : ''}`;
}
function currentUser(req) {
  const token = parseCookies(req.headers.cookie).lume_session;
  const session = token && sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  const user = readStore().users.find(item => item.id === session.userId);
  return user ? { token, user } : null;
}
function requireUser(req, res) {
  const session = currentUser(req);
  if (!session) { message(res, 401, 'Accedi per continuare.'); return null; }
  return session;
}
function secureAccountRoute(req, res) {
  const origin = req.headers.origin;
  if (origin) {
    try {
      const requestHost = isTrustedHttpsProxy(req) ? (req.headers['x-forwarded-host'] || req.headers.host) : req.headers.host;
      if (new URL(origin).host !== requestHost) { message(res, 403, 'Origine non consentita.'); return false; }
    } catch { message(res, 403, 'Origine non valida.'); return false; }
  } else if (['POST', 'PATCH', 'DELETE'].includes(req.method)) {
    message(res, 403, 'Richiesta senza origine verificabile.'); return false;
  }
  if (!requestIsSecure(req) && !isLoopback(req)) { message(res, 426, 'Per accedere da remoto serve HTTPS.'); return false; }
  return true;
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 24_000) { reject(Object.assign(new Error('Richiesta troppo grande.'), { status: 413 })); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); }
      catch { reject(Object.assign(new Error('Corpo JSON non valido.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function cleanString(value, maxLength) { return String(value || '').trim().slice(0, maxLength); }
function hashPassword(password, salt) { return crypto.scryptSync(password, salt, 64); }
function allowedAuthAttempt(ip) {
  const record = loginAttempts.get(ip);
  if (!record || Date.now() - record.since > 15 * 60_000) { loginAttempts.set(ip, { since: Date.now(), count: 0 }); return true; }
  return record.count < 12;
}
function noteAuthFailure(ip) {
  const record = loginAttempts.get(ip) || { since: Date.now(), count: 0 };
  record.count += 1;
  loginAttempts.set(ip, record);
}
function mintSession(userId, req, res) {
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, { userId, expiresAt: Date.now() + SESSION_DAYS * 86400_000 });
  res.setHeader('Set-Cookie', authCookie(token, requestIsSecure(req)));
}
function safeUser(user) { return { id: user.id, username: user.username, simulations: user.simulations.length }; }
function newSimulation(name, currency = 'EUR', initialCash = 25000) {
  return {
    id: crypto.randomUUID(), name, currency, initialCash,
    cash: initialCash, holdings: [], trades: [], createdAt: new Date().toISOString(),
  };
}
function normalizeSymbol(raw) { return cleanString(raw, 50).toUpperCase(); }

const starterMarkets = [
  ['Apple Inc.', 'NASDAQ:AAPL', 'AAPL', 'NASDAQ', 'Equity', 'USD'],
  ['Microsoft Corporation', 'NASDAQ:MSFT', 'MSFT', 'NASDAQ', 'Equity', 'USD'],
  ['NVIDIA Corporation', 'NASDAQ:NVDA', 'NVDA', 'NASDAQ', 'Equity', 'USD'],
  ['Amazon.com, Inc.', 'NASDAQ:AMZN', 'AMZN', 'NASDAQ', 'Equity', 'USD'],
  ['Alphabet Inc.', 'NASDAQ:GOOGL', 'GOOGL', 'NASDAQ', 'Equity', 'USD'],
  ['Meta Platforms, Inc.', 'NASDAQ:META', 'META', 'NASDAQ', 'Equity', 'USD'],
  ['Tesla, Inc.', 'NASDAQ:TSLA', 'TSLA', 'NASDAQ', 'Equity', 'USD'],
  ['JPMorgan Chase & Co.', 'NYSE:JPM', 'JPM', 'NYSE', 'Equity', 'USD'],
  ['Enel S.p.A.', 'MIL:ENEL', 'ENEL', 'MTA', 'Equity', 'EUR'],
  ['Eni S.p.A.', 'MIL:ENI', 'ENI', 'MTA', 'Equity', 'EUR'],
  ['Intesa Sanpaolo', 'MIL:ISP', 'ISP', 'MTA', 'Equity', 'EUR'],
  ['UniCredit S.p.A.', 'MIL:UCG', 'UCG', 'MTA', 'Equity', 'EUR'],
  ['Stellantis N.V.', 'MIL:STLAM', 'STLAM', 'MTA', 'Equity', 'EUR'],
  ['STMicroelectronics', 'MIL:STM', 'STM', 'MTA', 'Equity', 'EUR'],
  ['Vanguard FTSE All-World UCITS ETF', 'MIL:VWCE', 'VWCE', 'MTA', 'ETF', 'EUR'],
  ['iShares Core MSCI World UCITS ETF', 'MIL:SWDA', 'SWDA', 'MTA', 'ETF', 'EUR'],
  ['iShares Core S&P 500 UCITS ETF', 'MIL:CSSPX', 'CSSPX', 'MTA', 'ETF', 'EUR'],
  ['Vanguard S&P 500 UCITS ETF', 'MIL:VUSA', 'VUSA', 'MTA', 'ETF', 'EUR'],
  ['BTP benchmark 10 anni', 'TVC:IT10Y', 'IT10Y', 'TVC', 'Bond yield', 'EUR'],
  ['Bund Germania 10 anni', 'TVC:DE10Y', 'DE10Y', 'TVC', 'Bond yield', 'EUR'],
  ['FTSE MIB', 'INDEX:FTSEMIB', 'FTSEMIB', 'INDEX', 'Index', 'EUR'],
  ['S&P 500', 'SP:SPX', 'SPX', 'SP', 'Index', 'USD'],
  ['NASDAQ 100', 'NASDAQ:NDX', 'NDX', 'NASDAQ', 'Index', 'USD'],
  ['EUR/USD', 'FX:EURUSD', 'EUR/USD', 'FX', 'Forex', 'USD'],
  ['Bitcoin / U.S. Dollar', 'BITSTAMP:BTCUSD', 'BTC/USD', 'BITSTAMP', 'Crypto', 'USD'],
  ['Dow Jones Industrial Average', 'DJ:DJI', 'DJI', 'DJ', 'Index', 'USD'],
  ['Russell 2000', 'TVC:RUT', 'RUT', 'TVC', 'Index', 'USD'],
  ['S&P 100', 'OEX:OEX', 'OEX', 'OEX', 'Index', 'USD'],
  ['Cboe Volatility Index', 'CBOE:VIX', 'VIX', 'CBOE', 'Index', 'USD'],
  ['DAX 40', 'XETR:DAX', 'DAX', 'XETR', 'Index', 'EUR'],
  ['Euro Stoxx 50', 'TVC:SX5E', 'SX5E', 'TVC', 'Index', 'EUR'],
  ['CAC 40', 'EURONEXT:PX1', 'PX1', 'EURONEXT', 'Index', 'EUR'],
  ['FTSE 100', 'TVC:UKX', 'UKX', 'TVC', 'Index', 'GBP'],
  ['Nikkei 225', 'TVC:NI225', 'NI225', 'TVC', 'Index', 'JPY'],
  ['Hang Seng', 'TVC:HSI', 'HSI', 'TVC', 'Index', 'HKD'],
  ['S&P/ASX 200', 'ASX:XJO', 'XJO', 'ASX', 'Index', 'AUD'],
  ['IBEX 35', 'BME:IBC', 'IBC', 'BME', 'Index', 'EUR'],
  ['SMI Svizzero', 'SIX:SMI', 'SMI', 'SIX', 'Index', 'CHF'],
  ['Borsa di Shanghai Composite', 'SSE:000001', '000001', 'SSE', 'Index', 'CNY'],
  ['Brent Crude Oil', 'TVC:UKOIL', 'UKOIL', 'TVC', 'Commodity', 'USD'],
  ['WTI Crude Oil', 'TVC:USOIL', 'USOIL', 'TVC', 'Commodity', 'USD'],
  ['Oro spot', 'TVC:GOLD', 'GOLD', 'TVC', 'Commodity', 'USD'],
  ['Argento spot', 'TVC:SILVER', 'SILVER', 'TVC', 'Commodity', 'USD'],
  ['Natural Gas', 'NYMEX:NG1!', 'NG1!', 'NYMEX', 'Commodity', 'USD'],
  ['Ethereum / U.S. Dollar', 'COINBASE:ETHUSD', 'ETH/USD', 'COINBASE', 'Crypto', 'USD'],
  ['Solana / U.S. Dollar', 'COINBASE:SOLUSD', 'SOL/USD', 'COINBASE', 'Crypto', 'USD'],
  ['GBP/USD', 'FX:GBPUSD', 'GBP/USD', 'FX', 'Forex', 'USD'],
  ['USD/JPY', 'FX:USDJPY', 'USD/JPY', 'FX', 'Forex', 'JPY'],
  ['USD/CHF', 'FX:USDCHF', 'USD/CHF', 'FX', 'Forex', 'CHF'],
  ['EUR/GBP', 'FX:EURGBP', 'EUR/GBP', 'FX', 'Forex', 'GBP'],
  ['SPDR S&P 500 ETF', 'AMEX:SPY', 'SPY', 'AMEX', 'ETF', 'USD'],
  ['Invesco QQQ Trust', 'NASDAQ:QQQ', 'QQQ', 'NASDAQ', 'ETF', 'USD'],
  ['iShares Russell 2000 ETF', 'AMEX:IWM', 'IWM', 'AMEX', 'ETF', 'USD'],
  ['SPDR Dow Jones Industrial Average ETF', 'AMEX:DIA', 'DIA', 'AMEX', 'ETF', 'USD'],
  ['iShares Core U.S. Aggregate Bond ETF', 'NASDAQ:AGG', 'AGG', 'NASDAQ', 'ETF', 'USD'],
  ['Vanguard Total Bond Market ETF', 'NASDAQ:BND', 'BND', 'NASDAQ', 'ETF', 'USD'],
  ['SPDR Gold Shares', 'AMEX:GLD', 'GLD', 'AMEX', 'ETF', 'USD'],
  ['iShares Silver Trust', 'AMEX:SLV', 'SLV', 'AMEX', 'ETF', 'USD'],
  ['Netflix, Inc.', 'NASDAQ:NFLX', 'NFLX', 'NASDAQ', 'Equity', 'USD'],
  ['Advanced Micro Devices', 'NASDAQ:AMD', 'AMD', 'NASDAQ', 'Equity', 'USD'],
  ['Oracle Corporation', 'NYSE:ORCL', 'ORCL', 'NYSE', 'Equity', 'USD'],
  ['Broadcom Inc.', 'NASDAQ:AVGO', 'AVGO', 'NASDAQ', 'Equity', 'USD'],
  ['Walmart Inc.', 'NYSE:WMT', 'WMT', 'NYSE', 'Equity', 'USD'],
  ['Coca-Cola Company', 'NYSE:KO', 'KO', 'NYSE', 'Equity', 'USD'],
  ['Visa Inc.', 'NYSE:V', 'V', 'NYSE', 'Equity', 'USD'],
  ['Exxon Mobil Corporation', 'NYSE:XOM', 'XOM', 'NYSE', 'Equity', 'USD'],
  ['Taiwan Semiconductor', 'NYSE:TSM', 'TSM', 'NYSE', 'Equity', 'USD'],
  ['ASML Holding', 'NASDAQ:ASML', 'ASML', 'NASDAQ', 'Equity', 'USD'],
  ['Ferrari N.V.', 'MIL:RACE', 'RACE', 'MTA', 'Equity', 'EUR'],
  ['LVMH', 'EURONEXT:MC', 'MC', 'EURONEXT', 'Equity', 'EUR'],
  ['SAP SE', 'XETR:SAP', 'SAP', 'XETR', 'Equity', 'EUR'],
  ['Airbus SE', 'EURONEXT:AIR', 'AIR', 'EURONEXT', 'Equity', 'EUR'],
];

function normalizeProviderSymbol(item) {
  const exchange = cleanString(item.exchange || item.mic_code || '', 35);
  const symbol = cleanString(item.symbol, 50);
  const type = cleanString(item.instrument_type || item.type || 'Equity', 35);
  return {
    name: cleanString(item.instrument_name || item.name || symbol, 100),
    symbol, exchange,
    displaySymbol: exchange ? `${exchange}:${symbol}` : symbol,
    type, currency: cleanString(item.currency || 'USD', 5).toUpperCase(),
    country: cleanString(item.country || '', 60),
  };
}
function simulatedQuote(symbol, currency) {
  const ticker = normalizeSymbol(symbol).replace(/[^A-Z0-9]/g, '');
  const knownPrices = { AAPL: 220, MSFT: 420, NVDA: 140, AMZN: 210, GOOGL: 175, META: 600, TSLA: 330, JPM: 240, ENEL: 7.5, ENI: 14, ISP: 5.2, UCG: 45, STLAM: 9, STM: 22, VWCE: 140, SWDA: 105, CSSPX: 600, VUSA: 115, SPX: 6000, NDX: 22000, DJI: 43000, RUT: 2200, OEX: 2900, VIX: 20, DAX: 23000, SX5E: 5400, PX1: 7800, UKX: 8300, NI225: 38000, HSI: 20000, XJO: 8000, IBC: 14000, SMI: 12000, SPY: 600, QQQ: 520, IWM: 220, DIA: 430, AGG: 100, BND: 73, GLD: 280, SLV: 30, BTCUSD: 95000, ETHUSD: 2600, SOLUSD: 180, UKOIL: 75, USOIL: 72, GOLD: 3300, SILVER: 33, EURUSD: 1.08, GBPUSD: 1.27, USDJPY: 150, USDCHF: 0.88, EURGBP: 0.84 };
  let hash = 0;
  for (const char of ticker) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const base = knownPrices[ticker] || 40 + (hash % 260);
  const day = Math.floor(Date.now() / 86400000);
  const variation = 1 + Math.sin(day * 0.17 + hash) * 0.012;
  return { symbol, price: Number((base * variation).toFixed(4)), currency, timestamp: new Date().toISOString(), source: 'Prezzo simulato' };
}
const simulatedCurrencyToEur = { EUR: 1, USD: 0.92, GBP: 1.17, CHF: 1.05, JPY: 0.0061, HKD: 0.118, AUD: 0.6, CNY: 0.128 };
async function getCurrencyRate(fromCurrency, toCurrency) {
  if (fromCurrency === toCurrency) return { rate: 1, source: null };
  try {
    const fx = await marketProviders.getFxRate(fromCurrency, toCurrency);
    if (fx?.rate > 0) return { rate: fx.rate, source: `cambio ${fx.source}` };
  } catch { /* Il cambio simulato mantiene disponibile il conto virtuale. */ }
  const rate = simulatedCurrencyToEur[fromCurrency] / simulatedCurrencyToEur[toCurrency];
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('Cambio valuta non disponibile.');
  return { rate, source: 'cambio simulato' };
}
async function getMarketQuote(symbol, exchange, currency, targetCurrency = currency) {
  let quote = await marketProviders.getQuote(symbol, exchange, currency);
  quote ||= simulatedQuote(symbol, currency);
  if (currency === targetCurrency) return quote;
  const fx = await getCurrencyRate(currency, targetCurrency);
  return { ...quote, nativePrice: quote.price, nativeCurrency: currency, price: Number((quote.price * fx.rate).toFixed(4)), currency: targetCurrency, source: `${quote.source} · ${fx.source}` };
}
function simulationById(user, id) { return user.simulations.find(item => item.id === id); }

async function refreshSimulationQuotes(simulation) {
  if (!simulation.holdings?.length) return false;
  let changed = false;
  for (const holding of simulation.holdings) {
    const [exchangeFromSymbol, tickerFromSymbol] = String(holding.symbol || '').split(':');
    const known = starterMarkets.find(item => item[2].toUpperCase() === String(holding.providerSymbol || tickerFromSymbol || holding.symbol).toUpperCase());
    const providerSymbol = holding.providerSymbol || tickerFromSymbol || holding.symbol;
    const exchange = holding.exchange || (tickerFromSymbol ? exchangeFromSymbol : known?.[3]) || '';
    const nativeCurrency = holding.nativeCurrency || known?.[5] || holding.currency || simulation.currency;
    const quote = await getMarketQuote(providerSymbol, exchange, nativeCurrency, simulation.currency);
    if (!Number.isFinite(quote.price) || quote.price <= 0) continue;
    holding.providerSymbol = providerSymbol;
    holding.exchange = exchange;
    holding.nativeCurrency = nativeCurrency;
    holding.currentPrice = quote.price;
    holding.currentPriceSource = quote.source;
    holding.currentPriceUpdatedAt = quote.timestamp;
    changed = true;
  }
  return changed;
}

async function handleApi(req, res, pathname, requestUrl) {
  if (pathname === '/api/health' && req.method === 'GET') {
    return response(res, 200, { status: 'ok', service: 'lume', time: new Date().toISOString(), uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000), port: PORT, lanAddresses: localAddresses(), authentication: 'enabled', marketSearch: marketProviders.hasProvider(), autoQuotes: true, providers: marketProviders.providerStatus() });
  }

  if (pathname === '/api/markets/search' && req.method === 'GET') {
    const query = cleanString(requestUrl.searchParams.get('q'), 80);
    if (!query && !marketProviders.hasProvider()) return response(res, 200, { results: starterMarkets.map(([name, displaySymbol, symbol, exchange, type, currency]) => ({ name, displaySymbol, symbol, exchange, type, currency })), source: 'Catalogo locale' });
    if (!secureAccountRoute(req, res) || !requireUser(req, res)) return;
    if (!query) {
      try {
        const catalog = await marketProviders.getCatalog();
        const local = starterMarkets.map(([name, displaySymbol, symbol, exchange, type, currency]) => ({ name, displaySymbol, symbol, exchange, type, currency }));
        const remote = catalog.results.map(normalizeProviderSymbol);
        const seen = new Set(local.map(item => `${item.symbol.toUpperCase()}|${item.exchange.toUpperCase()}`));
        const combined = [...local, ...remote.filter(item => { const key = `${item.symbol.toUpperCase()}|${item.exchange.toUpperCase()}`; if (seen.has(key)) return false; seen.add(key); return true; })];
        return response(res, 200, { results: combined, source: catalog.source.length ? catalog.source.join(', ') : 'Catalogo locale' });
      } catch { return response(res, 200, { results: starterMarkets.map(([name, displaySymbol, symbol, exchange, type, currency]) => ({ name, displaySymbol, symbol, exchange, type, currency })), source: 'Catalogo locale' }); }
    }
    if (marketProviders.hasProvider()) {
      try {
        const remote = await marketProviders.searchSymbols(query);
        if (remote.results.length) return response(res, 200, { results: remote.results.map(normalizeProviderSymbol), source: remote.source });
      } catch { /* Ricade sul catalogo locale se tutte le fonti di ricerca non rispondono. */ }
    }
    const q = query.toLocaleLowerCase('it');
    const results = starterMarkets.filter(([name, tvSymbol, symbol, exchange, type, currency]) => `${name} ${tvSymbol} ${symbol} ${exchange} ${type}`.toLocaleLowerCase('it').includes(q))
      .map(([name, displaySymbol, symbol, exchange, type, currency]) => ({ name, displaySymbol, symbol, exchange, type, currency }));
    return response(res, 200, { results, source: 'Catalogo iniziale', providerConfigured: false });
  }

  if (pathname === '/api/markets/quote' && req.method === 'GET') {
    if (!secureAccountRoute(req, res) || !requireUser(req, res)) return;
    const symbol = cleanString(requestUrl.searchParams.get('symbol'), 50);
    const exchange = cleanString(requestUrl.searchParams.get('exchange'), 40);
    const currency = cleanString(requestUrl.searchParams.get('currency') || 'USD', 3).toUpperCase();
    const nativeCurrency = cleanString(requestUrl.searchParams.get('nativeCurrency') || currency, 3).toUpperCase();
    if (!symbol) return message(res, 400, 'Simbolo mancante.');
    const supportedCurrencies = ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'HKD', 'AUD', 'CNY'];
    if (!supportedCurrencies.includes(currency) || !supportedCurrencies.includes(nativeCurrency)) return message(res, 400, 'Valuta non supportata.');
    try {
      return response(res, 200, await getMarketQuote(symbol, exchange, nativeCurrency, currency));
    } catch (error) { return message(res, 502, `Prezzo non disponibile: ${error.message}`); }
  }

  if (pathname === '/api/auth/register' && req.method === 'POST') {
    if (!secureAccountRoute(req, res)) return;
    const ip = req.socket.remoteAddress || 'unknown';
    if (!allowedAuthAttempt(ip)) return message(res, 429, 'Troppi tentativi. Riprova tra 15 minuti.');
    try {
      const body = await readBody(req);
      const username = cleanString(body.username, 32);
      const password = String(body.password || '');
      if (!/^[\p{L}\p{N}_.-]{3,32}$/u.test(username)) return message(res, 400, 'Il nome utente deve contenere 3–32 lettere, numeri, punti, trattini o underscore.');
      if (password.length < 10 || password.length > 200) return message(res, 400, 'La password deve avere almeno 10 caratteri.');
      const store = readStore();
      if (store.users.some(user => user.username.toLowerCase() === username.toLowerCase())) return message(res, 409, 'Questo nome utente è già in uso.');
      const salt = crypto.randomBytes(16).toString('hex');
      const user = { id: crypto.randomUUID(), username, salt, passwordHash: hashPassword(password, salt).toString('hex'), createdAt: new Date().toISOString(), watchlist: [], simulations: [newSimulation('La mia prima simulazione')] };
      store.users.push(user);
      writeStore(store);
      loginAttempts.delete(ip);
      mintSession(user.id, req, res);
      return response(res, 201, { user: safeUser(user), simulations: user.simulations });
    } catch (error) { return message(res, error.status || 500, error.status ? error.message : 'Impossibile creare l’account.'); }
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    if (!secureAccountRoute(req, res)) return;
    const ip = req.socket.remoteAddress || 'unknown';
    if (!allowedAuthAttempt(ip)) return message(res, 429, 'Troppi tentativi. Riprova tra 15 minuti.');
    try {
      const body = await readBody(req);
      const username = cleanString(body.username, 32).toLowerCase();
      const password = String(body.password || '');
      const user = readStore().users.find(item => item.username.toLowerCase() === username);
      const candidate = user ? hashPassword(password, user.salt) : crypto.scryptSync(password, 'lume-invalid-salt', 64);
      const valid = user && candidate.length === Buffer.from(user.passwordHash, 'hex').length && crypto.timingSafeEqual(candidate, Buffer.from(user.passwordHash, 'hex'));
      if (!valid) { noteAuthFailure(ip); return message(res, 401, 'Nome utente o password non corretti.'); }
      loginAttempts.delete(ip);
      mintSession(user.id, req, res);
      return response(res, 200, { user: safeUser(user), simulations: user.simulations });
    } catch (error) { return message(res, error.status || 500, error.status ? error.message : 'Impossibile accedere.'); }
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    if (!secureAccountRoute(req, res)) return;
    const session = currentUser(req);
    if (session) sessions.delete(session.token);
    res.setHeader('Set-Cookie', `lume_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${requestIsSecure(req) ? '; Secure' : ''}`);
    return response(res, 200, { ok: true });
  }

  if (!secureAccountRoute(req, res)) return;
  const session = requireUser(req, res);
  if (!session) return;
  const { user } = session;
  const store = readStore();
  const savedUser = store.users.find(item => item.id === user.id);
  if (!savedUser) return message(res, 401, 'Accedi di nuovo.');

  if (pathname === '/api/market-data' && req.method === 'GET') {
    const market = await marketDataService.collectMarketData({ force: requestUrl.searchParams.get('refresh') === '1' });
    portfolioDb.saveSnapshot(savedUser.id, market);
    return response(res, 200, market);
  }
  if (pathname === '/api/portfolio' && req.method === 'GET') {
    const market = await marketDataService.collectMarketData();
    return response(res, 200, { portfolio: portfolioDb.getPortfolio(savedUser.id, market), trades: portfolioDb.listTrades(savedUser.id) });
  }
  if (pathname === '/api/portfolio/snapshots' && req.method === 'GET') {
    const limit = Math.max(1, Math.min(100, Number(requestUrl.searchParams.get('limit')) || 20));
    return response(res, 200, { snapshots: portfolioDb.listSnapshots(savedUser.id, limit) });
  }
  if (pathname === '/api/portfolio/trades' && req.method === 'GET') {
    return response(res, 200, { trades: portfolioDb.listTrades(savedUser.id) });
  }
  if (pathname === '/api/portfolio/trades' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const ticker = cleanString(body.ticker, 12).toUpperCase();
      const asset = marketDataService.WATCHLIST.find(item => item.ticker === ticker);
      if (!asset) return message(res, 400, 'Ticker non presente nella watchlist multi-asset.');
      const market = await marketDataService.collectMarketData();
      const quote = market.assets.find(item => item.ticker === ticker);
      const result = portfolioDb.executeTrade(savedUser.id, {
        ticker, assetClass: asset.assetClass, action: cleanString(body.action, 4).toUpperCase(),
        quantity: Number(body.quantity), price: quote.currentPrice,
        conviction: body.conviction == null ? null : Number(body.conviction),
        reasoning: body.reasoning == null ? null : cleanString(body.reasoning, 500),
        feeRate: Number.isFinite(Number(process.env.SIMULATION_FEE_RATE)) ? Math.max(0, Math.min(0.02, Number(process.env.SIMULATION_FEE_RATE))) : 0.001,
      });
      return response(res, 201, result);
    } catch (error) { return message(res, error.status || 500, error.status ? error.message : 'Impossibile eseguire l’ordine simulato.'); }
  }
  if (pathname === '/api/agent/decisions' && req.method === 'GET') {
    const market = await marketDataService.collectMarketData();
    const context = { portfolio: portfolioDb.getPortfolio(savedUser.id, market), market };
    return response(res, 200, { context, ...aiAgent.get_mock_agent_decisions(context) });
  }
  if (pathname === '/api/agent/cycle' && req.method === 'POST') {
    try {
      const market = await marketDataService.collectMarketData({ force: true });
      const context = { portfolio: portfolioDb.getPortfolio(savedUser.id, market), market };
      const output = aiAgent.get_mock_agent_decisions(context);
      const executions = [];
      const feeRate = Number.isFinite(Number(process.env.SIMULATION_FEE_RATE)) ? Math.max(0, Math.min(0.02, Number(process.env.SIMULATION_FEE_RATE))) : 0.001;
      for (const decision of output.decisions) {
        if (decision.action === 'HOLD') continue;
        const asset = market.assets.find(item => item.ticker === decision.ticker);
        const position = context.portfolio.positions.find(item => item.ticker === decision.ticker);
        const quantity = decision.action === 'SELL' ? (position?.quantity || 0) : Math.min(1, Math.floor((context.portfolio.cashBalance * 0.05 / asset.currentPrice) * 10000) / 10000);
        if (quantity <= 0) continue;
        try {
          const execution = portfolioDb.executeTrade(savedUser.id, { ticker: decision.ticker, assetClass: decision.asset_class, action: decision.action, quantity, price: asset.currentPrice, conviction: decision.conviction, reasoning: decision.reasoning, feeRate });
          executions.push(execution.trade);
        } catch (error) { if (error.status !== 409) throw error; }
      }
      const refreshedPortfolio = portfolioDb.getPortfolio(savedUser.id, market);
      portfolioDb.saveSnapshot(savedUser.id, { market, context: { portfolio: refreshedPortfolio }, agent: output, executions });
      return response(res, 200, { market_regime: output.market_regime, decisions: output.decisions, executions, portfolio: refreshedPortfolio, marketAsOf: market.asOf });
    } catch (error) { return message(res, error.status || 500, error.status ? error.message : 'Ciclo simulato non completato.'); }
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') return response(res, 200, { user: safeUser(savedUser), simulations: savedUser.simulations });
  if (pathname === '/api/watchlist' && req.method === 'GET') return response(res, 200, { symbols: savedUser.watchlist || [] });
  if (pathname === '/api/watchlist' && (req.method === 'POST' || req.method === 'DELETE')) {
    try {
      const body = await readBody(req);
      const symbol = normalizeSymbol(body.symbol);
      if (!symbol) return message(res, 400, 'Simbolo non valido.');
      savedUser.watchlist ||= [];
      if (req.method === 'POST' && !savedUser.watchlist.includes(symbol)) {
        if (savedUser.watchlist.length >= 100) return message(res, 400, 'La watchlist può contenere fino a 100 strumenti.');
        savedUser.watchlist.push(symbol);
      }
      if (req.method === 'DELETE') savedUser.watchlist = savedUser.watchlist.filter(item => item !== symbol);
      writeStore(store);
      return response(res, 200, { symbols: savedUser.watchlist });
    } catch (error) { return message(res, error.status || 500, error.message); }
  }
  if (pathname === '/api/simulations' && req.method === 'GET') return response(res, 200, { simulations: savedUser.simulations });

  if (pathname === '/api/simulations' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const name = cleanString(body.name, 48);
      const currency = cleanString(body.currency || 'EUR', 3).toUpperCase();
      const initialCash = Number(body.initialCash ?? 25000);
      if (name.length < 2) return message(res, 400, 'Dai un nome alla simulazione.');
      if (!['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'HKD', 'AUD', 'CNY'].includes(currency)) return message(res, 400, 'Valuta non supportata.');
      if (!Number.isFinite(initialCash) || initialCash < 100 || initialCash > 1_000_000_000) return message(res, 400, 'Il capitale iniziale deve essere tra 100 e 1.000.000.000.');
      if (savedUser.simulations.length >= 20) return message(res, 400, 'Puoi creare fino a 20 simulazioni.');
      const simulation = newSimulation(name, currency, initialCash);
      savedUser.simulations.push(simulation);
      writeStore(store);
      return response(res, 201, { simulation });
    } catch (error) { return message(res, error.status || 500, error.message); }
  }

  const match = pathname.match(/^\/api\/simulations\/([\w-]+)(?:\/(trades))?$/);
  if (!match) return message(res, 404, 'Percorso non trovato.');
  const [, simulationId, child] = match;
  const simulation = simulationById(savedUser, simulationId);
  if (!simulation) return message(res, 404, 'Simulazione non trovata.');

  if (!child && req.method === 'GET') {
    try {
      if (await refreshSimulationQuotes(simulation)) writeStore(store);
    } catch { /* Mantiene l'ultima quotazione salvata se il provider non risponde. */ }
    return response(res, 200, { simulation });
  }
  if (!child && req.method === 'PATCH') {
    try {
      const body = await readBody(req);
      const name = cleanString(body.name, 48);
      if (name.length < 2) return message(res, 400, 'Il nome deve contenere almeno 2 caratteri.');
      simulation.name = name;
      writeStore(store);
      return response(res, 200, { simulation });
    } catch (error) { return message(res, error.status || 500, error.message); }
  }
  if (!child && req.method === 'DELETE') {
    if (savedUser.simulations.length < 2) return message(res, 400, 'Mantieni almeno una simulazione.');
    savedUser.simulations = savedUser.simulations.filter(item => item.id !== simulationId);
    writeStore(store);
    return response(res, 200, { simulations: savedUser.simulations });
  }

  if (child === 'trades' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const side = body.side === 'sell' ? 'sell' : body.side === 'buy' ? 'buy' : null;
      const symbol = normalizeSymbol(body.symbol);
      const name = cleanString(body.name || symbol, 100);
      const currency = cleanString(body.currency || simulation.currency, 3).toUpperCase();
      const nativeCurrency = cleanString(body.nativeCurrency || currency, 3).toUpperCase();
      const quantity = Number(body.quantity);
      let price;
      let source;
      if (!side || !symbol) return message(res, 400, 'Titolo o operazione non validi.');
      if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1e9) return message(res, 400, 'Quantità non valida.');
      if (!['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'HKD', 'AUD', 'CNY'].includes(currency)) return message(res, 400, 'Valuta non supportata per questa simulazione.');
      if (!['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'HKD', 'AUD', 'CNY'].includes(nativeCurrency)) return message(res, 400, 'Valuta del titolo non supportata.');
      if (currency !== simulation.currency) return message(res, 409, `Questa simulazione usa ${simulation.currency}. Crea una simulazione in ${currency} per questo titolo.`);
      const quote = await getMarketQuote(cleanString(body.providerSymbol || symbol.split(':').at(-1), 50), cleanString(body.exchange, 40), nativeCurrency, currency);
      price = quote.price;
      source = quote.source;
      if (!Number.isFinite(price) || price <= 0 || price > 1e9) return message(res, 400, 'Inserisci un prezzo di esecuzione valido.');
      const holding = simulation.holdings.find(item => item.symbol === symbol && item.currency === currency);
      if (side === 'buy') {
        const total = quantity * price;
        if (total > simulation.cash + 1e-8) return message(res, 409, `Capitale insufficiente. Disponibile: ${simulation.cash.toFixed(2)} ${simulation.currency}.`);
        simulation.cash -= total;
        if (holding) {
          const nextQuantity = holding.quantity + quantity;
          holding.averagePrice = (holding.averagePrice * holding.quantity + price * quantity) / nextQuantity;
          holding.quantity = nextQuantity;
          holding.currentPrice = price;
          holding.currentPriceSource = source;
          holding.currentPriceUpdatedAt = quote.timestamp || new Date().toISOString();
          holding.providerSymbol = cleanString(body.providerSymbol || symbol.split(':').at(-1), 50);
          holding.exchange = cleanString(body.exchange, 40);
          holding.nativeCurrency = nativeCurrency;
        } else simulation.holdings.push({ symbol, name, currency, quantity, averagePrice: price, currentPrice: price, currentPriceSource: source, currentPriceUpdatedAt: quote.timestamp || new Date().toISOString(), providerSymbol: cleanString(body.providerSymbol || symbol.split(':').at(-1), 50), exchange: cleanString(body.exchange, 40), nativeCurrency, updatedAt: new Date().toISOString() });
      } else {
        if (!holding || quantity > holding.quantity + 1e-8) return message(res, 409, 'Quantità da vendere superiore alla posizione disponibile.');
        simulation.cash += quantity * price;
        holding.quantity -= quantity;
        holding.currentPrice = price;
        holding.currentPriceSource = source;
        holding.currentPriceUpdatedAt = quote.timestamp || new Date().toISOString();
        holding.updatedAt = new Date().toISOString();
        if (holding.quantity < 1e-8) simulation.holdings = simulation.holdings.filter(item => item !== holding);
      }
      const trade = { id: crypto.randomUUID(), symbol, name, side, currency, quantity, price, total: quantity * price, source, timestamp: new Date().toISOString() };
      simulation.trades.unshift(trade);
      if (simulation.trades.length > 1000) simulation.trades.length = 1000;
      writeStore(store);
      return response(res, 201, { trade, simulation });
    } catch (error) { return message(res, error.status || 502, error.status ? error.message : 'Prezzo live non disponibile. Inserisci un prezzo dal grafico e riprova.'); }
  }
  return message(res, 405, 'Metodo non consentito.');
}

async function handle(req, res) {
  let requestUrl;
  try { requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`); }
  catch { res.writeHead(400); return res.end('Bad request'); }
  const pathname = requestUrl.pathname;

  if (pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'POST' && req.method !== 'PATCH' && req.method !== 'DELETE') return message(res, 405, 'Metodo non consentito.');
    try { return await handleApi(req, res, pathname, requestUrl); }
    catch (error) { console.error(error); return message(res, 500, 'Errore interno del server.'); }
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end('Method not allowed'); }
  let decoded;
  try { decoded = decodeURIComponent(pathname); }
  catch { res.writeHead(400); return res.end('Bad request'); }
  if (decoded === '/') decoded = '/index.html';
  if (!publicFiles.has(decoded)) { res.writeHead(404); return res.end('Not found'); }
  const filePath = path.join(ROOT, decoded.slice(1));
  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': path.extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=300' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

let server;
if (process.env.TLS_PFX) {
  const options = { pfx: fs.readFileSync(process.env.TLS_PFX) };
  if (process.env.TLS_PFX_PASSPHRASE) options.passphrase = process.env.TLS_PFX_PASSPHRASE;
  server = https.createServer(options, handle);
} else if (process.env.TLS_CERT && process.env.TLS_KEY) {
  server = https.createServer({ cert: fs.readFileSync(process.env.TLS_CERT), key: fs.readFileSync(process.env.TLS_KEY) }, handle);
} else {
  server = http.createServer(handle);
}

server.listen(PORT, HOST, () => {
  const scheme = server instanceof https.Server ? 'https' : 'http';
  console.log(`Lume avviato: ${scheme}://localhost:${PORT}`);
  for (const address of localAddresses()) console.log(`Accesso dalla rete: ${scheme}://${address}:${PORT}`);
  if (scheme === 'http') console.log('Autenticazione remota disabilitata finché non configuri TLS.');
  const ingestMarketSnapshot = async () => {
    try {
      const market = await marketDataService.collectMarketData({ force: true });
      for (const account of readStore().users) portfolioDb.saveSnapshot(account.id, market);
    } catch (error) { console.error(`Raccolta periodica dati non riuscita: ${error.message}`); }
  };
  setTimeout(ingestMarketSnapshot, 1000).unref();
  setInterval(ingestMarketSnapshot, 5 * 60_000).unref();
});
server.on('error', error => { console.error(`Impossibile avviare Lume: ${error.message}`); process.exitCode = 1; });
setInterval(() => {
  const now = Date.now();
  for (const [token, session] of sessions) if (session.expiresAt < now) sessions.delete(token);
  for (const [ip, attempts] of loginAttempts) if (now - attempts.since > 15 * 60_000) loginAttempts.delete(ip);
}, 60_000).unref();
