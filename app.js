const starterSymbols = [
  { name: 'Apple Inc.', symbol: 'AAPL', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:AAPL', type: 'Equity', currency: 'USD' },
  { name: 'Microsoft Corporation', symbol: 'MSFT', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:MSFT', type: 'Equity', currency: 'USD' },
  { name: 'NVIDIA Corporation', symbol: 'NVDA', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:NVDA', type: 'Equity', currency: 'USD' },
  { name: 'Amazon.com, Inc.', symbol: 'AMZN', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:AMZN', type: 'Equity', currency: 'USD' },
  { name: 'Alphabet Inc.', symbol: 'GOOGL', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:GOOGL', type: 'Equity', currency: 'USD' },
  { name: 'Meta Platforms, Inc.', symbol: 'META', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:META', type: 'Equity', currency: 'USD' },
  { name: 'Tesla, Inc.', symbol: 'TSLA', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:TSLA', type: 'Equity', currency: 'USD' },
  { name: 'JPMorgan Chase & Co.', symbol: 'JPM', exchange: 'NYSE', displaySymbol: 'NYSE:JPM', type: 'Equity', currency: 'USD' },
  { name: 'Enel S.p.A.', symbol: 'ENEL', exchange: 'MTA', displaySymbol: 'MIL:ENEL', type: 'Equity', currency: 'EUR' },
  { name: 'Eni S.p.A.', symbol: 'ENI', exchange: 'MTA', displaySymbol: 'MIL:ENI', type: 'Equity', currency: 'EUR' },
  { name: 'Intesa Sanpaolo', symbol: 'ISP', exchange: 'MTA', displaySymbol: 'MIL:ISP', type: 'Equity', currency: 'EUR' },
  { name: 'UniCredit S.p.A.', symbol: 'UCG', exchange: 'MTA', displaySymbol: 'MIL:UCG', type: 'Equity', currency: 'EUR' },
  { name: 'Stellantis N.V.', symbol: 'STLAM', exchange: 'MTA', displaySymbol: 'MIL:STLAM', type: 'Equity', currency: 'EUR' },
  { name: 'STMicroelectronics', symbol: 'STM', exchange: 'MTA', displaySymbol: 'MIL:STM', type: 'Equity', currency: 'EUR' },
  { name: 'Vanguard FTSE All-World UCITS ETF', symbol: 'VWCE', exchange: 'MTA', displaySymbol: 'MIL:VWCE', type: 'ETF', currency: 'EUR' },
  { name: 'iShares Core MSCI World UCITS ETF', symbol: 'SWDA', exchange: 'MTA', displaySymbol: 'MIL:SWDA', type: 'ETF', currency: 'EUR' },
  { name: 'iShares Core S&P 500 UCITS ETF', symbol: 'CSSPX', exchange: 'MTA', displaySymbol: 'MIL:CSSPX', type: 'ETF', currency: 'EUR' },
  { name: 'Vanguard S&P 500 UCITS ETF', symbol: 'VUSA', exchange: 'MTA', displaySymbol: 'MIL:VUSA', type: 'ETF', currency: 'EUR' },
  { name: 'BTP benchmark 10 anni', symbol: 'IT10Y', exchange: 'TVC', displaySymbol: 'TVC:IT10Y', type: 'Bond yield', currency: 'EUR' },
  { name: 'Bund Germania 10 anni', symbol: 'DE10Y', exchange: 'TVC', displaySymbol: 'TVC:DE10Y', type: 'Bond yield', currency: 'EUR' },
  { name: 'FTSE MIB', symbol: 'FTSEMIB', exchange: 'INDEX', displaySymbol: 'INDEX:FTSEMIB', type: 'Index', currency: 'EUR' },
  { name: 'S&P 500', symbol: 'SPX', exchange: 'SP', displaySymbol: 'SP:SPX', type: 'Index', currency: 'USD' },
  { name: 'NASDAQ 100', symbol: 'NDX', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:NDX', type: 'Index', currency: 'USD' },
  { name: 'EUR/USD', symbol: 'EUR/USD', exchange: 'FX', displaySymbol: 'FX:EURUSD', type: 'Forex', currency: 'USD' },
  { name: 'Bitcoin / U.S. Dollar', symbol: 'BTC/USD', exchange: 'BITSTAMP', displaySymbol: 'BITSTAMP:BTCUSD', type: 'Crypto', currency: 'USD' },
];
starterSymbols.push(
  { name: 'Dow Jones Industrial Average', symbol: 'DJI', exchange: 'DJ', displaySymbol: 'DJ:DJI', type: 'Index', currency: 'USD' },
  { name: 'Russell 2000', symbol: 'RUT', exchange: 'TVC', displaySymbol: 'TVC:RUT', type: 'Index', currency: 'USD' },
  { name: 'S&P 100', symbol: 'OEX', exchange: 'OEX', displaySymbol: 'OEX:OEX', type: 'Index', currency: 'USD' },
  { name: 'Cboe Volatility Index', symbol: 'VIX', exchange: 'CBOE', displaySymbol: 'CBOE:VIX', type: 'Index', currency: 'USD' },
  { name: 'DAX 40', symbol: 'DAX', exchange: 'XETR', displaySymbol: 'XETR:DAX', type: 'Index', currency: 'EUR' },
  { name: 'Euro Stoxx 50', symbol: 'SX5E', exchange: 'TVC', displaySymbol: 'TVC:SX5E', type: 'Index', currency: 'EUR' },
  { name: 'CAC 40', symbol: 'PX1', exchange: 'EURONEXT', displaySymbol: 'EURONEXT:PX1', type: 'Index', currency: 'EUR' },
  { name: 'FTSE 100', symbol: 'UKX', exchange: 'TVC', displaySymbol: 'TVC:UKX', type: 'Index', currency: 'GBP' },
  { name: 'Nikkei 225', symbol: 'NI225', exchange: 'TVC', displaySymbol: 'TVC:NI225', type: 'Index', currency: 'JPY' },
  { name: 'Hang Seng', symbol: 'HSI', exchange: 'TVC', displaySymbol: 'TVC:HSI', type: 'Index', currency: 'HKD' },
  { name: 'S&P/ASX 200', symbol: 'XJO', exchange: 'ASX', displaySymbol: 'ASX:XJO', type: 'Index', currency: 'AUD' },
  { name: 'IBEX 35', symbol: 'IBC', exchange: 'BME', displaySymbol: 'BME:IBC', type: 'Index', currency: 'EUR' },
  { name: 'SMI Svizzero', symbol: 'SMI', exchange: 'SIX', displaySymbol: 'SIX:SMI', type: 'Index', currency: 'CHF' },
  { name: 'Borsa di Shanghai Composite', symbol: '000001', exchange: 'SSE', displaySymbol: 'SSE:000001', type: 'Index', currency: 'CNY' },
  { name: 'Oro spot', symbol: 'GOLD', exchange: 'TVC', displaySymbol: 'TVC:GOLD', type: 'Commodity', currency: 'USD' },
  { name: 'Argento spot', symbol: 'SILVER', exchange: 'TVC', displaySymbol: 'TVC:SILVER', type: 'Commodity', currency: 'USD' },
  { name: 'Brent Crude Oil', symbol: 'UKOIL', exchange: 'TVC', displaySymbol: 'TVC:UKOIL', type: 'Commodity', currency: 'USD' },
  { name: 'WTI Crude Oil', symbol: 'USOIL', exchange: 'TVC', displaySymbol: 'TVC:USOIL', type: 'Commodity', currency: 'USD' },
  { name: 'Natural Gas', symbol: 'NG1!', exchange: 'NYMEX', displaySymbol: 'NYMEX:NG1!', type: 'Commodity', currency: 'USD' },
  { name: 'Ethereum / U.S. Dollar', symbol: 'ETH/USD', exchange: 'COINBASE', displaySymbol: 'COINBASE:ETHUSD', type: 'Crypto', currency: 'USD' },
  { name: 'Solana / U.S. Dollar', symbol: 'SOL/USD', exchange: 'COINBASE', displaySymbol: 'COINBASE:SOLUSD', type: 'Crypto', currency: 'USD' },
  { name: 'GBP/USD', symbol: 'GBP/USD', exchange: 'FX', displaySymbol: 'FX:GBPUSD', type: 'Forex', currency: 'USD' },
  { name: 'USD/JPY', symbol: 'USD/JPY', exchange: 'FX', displaySymbol: 'FX:USDJPY', type: 'Forex', currency: 'JPY' },
  { name: 'USD/CHF', symbol: 'USD/CHF', exchange: 'FX', displaySymbol: 'FX:USDCHF', type: 'Forex', currency: 'CHF' },
  { name: 'EUR/GBP', symbol: 'EUR/GBP', exchange: 'FX', displaySymbol: 'FX:EURGBP', type: 'Forex', currency: 'GBP' },
  { name: 'SPDR S&P 500 ETF', symbol: 'SPY', exchange: 'AMEX', displaySymbol: 'AMEX:SPY', type: 'ETF', currency: 'USD' },
  { name: 'Invesco QQQ Trust', symbol: 'QQQ', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:QQQ', type: 'ETF', currency: 'USD' },
  { name: 'iShares Russell 2000 ETF', symbol: 'IWM', exchange: 'AMEX', displaySymbol: 'AMEX:IWM', type: 'ETF', currency: 'USD' },
  { name: 'SPDR Dow Jones Industrial Average ETF', symbol: 'DIA', exchange: 'AMEX', displaySymbol: 'AMEX:DIA', type: 'ETF', currency: 'USD' },
  { name: 'iShares Core U.S. Aggregate Bond ETF', symbol: 'AGG', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:AGG', type: 'ETF', currency: 'USD' },
  { name: 'Vanguard Total Bond Market ETF', symbol: 'BND', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:BND', type: 'ETF', currency: 'USD' },
  { name: 'SPDR Gold Shares', symbol: 'GLD', exchange: 'AMEX', displaySymbol: 'AMEX:GLD', type: 'ETF', currency: 'USD' },
  { name: 'iShares Silver Trust', symbol: 'SLV', exchange: 'AMEX', displaySymbol: 'AMEX:SLV', type: 'ETF', currency: 'USD' },
  { name: 'Netflix, Inc.', symbol: 'NFLX', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:NFLX', type: 'Equity', currency: 'USD' },
  { name: 'Advanced Micro Devices', symbol: 'AMD', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:AMD', type: 'Equity', currency: 'USD' },
  { name: 'Oracle Corporation', symbol: 'ORCL', exchange: 'NYSE', displaySymbol: 'NYSE:ORCL', type: 'Equity', currency: 'USD' },
  { name: 'Broadcom Inc.', symbol: 'AVGO', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:AVGO', type: 'Equity', currency: 'USD' },
  { name: 'Walmart Inc.', symbol: 'WMT', exchange: 'NYSE', displaySymbol: 'NYSE:WMT', type: 'Equity', currency: 'USD' },
  { name: 'Coca-Cola Company', symbol: 'KO', exchange: 'NYSE', displaySymbol: 'NYSE:KO', type: 'Equity', currency: 'USD' },
  { name: 'Visa Inc.', symbol: 'V', exchange: 'NYSE', displaySymbol: 'NYSE:V', type: 'Equity', currency: 'USD' },
  { name: 'Exxon Mobil Corporation', symbol: 'XOM', exchange: 'NYSE', displaySymbol: 'NYSE:XOM', type: 'Equity', currency: 'USD' },
  { name: 'Taiwan Semiconductor', symbol: 'TSM', exchange: 'NYSE', displaySymbol: 'NYSE:TSM', type: 'Equity', currency: 'USD' },
  { name: 'ASML Holding', symbol: 'ASML', exchange: 'NASDAQ', displaySymbol: 'NASDAQ:ASML', type: 'Equity', currency: 'USD' },
  { name: 'Ferrari N.V.', symbol: 'RACE', exchange: 'MTA', displaySymbol: 'MIL:RACE', type: 'Equity', currency: 'EUR' },
  { name: 'LVMH', symbol: 'MC', exchange: 'EURONEXT', displaySymbol: 'EURONEXT:MC', type: 'Equity', currency: 'EUR' },
  { name: 'SAP SE', symbol: 'SAP', exchange: 'XETR', displaySymbol: 'XETR:SAP', type: 'Equity', currency: 'EUR' },
  { name: 'Airbus SE', symbol: 'AIR', exchange: 'EURONEXT', displaySymbol: 'EURONEXT:AIR', type: 'Equity', currency: 'EUR' },
);
const marketGroups = {
  azioni: [{ s: 'MIL:ENEL', d: 'Enel' }, { s: 'MIL:ENI', d: 'Eni' }, { s: 'MIL:ISP', d: 'Intesa Sanpaolo' }, { s: 'MIL:UCG', d: 'UniCredit' }],
  obbligazioni: [{ s: 'TVC:IT10Y', d: 'Rendimento BTP 10 anni' }, { s: 'TVC:DE10Y', d: 'Rendimento Bund 10 anni' }, { s: 'EUREX:FGBL1!', d: 'Future Euro-Bund' }, { s: 'EUREX:FBTP1!', d: 'Future Euro-BTP' }],
  fondi: [{ s: 'MIL:VWCE', d: 'Vanguard FTSE All-World' }, { s: 'MIL:CSSPX', d: 'iShares Core S&P 500' }, { s: 'MIL:VUSA', d: 'Vanguard S&P 500' }, { s: 'MIL:SWDA', d: 'iShares Core MSCI World' }],
};
const categoryLabels = { azioni: 'Azioni', obbligazioni: 'Obbligazioni', fondi: 'ETF & fondi', indici: 'Indici', cripto: 'Cripto', altri: 'Altri' };
const $ = selector => document.querySelector(selector);
let activeCategory = 'tutti';
let activeMarketTab = 'azioni';
let selectedInstrument = starterSymbols.find(item => item.displaySymbol === 'MIL:ENEL');
let searchResults = [...starterSymbols];
let favorites = new Set();
let simulations = [];
let currentSimulation = null;
let currentUser = null;
let quoteProviderConfigured = false;
let autoQuotesEnabled = false;
let watchlistOnly = false;
let sortAscending = true;
let authMode = 'login';
let simulationDialogMode = 'create';
let tradeSide = 'buy';
let tradeInstrument = null;
let tradeQuoteIsLive = false;
let quoteRequestId = 0;
let tradeQuoteRequestId = 0;
let toastTimer;
let searchTimer;

function showToast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2500);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Errore ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

function localBrowser() { return ['localhost', '127.0.0.1', '::1'].includes(location.hostname); }

async function checkServer() {
  const light = $('#server-light');
  const endpoint = new URL('/api/health', location.origin);
  const started = performance.now();
  try {
    const response = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error('offline');
    const data = await response.json();
    const latency = Math.round(performance.now() - started);
    light.className = 'server-light online';
    $('#server-label').textContent = `Server online · ${latency} ms`;
    $('#server-detail').textContent = localBrowser()
      ? 'Ambiente di sviluppo locale: http://localhost:3000'
      : location.protocol === 'https:'
        ? `Collegato in modo sicuro tramite ${location.hostname}`
        : `Collegato tramite ${location.hostname} · per accedere serve HTTPS`;
    const quotesWereEnabled = autoQuotesEnabled;
    quoteProviderConfigured = Boolean(data.marketSearch);
    autoQuotesEnabled = Boolean(data.autoQuotes);
    const providers = data.providers || [];
    const primaryProvider = providers.find(provider => provider.role === 'primaria') || providers.find(provider => provider.configured);
    const fallbackProviders = providers.filter(provider => provider.configured && provider.role?.startsWith('fallback')).map(provider => provider.name);
    const primaryName = primaryProvider?.name || 'Feed di mercato';
    $('#quote-provider-label').textContent = `${primaryName}${fallbackProviders.length ? ` · backup ${fallbackProviders.join(', ')}` : ''} + TradingView`;
    $('#market-source-note').textContent = quoteProviderConfigured
      ? `Fonte principale: ${primaryName}. Le API configurate si usano solo se Yahoo Finance non è disponibile.`
      : 'Catalogo incluso · attendo una quotazione di mercato disponibile.';
    const host = localBrowser() ? 'localhost' : location.hostname;
    const port = data.port || location.port || 3000;
    const scheme = location.protocol === 'https:' ? 'https' : 'http';
    $('#server-address').href = `${scheme}://${host}:${port}`;
    $('#server-address').textContent = `${scheme}://${host}:${port}`;
    if (currentUser && autoQuotesEnabled && !quotesWereEnabled && selectedInstrument) updateSelectedQuote(selectedInstrument);
  } catch {
    light.className = 'server-light offline';
    $('#server-label').textContent = 'Server non raggiungibile';
    $('#server-detail').textContent = 'Avvia il server per attivare la connessione';
    $('#server-address').removeAttribute('href');
    $('#server-address').textContent = 'In attesa del server locale';
  }
}

function setAuthMode(mode) {
  authMode = mode;
  document.querySelectorAll('.auth-tab').forEach(button => button.classList.toggle('active', button.dataset.authMode === mode));
  $('#auth-title').innerHTML = mode === 'login' ? 'Bentornato<span>.</span>' : 'Crea il tuo spazio<span>.</span>';
  $('#auth-submit').innerHTML = mode === 'login' ? 'Accedi <span>↗</span>' : 'Crea account <span>↗</span>';
  $('#auth-password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  $('#auth-error').textContent = '';
}

function showAuthentication(errorText = '') {
  $('#app-root').setAttribute('inert', '');
  $('#app-root').setAttribute('aria-hidden', 'true');
  $('#auth-overlay').hidden = false;
  if (!localBrowser() && location.protocol !== 'https:') {
    $('#auth-security').textContent = 'Se sei sul PC che ospita Lume, apri http://localhost:3000. Da un altro dispositivo va configurato HTTPS sul server.';
    $('#auth-submit').disabled = true;
  } else {
    $('#auth-security').textContent = 'Password protette con hash scrypt. Le simulazioni restano salvate sul server.';
    $('#auth-submit').disabled = false;
  }
  setAuthMode(authMode);
  if (errorText) $('#auth-error').textContent = errorText;
}

function numberFormat(value, currency, maximumFractionDigits = 2) {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: currency || 'EUR', maximumFractionDigits }).format(Number(value) || 0);
}

function categoryFor(item) {
  const type = `${item.type || ''} ${item.category || ''}`.toLowerCase();
  if (/index|indice/.test(type)) return 'indici';
  if (/crypto|cryptocurrency/.test(type)) return 'cripto';
  if (/bond|fixed income|yield|treasury/.test(type)) return 'obbligazioni';
  if (/etf|fund|mutual/.test(type)) return 'fondi';
  if (/equity|stock|common/.test(type)) return 'azioni';
  return 'altri';
}

function isFavorite(item) { return favorites.has(item.displaySymbol.toUpperCase()); }

async function toggleFavorite(item) {
  const symbol = item.displaySymbol.toUpperCase();
  const add = !favorites.has(symbol);
  try {
    const data = await api('/api/watchlist', { method: add ? 'POST' : 'DELETE', body: JSON.stringify({ symbol }) });
    favorites = new Set(data.symbols);
    renderInstruments();
    $('#watch-count').textContent = favorites.size;
    showToast(add ? 'Aggiunto alla tua watchlist.' : 'Rimosso dalla tua watchlist.');
  } catch (error) { showToast(error.message); }
}

function renderInstruments() {
  const query = $('#search-input').value.trim().toLocaleLowerCase('it');
  let items = searchResults.filter(item => {
    const matchCategory = activeCategory === 'tutti' || categoryFor(item) === activeCategory;
    const matchFavorite = !watchlistOnly || isFavorite(item);
    const haystack = `${item.name} ${item.displaySymbol} ${item.symbol} ${item.exchange} ${item.type}`.toLocaleLowerCase('it');
    return matchCategory && matchFavorite && haystack.includes(query);
  });
  items.sort((a, b) => a.name.localeCompare(b.name, 'it') * (sortAscending ? 1 : -1));
  $('#results-count').textContent = `${items.length} ${items.length === 1 ? 'strumento' : 'strumenti'}`;
  $('#no-results').hidden = items.length > 0;
  const rows = $('#instrument-rows');
  rows.replaceChildren(...items.map(item => {
    const row = document.createElement('tr');
    row.classList.toggle('selected-row', selectedInstrument?.displaySymbol === item.displaySymbol);
    row.tabIndex = 0;
    row.setAttribute('aria-label', `Apri ${item.name} · ${item.displaySymbol}`);
    const icon = document.createElement('span');
    icon.className = `asset-icon ${categoryFor(item) === 'obbligazioni' ? 'bond' : categoryFor(item) === 'fondi' ? 'fund' : ''}`;
    icon.textContent = (item.symbol || item.name).slice(0, 3);
    const detail = document.createElement('span');
    detail.className = 'asset-detail';
    const instrumentName = document.createElement('span');
    instrumentName.className = 'instrument-name';
    instrumentName.textContent = item.name;
    const descriptor = document.createElement('small');
    descriptor.textContent = `${item.type || 'Strumento'} · ${item.currency || '—'}`;
    detail.append(instrumentName, descriptor);
    const instrumentCell = document.createElement('div');
    instrumentCell.className = 'instrument-cell';
    instrumentCell.append(icon, detail);
    row.append(cell(instrumentCell), cell(item.displaySymbol, 'symbol'), cell(categoryLabel(categoryFor(item))), cell(item.exchange || item.country || '—'));
    const actions = document.createElement('td');
    const favoriteButton = document.createElement('button');
    favoriteButton.className = `star-button ${isFavorite(item) ? 'is-favorite' : ''}`;
    favoriteButton.type = 'button';
    favoriteButton.textContent = isFavorite(item) ? '★' : '☆';
    favoriteButton.setAttribute('aria-label', `${isFavorite(item) ? 'Rimuovi da' : 'Aggiungi a'} watchlist ${item.name}`);
    favoriteButton.addEventListener('click', event => { event.stopPropagation(); toggleFavorite(item); });
    const arrow = document.createElement('span');
    arrow.className = 'row-arrow';
    arrow.textContent = '↗';
    actions.append(favoriteButton, arrow);
    row.append(actions);
    row.addEventListener('click', () => selectInstrument(item));
    row.addEventListener('keydown', event => { if (event.key === 'Enter') selectInstrument(item); });
    return row;
  }));
}

function cell(content, className = '') {
  const td = document.createElement('td');
  if (className) td.className = className;
  if (content instanceof Node) td.append(content);
  else td.textContent = content;
  return td;
}

function categoryLabel(category) {
  return ({ azioni: 'Azione', obbligazioni: 'Obbligazione', fondi: 'ETF / fondo', indici: 'Indice', cripto: 'Cripto', altri: 'Altro' })[category] || 'Altro';
}

async function loadMarkets(query = '') {
  try {
    const data = await api(`/api/markets/search?q=${encodeURIComponent(query)}`);
    searchResults = data.results.map(item => ({ ...item, displaySymbol: item.displaySymbol || (item.exchange ? `${item.exchange}:${item.symbol}` : item.symbol) }));
    if (!query && data.source) {
      const sourceNote = data.source === 'Catalogo locale'
        ? `Catalogo locale: ${searchResults.length} strumenti.`
        : `Catalogo ampliato con ${data.source}: ${searchResults.length} strumenti caricati.`;
      const providerNotes = (data.diagnostics || []).map(provider => {
        const status = provider.configured ? provider.status : 'chiave non configurata su Cloudflare';
        return `${provider.name}: ${status}${provider.added ? ` (+${provider.added})` : ''}`;
      });
      const note = $('#market-source-note');
      note.textContent = providerNotes.length ? `${sourceNote} ${providerNotes.join(' · ')}` : sourceNote;
      note.title = providerNotes.join('\n');
    }
    renderInstruments();
  } catch (error) { showToast(error.message); }
}

function widgetContainer(selector) {
  const host = $(selector);
  host.replaceChildren();
  const wrap = document.createElement('div');
  wrap.className = 'tradingview-widget-container';
  const child = document.createElement('div');
  child.className = 'tradingview-widget-container__widget';
  wrap.append(child);
  host.append(wrap);
  return wrap;
}

function renderMarketOverview(category = activeMarketTab) {
  const wrap = widgetContainer('#market-overview');
  const script = document.createElement('script');
  script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js';
  script.async = true;
  script.textContent = JSON.stringify({ colorTheme: 'dark', dateRange: '1D', showChart: true, locale: 'it', isTransparent: true, showSymbolLogo: true, showFloatingTooltip: false, width: '100%', height: 200, tabs: [{ title: categoryLabels[category], symbols: marketGroups[category], originalTitle: categoryLabels[category] }] });
  wrap.append(script);
}

function renderTickerTape() {
  const wrap = widgetContainer('#ticker-tape');
  const script = document.createElement('script');
  script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js';
  script.async = true;
  script.textContent = JSON.stringify({ symbols: [{ proName: 'INDEX:FTSEMIB', title: 'FTSE MIB' }, { proName: 'FOREXCOM:SPXUSD', title: 'S&P 500' }, { proName: 'FOREXCOM:NSXUSD', title: 'Nasdaq 100' }, { proName: 'INDEX:DEU40', title: 'DAX' }, { proName: 'FX:EURUSD', title: 'EUR/USD' }], colorTheme: 'dark', isTransparent: true, displayMode: 'adaptive', locale: 'it', showSymbolLogo: false });
  wrap.append(script);
}

function renderChart(item = selectedInstrument) {
  if (!item) return;
  selectedInstrument = item;
  const symbol = item.displaySymbol;
  $('#chart-title').replaceChildren(document.createTextNode(item.name));
  const ticker = document.createElement('span');
  ticker.className = 'chart-symbol';
  ticker.textContent = symbol;
  $('#chart-title').append(ticker);
  $('#chart-link').href = `https://www.tradingview.com/symbols/${symbol.replace(':', '-')}/`;
  const wrap = widgetContainer('#live-chart');
  const script = document.createElement('script');
  script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
  script.async = true;
  script.textContent = JSON.stringify({ autosize: true, symbol, interval: 'D', timezone: 'Europe/Rome', theme: 'dark', style: '1', locale: 'it', enable_publishing: false, allow_symbol_change: false, calendar: false, support_host: 'https://www.tradingview.com', hide_side_toolbar: true, hide_top_toolbar: false, save_image: false, backgroundColor: '#111715', gridColor: 'rgba(43, 54, 47, 0.48)' });
  wrap.append(script);
  renderInstruments();
  updateSelectedQuote(item);
}

function selectInstrument(item) {
  selectedInstrument = item;
  renderChart(item);
  if (innerWidth < 760) $('#live-chart-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function formatInstrumentSymbol(item) { return item?.displaySymbol || item?.symbol || '—'; }

async function fetchQuote(item, targetCurrency = item.currency) {
  const url = new URL('/api/markets/quote', location.origin);
  url.searchParams.set('symbol', item.symbol);
  if (item.exchange) url.searchParams.set('exchange', item.exchange);
  if (targetCurrency) url.searchParams.set('currency', targetCurrency);
  if (item.currency) url.searchParams.set('nativeCurrency', item.currency);
  return api(url.toString());
}

function showQuote(item, quote) {
  const currency = quote.currency || item.currency || 'USD';
  $('#active-price').hidden = false;
  $('#active-price').textContent = numberFormat(quote.price, currency, 4);
  $('#active-price-state').className = 'quote-state live';
  const time = quote.timestamp ? new Date(quote.timestamp) : new Date();
  $('#active-price-state').textContent = `Prezzo automatico · ${quote.source || 'Twelve Data'} · ${new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(time)}`;
}

async function updateSelectedQuote(item) {
  const requestId = ++quoteRequestId;
  if (!currentUser) {
    $('#active-price').textContent = '—';
    $('#active-price-state').className = 'quote-state';
    $('#active-price-state').textContent = 'Accedi per aggiornare il prezzo';
    return;
  }
  if (!autoQuotesEnabled) {
    $('#active-price').textContent = '—';
    $('#active-price-state').className = 'quote-state waiting';
    $('#active-price-state').textContent = 'Per il prezzo automatico configura Twelve Data';
    return;
  }
  $('#active-price-state').className = 'quote-state waiting';
  $('#active-price-state').textContent = 'Aggiorno la quotazione…';
  try {
    const quote = await fetchQuote(item);
    if (requestId !== quoteRequestId || selectedInstrument?.displaySymbol !== item.displaySymbol) return;
    if (!Number.isFinite(Number(quote.price)) || Number(quote.price) <= 0) throw new Error('Quotazione non valida.');
    item.currency = quote.currency || item.currency;
    showQuote(item, quote);
  } catch (error) {
    if (requestId !== quoteRequestId) return;
    $('#active-price').textContent = '—';
    $('#active-price-state').className = 'quote-state unavailable';
    $('#active-price-state').textContent = error.message.includes('Prezzo non disponibile') ? 'Quotazione non disponibile per questo mercato' : error.message;
  }
}

async function loadCurrentSimulation(id, silent = false) {
  if (!id) return;
  try {
    const data = await api(`/api/simulations/${encodeURIComponent(id)}`);
    currentSimulation = data.simulation;
    localStorage.setItem(`lume.simulation.${currentUser.id}`, currentSimulation.id);
    renderSimulation();
  } catch (error) { if (!silent) showToast(error.message); }
}

function renderSimulationOptions() {
  const select = $('#simulation-select');
  select.replaceChildren(...simulations.map(simulation => {
    const option = document.createElement('option');
    option.value = simulation.id;
    option.textContent = simulation.name;
    return option;
  }));
  $('#simulation-count').textContent = `${simulations.length} ${simulations.length === 1 ? 'simulazione' : 'simulazioni'}`;
  const selectedId = currentSimulation?.id || localStorage.getItem(`lume.simulation.${currentUser.id}`) || simulations[0]?.id;
  if (selectedId) select.value = selectedId;
  if (selectedId && simulations.some(item => item.id === selectedId)) loadCurrentSimulation(selectedId);
}

function renderSimulation() {
  if (!currentSimulation) return;
  $('#simulation-select').value = currentSimulation.id;
  const currency = currentSimulation.currency;
  const pricedHoldings = currentSimulation.holdings.filter(item => Number(item.currentPrice) > 0);
  const unavailableQuotes = currentSimulation.holdings.length - pricedHoldings.length;
  const positionValue = pricedHoldings.reduce((sum, item) => sum + item.quantity * item.currentPrice, 0);
  const unrealizedPnl = pricedHoldings.reduce((sum, item) => sum + item.quantity * (item.currentPrice - item.averagePrice), 0);
  const capital = currentSimulation.cash + positionValue;
  $('#balance-value').textContent = numberFormat(capital, currency);
  $('#balance-note').textContent = `${numberFormat(currentSimulation.cash, currency)} liquidità · posizioni quotate ${numberFormat(positionValue, currency)} · P/L ${unrealizedPnl >= 0 ? '+' : ''}${numberFormat(unrealizedPnl, currency)}${unavailableQuotes ? ` · ${unavailableQuotes} quotazioni non disponibili: totale parziale` : ''}`;
  $('#trade-count').innerHTML = `${currentSimulation.trades.length} <em>in questa simulazione</em>`;
  const holdings = $('#holdings-list');
  holdings.replaceChildren(...currentSimulation.holdings.map(item => {
    const row = document.createElement('div');
    row.className = 'holding-row';
    const name = document.createElement('strong');
    name.textContent = item.name;
    const symbol = document.createElement('small');
    symbol.textContent = item.symbol;
    const quantity = document.createElement('span');
    quantity.textContent = `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 6 }).format(item.quantity)} unità`;
    const hasMarketPrice = Number(item.currentPrice) > 0;
    const marketPrice = hasMarketPrice ? Number(item.currentPrice) : null;
    const price = document.createElement('span');
    price.textContent = `Mercato ${hasMarketPrice ? numberFormat(marketPrice, item.currency) : 'non disponibile'}`;
    const value = document.createElement('span');
    value.textContent = `Valore ${hasMarketPrice ? numberFormat(item.quantity * marketPrice, item.currency) : 'non disponibile'} · costo medio ${numberFormat(item.averagePrice, item.currency)}`;
    const pnl = document.createElement('span');
    const unrealized = hasMarketPrice ? item.quantity * (marketPrice - item.averagePrice) : null;
    pnl.className = `holding-pnl ${hasMarketPrice ? (unrealized >= 0 ? 'positive' : 'negative') : 'unavailable'}`;
    const updatedAt = item.currentPriceUpdatedAt ? new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date(item.currentPriceUpdatedAt)) : null;
    pnl.textContent = hasMarketPrice ? `P/L ${unrealized >= 0 ? '+' : ''}${numberFormat(unrealized, item.currency)} · ${item.currentPriceSource || 'fonte dati'}${updatedAt ? ` · ${updatedAt}` : ''}` : 'P/L non calcolabile · quotazione live assente';
    const labels = document.createElement('span');
    labels.className = 'holding-labels';
    labels.append(name, symbol);
    const values = document.createElement('span');
    values.className = 'holding-values';
    values.append(quantity, price, value, pnl);
    const sellButton = document.createElement('button');
    sellButton.type = 'button';
    sellButton.className = 'trade-button sell holding-sell-button';
    sellButton.textContent = 'Vendi';
    sellButton.setAttribute('aria-label', `Vendi ${item.name}`);
    sellButton.addEventListener('click', () => openTrade('sell', instrumentFromHolding(item), item.quantity));
    values.append(sellButton);
    row.append(labels, values);
    return row;
  }));
  const hasHoldings = currentSimulation.holdings.length > 0;
  holdings.hidden = !hasHoldings;
  $('#holdings-panel').classList.toggle('has-holdings', hasHoldings);
  $('#holdings-panel').querySelector('svg').hidden = hasHoldings;
  $('#holdings-panel').querySelector('.chart-empty-label').hidden = hasHoldings;
  $('.nav-count').textContent = currentSimulation.holdings.length;
  renderPortfolioBreakdown();
  renderTradeHistory();
}

function renderPortfolioBreakdown() {
  if (!currentSimulation) return;
  const currency = currentSimulation.currency;
  const positions = currentSimulation.holdings.map((item, index) => {
    const averagePrice = Number(item.averagePrice) || 0;
    const hasMarketPrice = Number(item.currentPrice) > 0;
    const currentPrice = hasMarketPrice ? Number(item.currentPrice) : null;
    const quantity = Number(item.quantity) || 0;
    const invested = quantity * averagePrice;
    const marketValue = hasMarketPrice ? quantity * currentPrice : null;
    const pnl = hasMarketPrice ? marketValue - invested : null;
    const changePercent = hasMarketPrice && invested > 0 ? pnl / invested * 100 : null;
    return { item, index, averagePrice, currentPrice, hasMarketPrice, quantity, invested, marketValue, pnl, changePercent };
  });
  const cash = Math.max(0, Number(currentSimulation.cash) || 0);
  const positionsValue = positions.reduce((sum, position) => sum + (position.hasMarketPrice ? position.marketValue : 0), 0);
  const total = cash + positionsValue;
  $('#portfolio-management-total').textContent = numberFormat(total, currency);
  $('#allocation-total').textContent = numberFormat(total, currency);

  const colors = ['#b9e889', '#6dd3b2', '#8ba7ff', '#d2a7f4', '#f0b879', '#ed8b88', '#74c8e8', '#d7df79', '#9d9be8', '#e7a3c4'];
  const segments = [];
  const allocations = [{ name: 'Liquidità', value: cash, color: '#607064' }, ...positions.filter(position => position.hasMarketPrice).map(position => ({ name: position.item.name, value: position.marketValue, color: colors[position.index % colors.length] }))].filter(item => item.value > 0);
  let cursor = 0;
  for (const allocation of allocations) {
    const share = total > 0 ? allocation.value / total * 100 : 0;
    const end = cursor + share;
    segments.push(`${allocation.color} ${cursor}% ${end}%`);
    allocation.share = share;
    cursor = end;
  }
  const pie = $('#allocation-pie');
  pie.style.background = segments.length ? `conic-gradient(${segments.join(', ')})` : '#26312a';
  pie.setAttribute('aria-label', allocations.map(item => `${item.name}: ${item.share.toFixed(1)}%`).join(', ') || 'Portafoglio vuoto');
  $('#allocation-legend').replaceChildren(...allocations.map(allocation => {
    const row = document.createElement('div');
    row.className = 'allocation-legend-row';
    const label = document.createElement('span');
    label.className = 'allocation-legend-label';
    const swatch = document.createElement('i');
    swatch.style.backgroundColor = allocation.color;
    const name = document.createElement('span');
    name.textContent = allocation.name;
    label.append(swatch, name);
    const amount = document.createElement('strong');
    amount.textContent = `${numberFormat(allocation.value, currency)} · ${allocation.share.toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`;
    row.append(label, amount);
    return row;
  }));

  const table = $('#portfolio-positions');
  table.replaceChildren(...positions.map(position => {
    const { item, averagePrice, currentPrice, quantity, invested, marketValue, pnl, changePercent } = position;
    const row = document.createElement('tr');
    const identity = document.createElement('td');
    identity.className = 'portfolio-position-name';
    const name = document.createElement('strong');
    name.textContent = item.name;
    const symbol = document.createElement('small');
    symbol.textContent = item.symbol;
    identity.append(name, symbol);
    row.append(identity);
    const cells = [new Intl.NumberFormat('it-IT', { maximumFractionDigits: 6 }).format(quantity), numberFormat(averagePrice, item.currency, 4)];
    for (const value of cells) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    const currentPriceCell = document.createElement('td');
    currentPriceCell.className = 'portfolio-current-price';
    const currentPriceLabel = document.createElement('strong');
    currentPriceLabel.textContent = position.hasMarketPrice ? numberFormat(currentPrice, item.currency, 4) : '—';
    const quoteSource = document.createElement('small');
    const updatedAt = item.currentPriceUpdatedAt ? new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' }).format(new Date(item.currentPriceUpdatedAt)) : null;
    quoteSource.textContent = position.hasMarketPrice ? `${item.currentPriceSource || 'fonte dati'}${updatedAt ? ` · ${updatedAt}` : ''}` : 'Quotazione live assente';
    currentPriceCell.append(currentPriceLabel, quoteSource);
    row.append(currentPriceCell);
    for (const value of [numberFormat(invested, currency), position.hasMarketPrice ? numberFormat(marketValue, currency) : '—']) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    const change = document.createElement('td');
    change.className = `portfolio-change ${position.hasMarketPrice ? (pnl >= 0 ? 'positive' : 'negative') : 'unavailable'}`;
    const changeAmount = document.createElement('strong');
    changeAmount.textContent = position.hasMarketPrice ? `${pnl >= 0 ? '+' : ''}${numberFormat(pnl, currency)}` : '—';
    const changeRatio = document.createElement('small');
    changeRatio.textContent = position.hasMarketPrice ? `${changePercent >= 0 ? '+' : ''}${changePercent.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : 'non calcolabile';
    change.append(changeAmount, changeRatio);
    row.append(change);
    return row;
  }));
  $('#portfolio-empty').hidden = positions.length > 0;
}

function renderTradeHistory() {
  const container = $('#trade-history');
  if (!currentSimulation?.trades.length) {
    container.innerHTML = '<p class="empty-history">Qui appariranno gli acquisti e le vendite della simulazione selezionata.</p>';
    return;
  }
  container.replaceChildren(...currentSimulation.trades.slice(0, 8).map(trade => {
    const row = document.createElement('div');
    row.className = 'history-row';
    const side = document.createElement('span');
    side.className = `history-side ${trade.side}`;
    side.textContent = trade.side === 'buy' ? 'Compra' : 'Vendi';
    const title = document.createElement('span');
    title.className = 'history-title';
    const strong = document.createElement('strong');
    strong.textContent = trade.name;
    const ticker = document.createElement('small');
    ticker.textContent = trade.symbol;
    title.append(strong, ticker);
    const quantity = document.createElement('span');
    quantity.textContent = `${new Intl.NumberFormat('it-IT', { maximumFractionDigits: 6 }).format(trade.quantity)} unità`;
    const price = document.createElement('span');
    price.textContent = numberFormat(trade.price, trade.currency);
    const total = document.createElement('strong');
    total.textContent = numberFormat(trade.total, trade.currency);
    const date = document.createElement('small');
    date.textContent = new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(trade.timestamp));
    row.append(side, title, quantity, price, total, date);
    return row;
  }));
}

async function enterApp(data) {
  currentUser = data.user;
  simulations = data.simulations || [];
  $('#greeting-name').textContent = currentUser.username;
  $('#username-display').textContent = currentUser.username;
  $('#user-avatar').textContent = currentUser.username.slice(0, 1).toUpperCase();
  $('#watch-count').textContent = '…';
  const watch = await api('/api/watchlist').catch(() => ({ symbols: [] }));
  favorites = new Set(watch.symbols || []);
  $('#watch-count').textContent = favorites.size;
  $('#auth-overlay').hidden = true;
  $('#app-root').removeAttribute('inert');
  $('#app-root').setAttribute('aria-hidden', 'false');
  renderSimulationOptions();
  await loadMarkets('');
  if (selectedInstrument) renderChart(selectedInstrument);
}

function showSimulationDialog(mode) {
  simulationDialogMode = mode;
  $('#simulation-dialog-title').textContent = mode === 'rename' ? 'Rinomina simulazione' : 'Nuova simulazione';
  $('#simulation-name').value = mode === 'rename' ? (currentSimulation?.name || '') : `Simulazione ${simulations.length + 1}`;
  $('#simulation-currency').value = mode === 'rename' ? currentSimulation.currency : 'EUR';
  $('#simulation-currency').disabled = mode === 'rename';
  $('#simulation-cash').value = mode === 'rename' ? currentSimulation.initialCash : 25000;
  $('#simulation-cash').disabled = mode === 'rename';
  $('#simulation-submit').innerHTML = mode === 'rename' ? 'Salva nome <span>↗</span>' : 'Crea simulazione <span>↗</span>';
  $('#simulation-error').textContent = '';
  $('#simulation-dialog').showModal();
}

function instrumentFromHolding(holding) {
  const displaySymbol = holding.symbol || holding.providerSymbol;
  const [symbolExchange, symbolTicker] = String(displaySymbol || '').split(':');
  return {
    name: holding.name || symbolTicker || displaySymbol,
    symbol: holding.providerSymbol || symbolTicker || displaySymbol,
    exchange: holding.exchange || (symbolTicker ? symbolExchange : ''),
    displaySymbol,
    currency: holding.nativeCurrency || holding.currency || currentSimulation?.currency,
  };
}

async function openTrade(side, instrument = selectedInstrument, suggestedQuantity = '') {
  if (!instrument || !currentSimulation) return showToast('Accedi e seleziona una simulazione.');
  const openingInstrument = instrument;
  tradeInstrument = openingInstrument;
  const requestId = ++tradeQuoteRequestId;
  tradeSide = side;
  tradeQuoteIsLive = false;
  document.querySelectorAll('.trade-side').forEach(button => button.classList.toggle('active', button.dataset.side === side));
  $('#trade-title').textContent = side === 'buy' ? 'Compra titolo' : 'Vendi titolo';
  $('#trade-submit').innerHTML = `${side === 'buy' ? 'Conferma acquisto' : 'Conferma vendita'} <span>↗</span>`;
  $('#trade-instrument').textContent = `${openingInstrument.name} · ${formatInstrumentSymbol(openingInstrument)}`;
  $('#trade-currency-label').textContent = currentSimulation.currency;
  $('#trade-quantity').value = suggestedQuantity ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 6, useGrouping: false }).format(suggestedQuantity) : '';
  $('#trade-price').value = '';
  $('#trade-price').readOnly = true;
  $('#trade-submit').disabled = true;
  $('#trade-error').textContent = '';
  $('#quote-hint').textContent = 'Recupero automatico del prezzo…';
  $('#trade-dialog').showModal();
  if (autoQuotesEnabled) {
    try {
      const quote = await fetchQuote(openingInstrument, currentSimulation.currency);
      if (requestId !== tradeQuoteRequestId) return;
      if (!Number.isFinite(Number(quote.price)) || Number(quote.price) <= 0) throw new Error('Quotazione non valida.');
      $('#trade-currency-label').textContent = quote.currency || currentSimulation.currency;
      $('#trade-price').value = quote.price;
      tradeQuoteIsLive = true;
      $('#quote-hint').textContent = `Prezzo automatico da ${quote.source || (quoteProviderConfigured ? 'Twelve Data' : 'simulazione')} · il server lo aggiorna al momento dell’ordine.`;
      $('#trade-submit').disabled = false;
    } catch (error) {
      if (requestId !== tradeQuoteRequestId) return;
      $('#quote-hint').textContent = `${error.message} Riprova tra poco per aggiornare il prezzo automatico.`;
      $('#trade-error').textContent = error.message;
    }
  } else {
    $('#quote-hint').textContent = 'Prezzo automatico non disponibile: verifica la connessione al server.';
  }
}

function renderToday() {
  $('#today-date').textContent = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date()).toLocaleUpperCase('it');
}

document.querySelectorAll('.auth-tab').forEach(button => button.addEventListener('click', () => setAuthMode(button.dataset.authMode)));
$('#auth-form').addEventListener('submit', async event => {
  event.preventDefault();
  $('#auth-error').textContent = '';
  $('#auth-submit').disabled = true;
  try {
    const path = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const data = await api(path, { method: 'POST', body: JSON.stringify({ username: $('#auth-username').value.trim(), password: $('#auth-password').value }) });
    await enterApp(data);
  } catch (error) { $('#auth-error').textContent = error.message; }
  finally { $('#auth-submit').disabled = !localBrowser() && location.protocol !== 'https:'; }
});

$('#logout-button').addEventListener('click', async () => {
  try { await api('/api/auth/logout', { method: 'POST', body: '{}' }); } catch { /* il cookie potrebbe essere già scaduto */ }
  currentUser = null;
  currentSimulation = null;
  showAuthentication();
});

$('#simulation-select').addEventListener('change', event => loadCurrentSimulation(event.target.value));
$('#new-simulation').addEventListener('click', () => showSimulationDialog('create'));
$('#rename-simulation').addEventListener('click', () => showSimulationDialog('rename'));
$('#simulation-form').addEventListener('submit', async event => {
  event.preventDefault();
  $('#simulation-error').textContent = '';
  const payload = { name: $('#simulation-name').value.trim(), currency: $('#simulation-currency').value, initialCash: Number($('#simulation-cash').value) };
  try {
    if (simulationDialogMode === 'rename') {
      const data = await api(`/api/simulations/${encodeURIComponent(currentSimulation.id)}`, { method: 'PATCH', body: JSON.stringify({ name: payload.name }) });
      currentSimulation = data.simulation;
      simulations = simulations.map(item => item.id === currentSimulation.id ? currentSimulation : item);
    } else {
      const data = await api('/api/simulations', { method: 'POST', body: JSON.stringify(payload) });
      currentSimulation = data.simulation;
      simulations.unshift(currentSimulation);
    }
    $('#simulation-dialog').close();
    renderSimulationOptions();
    showToast(simulationDialogMode === 'rename' ? 'Nome aggiornato.' : 'Nuova simulazione creata.');
  } catch (error) { $('#simulation-error').textContent = error.message; }
});

document.querySelectorAll('.dialog-close').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
document.querySelectorAll('.trade-side').forEach(button => button.addEventListener('click', () => {
  tradeSide = button.dataset.side;
  document.querySelectorAll('.trade-side').forEach(item => item.classList.toggle('active', item === button));
  $('#trade-title').textContent = tradeSide === 'buy' ? 'Compra titolo' : 'Vendi titolo';
  $('#trade-submit').innerHTML = `${tradeSide === 'buy' ? 'Conferma acquisto' : 'Conferma vendita'} <span>↗</span>`;
}));
$('#buy-button').addEventListener('click', () => openTrade('buy'));
$('#sell-button').addEventListener('click', () => openTrade('sell'));
$('#trade-form').addEventListener('submit', async event => {
  event.preventDefault();
  $('#trade-error').textContent = '';
  if (!currentSimulation || !tradeInstrument) return;
  const payload = {
    side: tradeSide, symbol: tradeInstrument.displaySymbol, name: tradeInstrument.name,
    currency: currentSimulation.currency, nativeCurrency: tradeInstrument.currency || currentSimulation.currency,
    quantity: Number($('#trade-quantity').value), price: Number($('#trade-price').value),
    useLiveQuote: tradeQuoteIsLive, providerSymbol: tradeInstrument.symbol, exchange: tradeInstrument.exchange,
  };
  $('#trade-submit').disabled = true;
  try {
    const result = await api(`/api/simulations/${encodeURIComponent(currentSimulation.id)}/trades`, { method: 'POST', body: JSON.stringify(payload) });
    currentSimulation = result.simulation;
    simulations = simulations.map(item => item.id === currentSimulation.id ? currentSimulation : item);
    $('#trade-dialog').close();
    renderSimulationOptions();
    showToast(`${tradeSide === 'buy' ? 'Acquisto' : 'Vendita'} virtuale salvata al prezzo automatico ${numberFormat(result.trade.price, result.trade.currency)}.`);
  } catch (error) { $('#trade-error').textContent = error.message; }
  finally { $('#trade-submit').disabled = false; }
});

document.querySelectorAll('.category-tab').forEach(button => button.addEventListener('click', () => {
  activeCategory = button.dataset.category;
  watchlistOnly = false;
  document.querySelectorAll('.category-tab').forEach(tab => tab.classList.toggle('active', tab === button));
  renderInstruments();
}));
document.querySelectorAll('.mover-tab').forEach(button => button.addEventListener('click', () => {
  activeMarketTab = button.dataset.marketTab;
  document.querySelectorAll('.mover-tab').forEach(tab => tab.classList.toggle('selected', tab === button));
  renderMarketOverview(activeMarketTab);
}));
$('#search-input').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadMarkets($('#search-input').value.trim()), 280);
});
$('#sort-button').addEventListener('click', event => {
  sortAscending = !sortAscending;
  event.currentTarget.innerHTML = `Nome <span>${sortAscending ? '↓' : '↑'}</span>`;
  renderInstruments();
});
$('#explore-button').addEventListener('click', () => $('#instruments').scrollIntoView({ behavior: 'smooth' }));
$('#all-markets').addEventListener('click', () => $('#instruments').scrollIntoView({ behavior: 'smooth' }));
$('#filter-button').addEventListener('click', () => showToast('Usa le categorie sopra l’elenco per filtrare gli strumenti.'));
$('#new-watchlist').addEventListener('click', () => $('#watchlist-link').click());
$('#watchlist-link').addEventListener('click', () => {
  watchlistOnly = !watchlistOnly;
  activeCategory = 'tutti';
  document.querySelectorAll('.category-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.category === 'tutti'));
  renderInstruments();
  $('#instruments').scrollIntoView({ behavior: 'smooth' });
  if (watchlistOnly) showToast('La tua watchlist è salvata nel profilo.');
});
document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.nav-item').forEach(nav => nav.classList.toggle('active', nav === button));
  const view = button.dataset.view;
  $('#page-crumb').textContent = button.textContent.trim();
  if (view === 'overview') window.scrollTo({ top: 0, behavior: 'smooth' });
  else if (view === 'markets') $('#instruments').scrollIntoView({ behavior: 'smooth' });
  else $('#portfolio-management').scrollIntoView({ behavior: 'smooth' });
  if (innerWidth <= 760) setMobileSidebar(false);
}));
function setMobileSidebar(open) {
  $('#sidebar').classList.toggle('open', open);
  $('#sidebar-backdrop').hidden = !open;
  $('#mobile-menu').setAttribute('aria-expanded', String(open));
  $('#mobile-menu').setAttribute('aria-label', open ? 'Menu aperto' : 'Apri menu');
}
$('#mobile-menu').addEventListener('click', () => setMobileSidebar(!$('#sidebar').classList.contains('open')));
$('#sidebar-close').addEventListener('click', () => setMobileSidebar(false));
$('#sidebar-backdrop').addEventListener('click', () => setMobileSidebar(false));
$('#server-retry').addEventListener('click', checkServer);
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#search-input').focus(); }
  if (event.key === 'Escape') setMobileSidebar(false);
});
window.addEventListener('resize', () => { if (innerWidth > 760) setMobileSidebar(false); });

renderToday();
renderTickerTape();
renderMarketOverview();
checkServer();
setInterval(checkServer, 5000);
setInterval(() => {
  if (!document.hidden && currentUser && autoQuotesEnabled && selectedInstrument && !$('#trade-dialog').open) updateSelectedQuote(selectedInstrument);
}, 15000);
setInterval(() => {
  if (!document.hidden && currentUser && currentSimulation && !$('#trade-dialog').open) loadCurrentSimulation(currentSimulation.id, true);
}, 60000);
api('/api/auth/me').then(enterApp).catch(error => showAuthentication(error.status === 426 ? error.message : 'Accedi o crea un account per aprire i tuoi progressi salvati.'));
