'use strict';

const PROVIDERS = [
  { id: 'twelve_data', name: 'Twelve Data', env: 'TWELVE_DATA_API_KEY' },
  { id: 'finnhub', name: 'Finnhub', env: 'FINNHUB_API_KEY' },
  { id: 'fmp', name: 'Financial Modeling Prep', env: 'FMP_API_KEY' },
  { id: 'alpha_vantage', name: 'Alpha Vantage', env: 'ALPHA_VANTAGE_API_KEY' },
];
let lastRequestAt = 0;
let requestQueue = Promise.resolve();
const responseCache = new Map();
let catalogCache = { expiresAt: 0, value: null };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function responseCacheTtl(url) {
  const parsed = new URL(url);
  if (parsed.hostname.includes('finnhub.io')) {
    if (parsed.pathname.endsWith('/quote')) return 60_000;
    if (parsed.pathname.endsWith('/stock/candle')) return 15 * 60_000;
    if (parsed.pathname.endsWith('/company-news')) return 60 * 60_000;
    return 15 * 60_000;
  }
  if (parsed.hostname.includes('alphavantage.co')) {
    if (parsed.searchParams.get('function') === 'TIME_SERIES_DAILY') return 24 * 60 * 60_000;
    if (parsed.searchParams.get('function') === 'NEWS_SENTIMENT') return 6 * 60 * 60_000;
    if (parsed.searchParams.get('function') === 'GLOBAL_QUOTE') return 60_000;
    if (parsed.searchParams.has('entitlement')) return 60_000;
    return 24 * 60 * 60_000;
  }
  if (parsed.hostname.includes('financialmodelingprep.com')) {
    if (parsed.pathname.includes('historical-price-eod')) return 24 * 60 * 60_000;
    if (parsed.pathname.includes('/news/')) return 60 * 60_000;
    if (parsed.pathname.endsWith('/quote')) return 60_000;
  }
  if (parsed.hostname.includes('twelvedata.com')) {
    if (parsed.pathname.endsWith('/time_series')) return 15 * 60_000;
    if (parsed.pathname.endsWith('/price')) return 60_000;
  }
  return 5 * 60_000;
}

function configuredProviders() {
  const configured = PROVIDERS.filter(provider => Boolean(process.env[provider.env]));
  const order = (process.env.MARKET_DATA_PROVIDER_ORDER || 'twelve_data,finnhub,fmp,alpha_vantage').split(',').map(value => value.trim());
  const rank = id => { const index = order.indexOf(id); return index < 0 ? order.length : index; };
  return configured.sort((a, b) => rank(a.id) - rank(b.id));
}
function providerStatus() { return PROVIDERS.map(({ id, name, env }) => ({ id, name, configured: Boolean(process.env[env]) })); }
function hasProvider() { return configuredProviders().length > 0; }

