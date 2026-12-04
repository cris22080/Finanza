import YahooFinance from 'yahoo-finance2';
import { marketUniverse, yahooSymbolAliases } from '../market-universe.mjs';

const yahooFinance = new YahooFinance();
const workerUrl = String(process.env.LUME_WORKER_URL || '').replace(/\/$/, '');
const agentSecret = process.env.LUME_AGENT_SECRET;
const agentUsername = process.env.LUME_AGENT_USERNAME;
const geminiKey = process.env.GEMINI_API_KEY;
const runId = process.env.GITHUB_RUN_ID || `local-${Date.now()}`;
const dryRun = String(process.env.DRY_RUN || 'true').toLowerCase() !== 'false';
const yahooSymbolByApp = new Map([...yahooSymbolAliases].map(([yahoo, app]) => [app.toUpperCase(), yahoo]));
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

for (const [name, value] of Object.entries({ LUME_WORKER_URL: workerUrl, LUME_AGENT_SECRET: agentSecret, LUME_AGENT_USERNAME: agentUsername, GEMINI_API_KEY: geminiKey })) {
  if (!value) throw new Error(`Variabile GitHub Actions mancante: ${name}`);
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000), ...options });
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { error: text.slice(0, 500) }; }
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${data.error || data.message || 'richiesta fallita'}`);
  return data;
}

function mean(values) { return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null; }
function changePercent(current, previous) { return previous > 0 ? (current / previous - 1) * 100 : null; }

function rsi14(values) {
  if (values.length < 15) return null;
  const changes = values.slice(1).map((value, index) => value - values[index]);
  let averageGain = mean(changes.slice(0, 14).map(value => Math.max(0, value)));
  let averageLoss = mean(changes.slice(0, 14).map(value => Math.max(0, -value)));
  for (const change of changes.slice(14)) {
    averageGain = (averageGain * 13 + Math.max(0, change)) / 14;
    averageLoss = (averageLoss * 13 + Math.max(0, -change)) / 14;
  }
  if (averageGain === 0 && averageLoss === 0) return 50;
  if (averageLoss === 0) return 100;
  const relativeStrength = averageGain / averageLoss;
  return 100 - 100 / (1 + relativeStrength);
}

function summarizeHistory(asset, chart) {
  const bars = (chart.quotes || [])
    .filter(bar => Number.isFinite(Number(bar.close)) && Number(bar.close) > 0)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  const closes = bars.map(bar => Number(bar.close));
  if (closes.length < 2) return { ticker: asset.symbol, priority: asset.priority, status: 'NO_DATA', tradable: asset.tradable };

  const latestBar = bars.at(-1);
  const quote = Number(chart.meta?.regularMarketPrice);
  const currentPrice = Number.isFinite(quote) && quote > 0 ? quote : closes.at(-1);
  const quoteTime = chart.meta?.regularMarketTime ? new Date(chart.meta.regularMarketTime) : new Date();
  const sameSessionDay = quoteTime.toISOString().slice(0, 10) === new Date(latestBar.date).toISOString().slice(0, 10);
  const prices = [...closes];
  if (sameSessionDay) prices[prices.length - 1] = currentPrice;
  else if (currentPrice !== closes.at(-1)) prices.push(currentPrice);

  const pctAt = lookback => prices.length > lookback ? changePercent(currentPrice, prices[prices.length - 1 - lookback]) : null;
  const sma = period => prices.length >= period ? mean(prices.slice(-period)) : null;
  const oneDay = pctAt(1), sevenDays = pctAt(7), thirtyDays = pctAt(30), rsi = rsi14(prices);
  const sma20 = sma(20), sma50 = sma(50);
  let regime = 'NEUTRAL';
  if (sma20 && sma50 && currentPrice > sma20 && sma20 > sma50) regime = 'UPTREND';
  else if (sma20 && sma50 && currentPrice < sma20 && sma20 < sma50) regime = 'DOWNTREND';
  else if (rsi !== null && rsi < 30) regime = 'OVERSOLD';
  else if (rsi !== null && rsi > 70) regime = 'OVERBOUGHT';

  return {
    ticker: asset.symbol,
    name: asset.name,
    type: asset.type,
    country: asset.country,
    exchange: asset.exchange,
    currency: chart.meta?.currency || asset.currency,
    asset_class: asset.assetClass,
    tradable: asset.tradable,
    priority: asset.priority,
    position_pnl_pct: asset.positionPnlPct,
    status: 'OK',
    price: Number(currentPrice.toFixed(4)),
    change_1d_pct: oneDay === null ? null : Number(oneDay.toFixed(2)),
    change_7d_pct: sevenDays === null ? null : Number(sevenDays.toFixed(2)),
    change_30d_pct: thirtyDays === null ? null : Number(thirtyDays.toFixed(2)),
    rsi_14: rsi === null ? null : Number(rsi.toFixed(1)),
    sma_20: sma20 === null ? null : Number(sma20.toFixed(4)),
    sma_50: sma50 === null ? null : Number(sma50.toFixed(4)),
    regime,
  };
}

async function fetchAsset(asset) {
  const yahooSymbol = yahooSymbolByApp.get(asset.symbol.toUpperCase()) || asset.symbol;
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const history = await yahooFinance.chart(yahooSymbol, {
        period1: new Date(Date.now() - 100 * 86_400_000),
        interval: '1d',
      });
      return summarizeHistory(asset, history);
    } catch (error) {
      lastError = error;
      const message = String(error?.message || error);
      if (/no data found|invalid symbol|not found/i.test(message)) break;
      if (attempt < 2) await wait(1_000 * (2 ** attempt) + Math.floor(Math.random() * 400));
    }
  }
  return { ticker: asset.symbol, priority: asset.priority, tradable: asset.tradable, status: 'NO_DATA', error: String(lastError?.message || 'Dati non disponibili').slice(0, 120) };
}

async function fetchUniverse(assets) {
  const results = new Array(assets.length);
  let cursor = 0;
  const workers = Array.from({ length: 3 }, async () => {
    while (cursor < assets.length) {
      const index = cursor++;
      results[index] = await fetchAsset(assets[index]);
      await wait(300);
    }
  });
  await Promise.all(workers);
  return results;
}

function decodeXml(value) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ').trim();
}

async function fetchRssNews() {
  const feeds = [
    'https://finance.yahoo.com/news/rssindex',
    'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664',
  ];
  const articles = [];
  for (const url of feeds) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000), headers: { 'User-Agent': 'Lume-Finance-GitHub-Action/1.0' } });
      if (!response.ok) continue;
      const xml = await response.text();
      for (const item of xml.match(/<item\b[\s\S]*?<\/item>/gi) || []) {
        const get = tag => item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))?.[1] || '';
        const title = decodeXml(get('title'));
        const summary = decodeXml(get('description')).slice(0, 240);
        const date = decodeXml(get('pubDate'));
        if (title) articles.push({ title, summary, published_at: date || null, source: new URL(url).hostname });
      }
    } catch { /* Il job può proseguire con le notizie raccolte dal Worker. */ }
  }
  return articles;
}

function validateAgentResponse(response, context, metrics) {
  if (!['RISK_ON', 'RISK_OFF', 'NEUTRAL'].includes(response?.market_regime) || !Array.isArray(response.decisions)) {
    throw new Error('Gemini ha restituito un JSON con schema non valido.');
  }
  const universeByTicker = new Map(context.universe.map(asset => [asset.symbol.toUpperCase(), asset]));
  const available = new Set(metrics.filter(asset => asset.status === 'OK').map(asset => asset.ticker.toUpperCase()));
  const candidateTickers = new Set();
  response.purchase_candidates = (Array.isArray(response.purchase_candidates) ? response.purchase_candidates : []).slice(0, 5).map(candidate => {
    const ticker = String(candidate?.ticker || '').toUpperCase();
    const asset = universeByTicker.get(ticker);
    const issues = [];
    if (!ticker) issues.push('ticker mancante');
    else if (!asset) issues.push('ticker fuori dall’universo');
    if (asset && !asset.tradable) issues.push('strumento non negoziabile');
    if (ticker && !available.has(ticker)) issues.push('dati di mercato non disponibili');
    if (ticker && candidateTickers.has(ticker)) issues.push('candidato duplicato');
    if (ticker) candidateTickers.add(ticker);
    if (!['BUY_CANDIDATE', 'WATCH'].includes(candidate?.stance)) issues.push('classificazione non riconosciuta');
    if (typeof candidate?.conviction !== 'number' || candidate.conviction < 0 || candidate.conviction > 1) issues.push('convinzione non valida');
    if (typeof candidate?.reasoning !== 'string' || !candidate.reasoning.trim()) issues.push('motivazione mancante');
    return {
      ticker: ticker || '(ticker mancante)',
      stance: ['BUY_CANDIDATE', 'WATCH'].includes(candidate?.stance) ? candidate.stance : 'WATCH',
      conviction: typeof candidate?.conviction === 'number' && candidate.conviction >= 0 && candidate.conviction <= 1 ? candidate.conviction : 0,
      reasoning: typeof candidate?.reasoning === 'string' && candidate.reasoning.trim() ? candidate.reasoning.trim() : 'Gemini non ha fornito una motivazione.',
      eligible: issues.length === 0,
      eligibilityNote: issues.length ? issues.join('; ') : 'dati disponibili; candidato analitico, non ordine',
    };
  });
  const seen = new Set();
  for (const decision of response.decisions) {
    const ticker = String(decision?.ticker || '').toUpperCase();
    const asset = universeByTicker.get(ticker);
    if (!asset || seen.has(ticker) || !['BUY', 'SELL', 'HOLD'].includes(decision.action) || typeof decision.conviction !== 'number' || decision.conviction < 0 || decision.conviction > 1 || typeof decision.reasoning !== 'string' || !decision.reasoning.trim()) {
      throw new Error(`Decisione Gemini non valida per ${ticker || 'ticker vuoto'}.`);
    }
    seen.add(ticker);
    if (decision.action !== 'HOLD' && (!asset.tradable || !available.has(ticker) || decision.asset_class !== asset.assetClass)) {
      throw new Error(`Ordine Gemini non consentito o senza dati affidabili per ${ticker}.`);
    }
  }
  for (const position of context.openPositions) {
    if (!seen.has(position.ticker.toUpperCase())) throw new Error(`Gemini non ha valutato la posizione aperta ${position.ticker}; ciclo annullato senza ordini.`);
  }
  const orderCount = response.decisions.filter(decision => decision.action === 'BUY' || decision.action === 'SELL').length;
  if (orderCount > 10) throw new Error('Gemini ha proposto più di 10 ordini; ciclo annullato.');
  return response;
}

async function main() {
  const headers = { 'X-Agent-Secret': agentSecret, 'X-Agent-Username': agentUsername };
  console.log(`Lume AI: caricamento del contesto per ${agentUsername}.`);
  const context = await requestJson(`${workerUrl}/api/agent/context`, { headers });
  if (!Array.isArray(context.universe) || !Array.isArray(context.openPositions)) throw new Error('Il Worker ha restituito un contesto incompleto.');

  const assets = context.universe;
  console.log(`Yahoo Finance: analisi storica di ${assets.length} strumenti, comprese le voci senza dati.`);
  const metrics = await fetchUniverse(assets);
  const successful = metrics.filter(asset => asset.status === 'OK').length;
  const unavailable = metrics.length - successful;
  console.log(`Dati disponibili: ${successful}/${metrics.length}; non disponibili: ${unavailable}.`);
  if (successful < Math.ceil(metrics.length * .8)) throw new Error('Meno dell’80% del paniere ha dati Yahoo. Nessun ordine inviato.');

  const news = [...(context.market?.news || []), ...(await fetchRssNews())];
  const uniqueNews = [...new Map(news.filter(item => item.title || item.headline).map(item => {
    const title = item.title || item.headline;
    return [title.toLowerCase(), { title, summary: item.summary || item.description || '', source: item.source || 'Lume', published_at: item.published_at || item.publishedAt || null }];
  })).values()].slice(0, 35);
  const marketSheet = metrics.map(asset => asset.status === 'OK'
    ? [asset.ticker, asset.priority, asset.asset_class || asset.type, asset.country || '', `P:${asset.price}`, `1d:${asset.change_1d_pct ?? 'NA'}%`, `7d:${asset.change_7d_pct ?? 'NA'}%`, `30d:${asset.change_30d_pct ?? 'NA'}%`, `RSI:${asset.rsi_14 ?? 'NA'}`, `SMA20:${asset.sma_20 ?? 'NA'}`, `SMA50:${asset.sma_50 ?? 'NA'}`, asset.regime].join('|')
    : `${asset.ticker}|${asset.priority}|${asset.type || ''}|NO_DATA`).join('\n');

  const systemPrompt = `Sei un analista per un portafoglio di simulazione, non un consulente finanziario. Devi esaminare TUTTE le righe dell'universo, comprese quelle NO_DATA, senza inventare dati. Le posizioni già aperte sono la priorità: esamina ciascuna prima di proporre operazioni, usando prezzo medio, prezzo attuale, P/L percentuale, indicatori e notizie. Non vendere automaticamente una posizione solo perché è in perdita: valuta se la tesi è cambiata e il rischio di ulteriore ribasso; se consigli una vendita in perdita imposta risk_override=true e spiega il motivo specifico in risk_override_reason (almeno 40 caratteri). Non aumentare una posizione in perdita senza lo stesso override motivato. Non proporre operazioni su asset NO_DATA, non negoziabili o non presenti nell'universo. Al massimo 10 BUY/SELL; non superare l'esposizione massima per ticker indicata nel contesto. Restituisci SOLO JSON con questa struttura: {"market_regime":"RISK_ON|RISK_OFF|NEUTRAL","purchase_candidates":[{"ticker":"...","stance":"BUY_CANDIDATE|WATCH","conviction":0.0,"reasoning":"..."}],"decisions":[{"ticker":"...","asset_class":"STOCK|GOV_BOND|CORP_BOND","action":"BUY|SELL|HOLD","conviction":0.0,"reasoning":"...","risk_override":false,"risk_override_reason":"..."}]}. Esamina tutte le opportunità acquistabili e inserisci in purchase_candidates i 5 candidati più interessanti (o tutti se sono meno di 5), ordinati dal più promettente, usando solo asset tradable con dati OK. stance BUY_CANDIDATE significa che il titolo merita valutazione per un possibile acquisto; WATCH significa che è stato esaminato ma non è ancora abbastanza convincente. Spiega per ciascuno i fattori favorevoli e i rischi. Questa lista è solo un'analisi e NON è un ordine: solo decisions contiene eventuali operazioni da eseguire. Includi in decisions una decisione HOLD o operativa per OGNI posizione aperta; puoi aggiungere solo le opportunità operative più convincenti tra gli altri strumenti, anche nessuna se non c'è un segnale abbastanza forte. Per HOLD puoi omettere asset_class.`;
  const userPrompt = `PORTAFOGLIO E POSIZIONI DA ESAMINARE PER PRIME:\n${JSON.stringify({ portfolio: context.portfolio, openPositions: context.openPositions, guidance: context.agentGuidance })}\n\nNEWS MACRO E DI MERCATO:\n${JSON.stringify(uniqueNews)}\n\nANALISI TECNICA COMPLETA DEL CATALOGO (${metrics.length} strumenti; ${successful} con dati, ${unavailable} senza dati):\n${marketSheet}`;

  console.log('Gemini: richiesta di analisi del paniere completo.');
  const generated = await requestJson('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 8192 },
    }),
  });
  const responseText = generated.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('');
  if (!responseText) throw new Error('Gemini non ha restituito una decisione.');
  const agentResponse = validateAgentResponse(JSON.parse(responseText), context, metrics);
  const orders = agentResponse.decisions.filter(decision => decision.action !== 'HOLD');
  console.log(`Proposte: ${orders.length} ordini; posizioni aperte valutate: ${context.openPositions.length}.`);
  for (const order of orders) console.log(`${order.action} ${order.ticker} · convinzione ${order.conviction.toFixed(2)} · ${order.reasoning}`);
  console.log(`Candidati d'acquisto valutati (solo analisi, non ordini): ${agentResponse.purchase_candidates.length}.`);
  for (const candidate of agentResponse.purchase_candidates) console.log(`${candidate.eligible ? 'VALUTABILE' : 'SCARTATO'} · ${candidate.stance} ${candidate.ticker} · convinzione ${candidate.conviction.toFixed(2)} · ${candidate.reasoning} · ${candidate.eligibilityNote}`);

  if (dryRun) {
    console.log('DRY RUN: nessun ordine è stato inviato. Disattiva dry_run nel workflow solo dopo aver controllato le proposte.');
    return;
  }
  const result = await requestJson(`${workerUrl}/api/agent/execute`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ run_id: runId, market_regime: agentResponse.market_regime, decisions: agentResponse.decisions }),
  });
  console.log(JSON.stringify({ run_id: result.run_id, executed: result.executed?.length || 0, rejected: result.rejected?.length || 0, analyzed: result.analyzed }));
  for (const rejection of result.rejected || []) console.log(`RIFIUTATO ${rejection.ticker}: ${rejection.reason}`);
  if (result.rejected?.length) throw new Error('Uno o più ordini sono stati rifiutati dai controlli del Worker.');
}

main().catch(error => { console.error(`Agente AI interrotto: ${error.message}`); process.exitCode = 1; });
