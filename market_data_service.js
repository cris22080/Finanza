'use strict';

const marketProviders = require('./market_provider_service');

const WATCHLIST = [
  { ticker: 'AAPL', assetClass: 'STOCK', name: 'Apple Inc.' },
  { ticker: 'MSFT', assetClass: 'STOCK', name: 'Microsoft Corporation' },
  { ticker: 'NVDA', assetClass: 'STOCK', name: 'NVIDIA Corporation' },
  { ticker: 'IEF', assetClass: 'GOV_BOND', name: 'iShares 7-10 Year Treasury Bond ETF' },
  { ticker: 'TLT', assetClass: 'GOV_BOND', name: 'iShares 20+ Year Treasury Bond ETF' },
  { ticker: 'SHY', assetClass: 'GOV_BOND', name: 'iShares 1-3 Year Treasury Bond ETF' },
  { ticker: 'LQD', assetClass: 'CORP_BOND', name: 'iShares iBoxx Investment Grade Corporate Bond ETF' },
  { ticker: 'HYG', assetClass: 'CORP_BOND', name: 'iShares iBoxx High Yield Corporate Bond ETF' },
];

const cache = { value: null, expiresAt: 0 };
function technicalsFromCloses(closes) {
  if (closes.length < 2) throw new Error('Storico prezzi insufficiente');
  const latest = closes[0];
  const change = days => {
    const prior = closes[Math.min(days, closes.length - 1)];
    return prior ? ((latest / prior) - 1) * 100 : 0;
  };
  const sma = days => closes.length < days ? null : closes.slice(0, days).reduce((sum, value) => sum + value, 0) / days;
  const changes = closes.slice(0, 15).map((value, index, arr) => index + 1 < arr.length ? value - arr[index + 1] : null).filter(Number.isFinite);
  const gains = changes.map(value => Math.max(0, value));
  const losses = changes.map(value => Math.max(0, -value));
  const averageGain = gains.reduce((a, b) => a + b, 0) / Math.max(1, changes.length);
  const averageLoss = losses.reduce((a, b) => a + b, 0) / Math.max(1, changes.length);
  const rsi = averageLoss === 0 ? 100 : 100 - (100 / (1 + averageGain / averageLoss));
  return { currentPrice: latest, change1dPct: change(1), change7dPct: change(7), change30dPct: change(30), rsi14: rsi, sma20: sma(20), sma50: sma(50), trend: latest > (sma(20) || 0) ? 'UP' : 'DOWN' };
}

function mockCloses(ticker, count = 60) {
  let seed = [...ticker].reduce((total, char) => total + char.charCodeAt(0), 0);
  const random = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const base = ({ AAPL: 220, MSFT: 420, NVDA: 140, IEF: 95, TLT: 88, SHY: 82, LQD: 108, HYG: 78 })[ticker] || 100;
  const chronological = [base * (0.88 + random() * 0.1)];
  for (let i = 1; i < count; i += 1) {
    const drift = ticker === 'HYG' || ticker === 'NVDA' ? 0.0011 : 0.0003;
    chronological.push(chronological.at(-1) * (1 + drift + (random() - 0.5) * 0.022));
  }
  return chronological.reverse();
}

async function fetchUsdToEur() {
  try {
    const fx = await marketProviders.getFxRate('EUR', 'USD');
    return fx?.rate > 0 ? 1 / fx.rate : 0.92;
  } catch { return 0.92; }
}

function mockNews() {
  const now = Date.now();
  return [
    { title: 'Mercati in attesa dei prossimi dati su inflazione e tassi', date: new Date(now - 25 * 60_000).toISOString(), source: 'Market Brief (simulato)', summary: 'Gli operatori valutano l’evoluzione dei prezzi e le indicazioni delle banche centrali.', ticker: null },
    { title: 'Rendimenti obbligazionari sotto osservazione', date: new Date(now - 90 * 60_000).toISOString(), source: 'Market Brief (simulato)', summary: 'Le variazioni dei rendimenti possono influenzare i prezzi dei Treasury e delle obbligazioni corporate.', ticker: null },
    { title: 'Titoli tecnologici: attenzione ai risultati trimestrali', date: new Date(now - 3 * 60 * 60_000).toISOString(), source: 'Market Brief (simulato)', summary: 'Il mercato monitora ricavi, margini e indicazioni sulle prospettive del settore.', ticker: 'AAPL' },
  ];
}

async function fetchMarketNews() {
  const news = await marketProviders.getNews();
  return news.length ? news : mockNews();
}

async function collectMarketData({ force = false } = {}) {
  if (!force && cache.value && cache.expiresAt > Date.now()) return structuredClone(cache.value);
  const usdToEur = await fetchUsdToEur();
  const assets = await Promise.all(WATCHLIST.map(async asset => {
    let remote = null;
    try { remote = await marketProviders.getAssetData(asset.ticker, '', 'USD'); }
    catch { /* Fallback deterministico quando i provider non sono disponibili. */ }
    const closes = remote?.closes?.length ? remote.closes : mockCloses(asset.ticker);
    if (remote?.quote?.price) closes[0] = remote.quote.price;
    const metrics = technicalsFromCloses(closes.map(value => value * usdToEur));
    return { ...asset, ...metrics, nativePrice: closes[0], nativeCurrency: 'USD', currency: 'EUR', fxUsdToEur: usdToEur, source: remote?.quoteSource || 'simulato', historySource: remote?.historySource || 'simulato' };
  }));
  let news;
  try { news = await fetchMarketNews(); } catch { news = mockNews(); }
  const result = { asOf: new Date().toISOString(), mode: assets.some(asset => asset.source !== 'simulato') || news.some(item => !item.source.includes('simulato')) ? 'provider' : 'mock', providers: marketProviders.providerStatus(), assets, news };
  cache.value = result;
  cache.expiresAt = Date.now() + 5 * 60_000;
  return structuredClone(result);
}

module.exports = { WATCHLIST, collectMarketData, technicalsFromCloses };