async function getJson(url, providerName) {
  const cacheKey = new URL(url);
  for (const secret of ['token', 'apikey']) cacheKey.searchParams.delete(secret);
  const key = `${providerName}:${cacheKey.toString()}`;
  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return structuredClone(cached.data);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let release;
    const previous = requestQueue;
    requestQueue = new Promise(resolve => { release = resolve; });
    await previous;
    const wait = Math.max(0, 250 - (Date.now() - lastRequestAt));
    if (wait) await sleep(wait);
    lastRequestAt = Date.now();
    release();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
      if (response.status === 429 || response.status >= 500) throw new Error(`HTTP ${response.status}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data['Error Message'] || data['Note'] || data['Information'] || data.status === 'error' || data.code) {
        throw new Error(data['Error Message'] || data['Note'] || data['Information'] || data.message || 'risposta API non valida');
      }
      responseCache.set(key, { data, expiresAt: Date.now() + responseCacheTtl(url) });
      while (responseCache.size > 1000) responseCache.delete(responseCache.keys().next().value);
      return structuredClone(data);
    } catch (error) {
      if (attempt === 1) throw new Error(`${providerName}: ${error.message}`);
      await sleep(200 * (attempt + 1));
    }
  }
}

function urlWithParams(base, params) {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
  return url;
}
function apiUrl(provider, endpoint, params) {
  const key = process.env[provider.env];
  if (provider.id === 'twelve_data') return urlWithParams(`https://api.twelvedata.com/${endpoint}`, { ...params, apikey: key });
  if (provider.id === 'finnhub') return urlWithParams(`https://finnhub.io/api/v1/${endpoint}`, { ...params, token: key });
  if (provider.id === 'fmp') return urlWithParams(`https://financialmodelingprep.com/stable/${endpoint}`, { ...params, apikey: key });
  return urlWithParams('https://www.alphavantage.co/query', { ...params, apikey: key });
}

async function quoteFrom(provider, symbol, exchange) {
  if (provider.id === 'twelve_data') {
    const data = await getJson(apiUrl(provider, 'price', { symbol, exchange }), provider.name);
    return Number(data.price);
  }
  if (provider.id === 'finnhub') {
    const data = await getJson(apiUrl(provider, 'quote', { symbol }), provider.name);
    return Number(data.c || data.pc);
  }
  if (provider.id === 'fmp') {
    const data = await getJson(apiUrl(provider, 'quote', { symbol }), provider.name);
    const row = Array.isArray(data) ? data[0] : data;
    return Number(row?.price);
  }
  const entitlement = process.env.ALPHA_VANTAGE_ENTITLEMENT;
  const data = await getJson(apiUrl(provider, '', { function: 'GLOBAL_QUOTE', symbol, entitlement }), provider.name);
  return Number(data['Global Quote']?.['05. price']);
}

async function historyFrom(provider, symbol, exchange) {
  if (provider.id === 'twelve_data') {
    const data = await getJson(apiUrl(provider, 'time_series', { symbol, exchange, interval: '1day', outputsize: '60' }), provider.name);
    return (data.values || []).map(row => Number(row.close)).filter(value => value > 0).slice(0, 60);
  }
  if (provider.id === 'finnhub') {
    const to = Math.floor(Date.now() / 1000);
    const data = await getJson(apiUrl(provider, 'stock/candle', { symbol, resolution: 'D', from: to - 100 * 86400, to }), provider.name);
    if (data.s !== 'ok' || !Array.isArray(data.c)) return [];
    return data.c.filter(value => Number.isFinite(value) && value > 0).reverse().slice(0, 60);
  }
  if (provider.id === 'fmp') {
    const from = new Date(Date.now() - 100 * 86400_000).toISOString().slice(0, 10);
    const data = await getJson(apiUrl(provider, 'historical-price-eod/full', { symbol, from }), provider.name);
    const rows = Array.isArray(data) ? data : data.historical || [];
    return rows.sort((a, b) => String(b.date).localeCompare(String(a.date))).map(row => Number(row.close)).filter(value => value > 0).slice(0, 60);
  }
  const data = await getJson(apiUrl(provider, '', { function: 'TIME_SERIES_DAILY', symbol, outputsize: 'compact' }), provider.name);
  const series = data['Time Series (Daily)'] || {};
  return Object.entries(series).sort(([a], [b]) => b.localeCompare(a)).map(([, row]) => Number(row['4. close'])).filter(value => value > 0).slice(0, 60);
}

async function getQuote(symbol, exchange = '', currency = 'USD') {
  for (const provider of configuredProviders()) {
    try {
      const price = await quoteFrom(provider, symbol, exchange);
      if (Number.isFinite(price) && price > 0) {
        const source = provider.id === 'alpha_vantage' ? `Alpha Vantage (${process.env.ALPHA_VANTAGE_ENTITLEMENT || 'EOD'})` : provider.name;
        return { symbol, price, currency, source, timestamp: new Date().toISOString() };
      }
    } catch { /* Prova il provider successivo. */ }
  }
  return null;
}

async function getAssetData(symbol, exchange = '', currency = 'USD') {
  const providers = configuredProviders();
  let history = null;
  let historySource = null;
  for (const provider of providers) {
    try {
      const values = await historyFrom(provider, symbol, exchange);
      if (values?.length >= 2) { history = values; historySource = provider.name; break; }
    } catch { /* Storico assente: tenta il provider successivo. */ }
  }
  const quote = await getQuote(symbol, exchange, currency);
  if (!history && !quote) return null;
  return { closes: history, quote, historySource, quoteSource: quote?.source || historySource };
}

async function searchWith(provider, query) {
  if (provider.id === 'twelve_data') {
    const data = await getJson(apiUrl(provider, 'symbol_search', { symbol: query, outputsize: '30' }), provider.name);
    return (data.data || []).map(row => ({ name: row.instrument_name, symbol: row.symbol, exchange: row.exchange || row.mic_code, type: row.instrument_type || row.type || 'Equity', currency: row.currency || 'USD' }));
  }
  if (provider.id === 'finnhub') {
    const data = await getJson(apiUrl(provider, 'search', { q: query }), provider.name);
    return (data.result || []).map(row => ({ name: row.description, symbol: row.symbol || row.displaySymbol, exchange: '', type: row.type || 'Equity', currency: 'USD' }));
  }
  if (provider.id === 'fmp') {
    const data = await getJson(apiUrl(provider, 'search-symbol', { query, limit: 30 }), provider.name);
    return (Array.isArray(data) ? data : []).map(row => ({ name: row.name, symbol: row.symbol, exchange: row.exchange, type: row.type || 'Equity', currency: row.currency || 'USD' }));
  }
  const data = await getJson(apiUrl(provider, '', { function: 'SYMBOL_SEARCH', keywords: query }), provider.name);
  return (data.bestMatches || []).map(row => ({ name: row['2. name'], symbol: row['1. symbol'], exchange: '', type: 'Equity', currency: row['8. currency'] || 'USD' }));
}

async function searchSymbols(query) {
  for (const provider of configuredProviders()) {
    try {
      const results = await searchWith(provider, query);
      if (results.length) return { results, source: provider.name };
    } catch { /* Continua con un'altra fonte di simboli. */ }
  }
  return { results: [], source: null };
}

async function catalogFrom(provider) {
  if (provider.id === 'twelve_data') {
    const data = await getJson(apiUrl(provider, 'stocks', {}), provider.name);
    const rows = Array.isArray(data) ? data : data.data || [];
    return rows.slice(0, 300).map(row => ({ name: row.name || row.instrument_name, symbol: row.symbol, exchange: row.exchange || row.mic_code, type: row.type || 'Equity', currency: row.currency || 'USD', country: row.country || '' }));
  }
  if (provider.id === 'fmp') {
    const data = await getJson(apiUrl(provider, 'stock-list', {}), provider.name);
    return (Array.isArray(data) ? data : []).slice(0, 300).map(row => ({ name: row.name || row.companyName || row.symbol, symbol: row.symbol, exchange: row.exchangeShortName || row.exchange || '', type: row.type || 'Equity', currency: row.currency || 'USD', country: row.country || '' }));
  }
  if (provider.id === 'finnhub') {
    const data = await getJson(apiUrl(provider, 'stock/symbol', { exchange: 'US' }), provider.name);
    return (Array.isArray(data) ? data : []).slice(0, 300).map(row => ({ name: row.description || row.displaySymbol || row.symbol, symbol: row.symbol || row.displaySymbol, exchange: '', type: row.type || 'Equity', currency: 'USD', country: 'US' }));
  }
  return [];
}

async function getCatalog() {
  if (catalogCache.value && catalogCache.expiresAt > Date.now()) return structuredClone(catalogCache.value);
  const providers = configuredProviders();
  const catalogs = await Promise.all(providers.map(async provider => {
    try { return { provider: provider.name, rows: await catalogFrom(provider) }; }
    catch { return { provider: provider.name, rows: [] }; }
  }));
  const results = [];
  const seen = new Set();
  for (const { rows } of catalogs) for (const row of rows) {
    const symbol = String(row.symbol || '').trim();
    if (!symbol || symbol.length > 50 || !/^[\p{L}\p{N}._:/!\-]+$/u.test(symbol)) continue;
    const exchange = String(row.exchange || '').trim();
    const key = `${symbol.toUpperCase()}|${exchange.toUpperCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ ...row, symbol, exchange, displaySymbol: exchange ? `${exchange}:${symbol}` : symbol });
  }
  const value = { results: results.slice(0, 1000), source: catalogs.filter(item => item.rows.length).map(item => item.provider) };
  catalogCache = { value, expiresAt: Date.now() + 12 * 60 * 60_000 };
  return structuredClone(value);
}

function normalizeNews(row, provider, ticker = null) {
  const dateValue = row.datetime || row.publishedDate || row.published_at || row.time_published || row.date || Date.now();
  let date;
  if (typeof dateValue === 'number' || /^\d{10,13}$/.test(String(dateValue))) {
    const number = Number(dateValue);
    date = new Date(number > 1e12 ? number : number * 1000).toISOString();
  } else if (/^\d{8}T\d{6}$/.test(String(dateValue))) {
    const stamp = String(dateValue);
    date = new Date(`${stamp.slice(0,4)}-${stamp.slice(4,6)}-${stamp.slice(6,8)}T${stamp.slice(9,11)}:${stamp.slice(11,13)}:${stamp.slice(13,15)}Z`).toISOString();
  } else date = new Date(dateValue).toISOString();
  return {
    title: String(row.headline || row.title || 'Aggiornamento di mercato').replace(/\s+/g, ' ').trim().slice(0, 240),
    date,
    source: String(row.source || row.publisher || row.site || provider).trim().slice(0, 80),
    summary: String(row.summary || row.text || row.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500),
    ticker: ticker || row.related || row.symbol || row.tickers || null,
  };
}

async function fetchProviderNews(provider) {
  if (provider.id === 'finnhub') {
    const data = await getJson(apiUrl(provider, 'news', { category: 'general' }), provider.name);
    const output = (Array.isArray(data) ? data.slice(0, 10) : []).map(row => normalizeNews(row, provider.name));
    const to = new Date();
    const from = new Date(to.getTime() - 7 * 86400_000);
    const byTicker = await Promise.all(['AAPL', 'MSFT', 'NVDA', 'IEF', 'TLT', 'SHY', 'LQD', 'HYG'].map(async ticker => {
      try {
        const news = await getJson(apiUrl(provider, 'company-news', { symbol: ticker, from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) }), provider.name);
        return (Array.isArray(news) ? news.slice(0, 2) : []).map(row => normalizeNews(row, provider.name, ticker));
      } catch { return []; }
    }));
    return [...output, ...byTicker.flat()];
  }
  if (provider.id === 'alpha_vantage') {
    const data = await getJson(apiUrl(provider, '', { function: 'NEWS_SENTIMENT', topics: 'financial_markets,economy_monetary,economy_macro', sort: 'LATEST', limit: 20 }), provider.name);
    return (data.feed || []).slice(0, 15).map(row => normalizeNews(row, provider.name, row.ticker_sentiment?.[0]?.ticker || null));
  }
  if (provider.id === 'fmp') {
    const [general, stocks] = await Promise.all([
      getJson(apiUrl(provider, 'news/general-latest', { limit: 10 }), provider.name).catch(() => []),
      getJson(apiUrl(provider, 'news/stock', { symbols: 'AAPL,MSFT,NVDA,IEF,TLT,SHY,LQD,HYG', limit: 10 }), provider.name).catch(() => []),
    ]);
    return [...(Array.isArray(general) ? general : []), ...(Array.isArray(stocks) ? stocks : [])].slice(0, 16).map(row => normalizeNews(row, provider.name));
  }
  return [];
}

async function getNews() {
  const providers = configuredProviders().filter(provider => ['finnhub', 'alpha_vantage', 'fmp'].includes(provider.id));
  const batches = await Promise.all(providers.map(provider => fetchProviderNews(provider).catch(() => [])));
  const seen = new Set();
  return batches.flat().filter(item => {
    const key = item.title.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 30);
}

async function getFxRate(fromCurrency, toCurrency) {
  for (const provider of configuredProviders()) {
    try {
      let rate;
      if (provider.id === 'twelve_data') {
        rate = Number((await getJson(apiUrl(provider, 'price', { symbol: `${fromCurrency}/${toCurrency}` }), provider.name)).price);
      } else if (provider.id === 'finnhub') {
        const pair = `OANDA:${fromCurrency}${toCurrency}`;
        rate = Number((await getJson(apiUrl(provider, 'quote', { symbol: pair }), provider.name)).c);
      } else if (provider.id === 'alpha_vantage') {
        const data = await getJson(apiUrl(provider, '', { function: 'CURRENCY_EXCHANGE_RATE', from_currency: fromCurrency, to_currency: toCurrency }), provider.name);
        rate = Number(data['Realtime Currency Exchange Rate']?.['5. Exchange Rate']);
      }
      if (Number.isFinite(rate) && rate > 0) return { rate, source: provider.name };
    } catch { /* Prova la prossima fonte per il cambio. */ }
  }
  return null;
}

module.exports = { providerStatus, hasProvider, getQuote, getAssetData, searchSymbols, getCatalog, getNews, getFxRate };
