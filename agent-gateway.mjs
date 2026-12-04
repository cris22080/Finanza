const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

export async function authorizeAgentRequest(request, env, ApiError) {
  const expected = String(env.AGENT_SECRET || '').trim();
  const provided = String(request.headers.get('X-Agent-Secret') || '').trim();
  if (!expected) throw new ApiError(503, 'Accesso GitHub Actions non configurato: imposta il Worker Secret AGENT_SECRET.');

  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff !== 0) throw new ApiError(401, 'Credenziali del servizio non valide.');

  const username = String(request.headers.get('X-Agent-Username') || '').trim().slice(0, 32);
  if (!username) throw new ApiError(400, 'Header X-Agent-Username obbligatorio.');
  const user = await env.DB.prepare('SELECT id,username,watchlist_json,state_json FROM users WHERE username=? COLLATE NOCASE').bind(username).first();
  if (!user) throw new ApiError(404, 'Account Lume non trovato.');
  return {
    id: user.id,
    username: user.username,
    watchlist: JSON.parse(user.watchlist_json || '[]'),
    state: JSON.parse(user.state_json || '{"simulations":[]}'),
  };
}

export function inferAgentAssetClass(asset) {
  if (!asset) return null;
  const ticker = String(asset.symbol || '').toUpperCase();
  const description = `${asset.name || ''} ${asset.type || ''}`.toLowerCase();
  if (['IEF', 'TLT', 'SHY', 'GOVT', 'VGIT', 'VGSH', 'SCHO', 'SCHR', 'SCHQ', 'BIL', 'SHV', 'TIP'].includes(ticker)
    || /treasury|government bond|government securities|titoli di stato|govt bond/.test(description)) return 'GOV_BOND';
  if (['LQD', 'HYG', 'JNK', 'VCIT', 'VCSH', 'USHY', 'IGIB', 'IGSB', 'ANGL', 'FLOT'].includes(ticker)
    || /corporate bond|high yield bond|credit bond|obbligazion/.test(description)) return 'CORP_BOND';
  if (/equity|stock|common stock|etf|fund/.test(String(asset.type || '').toLowerCase())) return 'STOCK';
  return null;
}

export async function buildAgentContext(env, user, deps) {
  const market = await deps.collect(env, true);
  const portfolio = await deps.getPortfolio(env.DB, user.id, market);
  const heldByTicker = new Map(portfolio.positions.map(position => [position.ticker.toUpperCase(), position]));

  const extraQuotes = await Promise.all(portfolio.positions.map(async position => {
    if (market.assets.some(asset => asset.ticker.toUpperCase() === position.ticker.toUpperCase())) return null;
    const instrument = deps.marketUniverse.find(asset => asset.symbol.toUpperCase() === position.ticker.toUpperCase());
    if (!instrument) return null;
    try {
      const quote = await deps.marketQuote(instrument.symbol, instrument.exchange, instrument.currency, 'EUR', env);
      return { ticker: position.ticker, currentPrice: quote.price, source: quote.source, asOf: quote.timestamp };
    } catch { return null; }
  }));
  const prices = new Map(extraQuotes.filter(Boolean).map(quote => [quote.ticker.toUpperCase(), quote]));
  for (const position of portfolio.positions) {
    const quote = prices.get(position.ticker.toUpperCase());
    if (quote) {
      position.currentPrice = quote.currentPrice;
      position.unrealizedPnl = (quote.currentPrice - position.averageBuyPrice) * position.quantity;
      position.unrealizedPnlPct = position.averageBuyPrice > 0 ? (quote.currentPrice / position.averageBuyPrice - 1) * 100 : 0;
      position.currentPriceSource = quote.source;
    }
    position.unrealizedPnlPct = position.averageBuyPrice > 0 ? (position.currentPrice / position.averageBuyPrice - 1) * 100 : 0;
  }
  portfolio.marketValue = portfolio.positions.reduce((sum, position) => sum + position.quantity * position.currentPrice, 0);
  portfolio.unrealizedPnl = portfolio.positions.reduce((sum, position) => sum + position.unrealizedPnl, 0);
  portfolio.totalEquity = portfolio.cashBalance + portfolio.marketValue;
  portfolio.lastUpdated = new Date().toISOString();
  if (portfolio.positions.length) {
    const updates = portfolio.positions.map(position => env.DB.prepare('UPDATE positions SET current_price=?,unrealized_pnl=? WHERE user_id=? AND ticker=?')
      .bind(position.currentPrice, position.unrealizedPnl, user.id, position.ticker));
    for (let i = 0; i < updates.length; i += 100) await env.DB.batch(updates.slice(i, i + 100));
    await env.DB.prepare('UPDATE portfolio_state SET total_equity=?,last_updated=? WHERE user_id=?')
      .bind(portfolio.totalEquity, portfolio.lastUpdated, user.id).run();
  }
  portfolio.positions.sort((a, b) => a.unrealizedPnlPct - b.unrealizedPnlPct);

  const universe = deps.marketUniverse.map(asset => {
    const position = heldByTicker.get(asset.symbol.toUpperCase());
    const positionPnlPct = position ? (position.averageBuyPrice > 0 ? (position.currentPrice / position.averageBuyPrice - 1) * 100 : 0) : null;
    return {
      ...asset,
      assetClass: inferAgentAssetClass(asset),
      tradable: Boolean(inferAgentAssetClass(asset)),
      priority: position ? (positionPnlPct < 0 ? 'OPEN_POSITION_LOSS' : 'OPEN_POSITION') : 'STANDARD',
      positionPnlPct,
    };
  }).sort((a, b) => Number(b.priority.startsWith('OPEN_POSITION')) - Number(a.priority.startsWith('OPEN_POSITION')) || (a.positionPnlPct ?? 0) - (b.positionPnlPct ?? 0) || a.name.localeCompare(b.name));

  return {
    schemaVersion: 1,
    asOf: new Date().toISOString(),
    user: { id: user.id, username: user.username },
    portfolio,
    openPositions: portfolio.positions,
    market,
    universe,
    agentGuidance: {
      reviewEveryOpenPosition: true,
      sortOpenPositionsBy: 'lowest_unrealized_pnl_pct_first',
      lossSaleRequires: 'risk_override=true and risk_override_reason with at least 40 characters',
      averagingDownRequires: 'risk_override=true and risk_override_reason with at least 40 characters',
      maxNewPositionPctEquity: 5,
      maxPositionPctEquity: 5,
      maxActionableOrdersPerRun: 10,
    },
  };
}

export async function runExternalAgent(request, env, user, deps, ApiError) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'JSON della richiesta non valido.');
  const runId = String(body.run_id || '').trim();
  const regime = String(body.market_regime || '').trim().toUpperCase();
  const decisions = body.decisions;
  if (!/^[A-Za-z0-9._:-]{1,100}$/.test(runId)) throw new ApiError(400, 'run_id obbligatorio, massimo 100 caratteri.');
  if (!['RISK_ON', 'RISK_OFF', 'NEUTRAL'].includes(regime)) throw new ApiError(400, 'market_regime non valido.');
  if (!Array.isArray(decisions) || decisions.length > deps.marketUniverse.length) throw new ApiError(400, 'decisions deve essere un array valido.');
  const seenTickers = new Set();
  for (const decision of decisions) {
    const ticker = String(decision?.ticker || '').trim().toUpperCase();
    const action = String(decision?.action || '').trim().toUpperCase();
    const instrument = deps.marketUniverse.find(asset => asset.symbol.toUpperCase() === ticker);
    const conviction = decision?.conviction;
    const reasoning = String(decision?.reasoning || '').trim();
    if (!instrument || seenTickers.has(ticker) || !['BUY', 'SELL', 'HOLD'].includes(action) || typeof conviction !== 'number' || !Number.isFinite(conviction) || conviction < 0 || conviction > 1 || !reasoning) {
      throw new ApiError(400, 'Ogni decisione deve avere un ticker unico nel catalogo, action valida, conviction tra 0 e 1 e reasoning.');
    }
    seenTickers.add(ticker);
    if (action !== 'HOLD' && (!inferAgentAssetClass(instrument) || String(decision.asset_class || '').toUpperCase() !== inferAgentAssetClass(instrument))) {
      throw new ApiError(400, `Ticker o asset_class non negoziabile per ${ticker}.`);
    }
  }

  const inserted = await env.DB.prepare("INSERT OR IGNORE INTO agent_runs(user_id,run_id,status,result_json,created_at) VALUES(?,?,'RUNNING',NULL,?)")
    .bind(user.id, runId, new Date().toISOString()).run();
  if (Number(inserted.meta?.changes) !== 1) {
    const previous = await env.DB.prepare('SELECT status,result_json FROM agent_runs WHERE user_id=? AND run_id=?').bind(user.id, runId).first();
    if (previous?.status === 'COMPLETED' && previous.result_json) return json(JSON.parse(previous.result_json));
    throw new ApiError(409, 'Questo run_id è già in esecuzione o non è stato completato.');
  }

  try {
    const context = await buildAgentContext(env, user, deps);
    const positions = new Map(context.portfolio.positions.map(position => [position.ticker.toUpperCase(), position]));
    const actionable = decisions.filter(decision => String(decision?.action || '').toUpperCase() !== 'HOLD');
    if (actionable.length > 10) throw new ApiError(400, 'Massimo 10 ordini BUY/SELL per ogni ciclo.');
    const feeRaw = Number(env.SIMULATION_FEE_RATE);
    const feeRate = Number.isFinite(feeRaw) ? Math.max(0, Math.min(.02, feeRaw)) : .001;
    const executed = [];
    const rejected = [];

    for (const decision of actionable) {
      const ticker = String(decision?.ticker || '').trim().toUpperCase();
      const action = String(decision?.action || '').trim().toUpperCase();
      const instrument = deps.marketUniverse.find(asset => asset.symbol.toUpperCase() === ticker);
      const position = positions.get(ticker);
      const assetClass = inferAgentAssetClass(instrument);
      const conviction = Number(decision?.conviction);
      const reasoning = String(decision?.reasoning || decision?.reason || '').trim().slice(0, 500);
      const override = decision?.risk_override === true;
      const overrideReason = String(decision?.risk_override_reason || '').trim();
      if (!instrument || !assetClass || !['BUY', 'SELL'].includes(action) || !Number.isFinite(conviction) || conviction < 0 || conviction > 1 || !reasoning) {
        rejected.push({ ticker, reason: 'Decisione incompleta, ticker non negoziabile o schema non valido.' });
        continue;
      }
      if (decision.asset_class && String(decision.asset_class).toUpperCase() !== assetClass) {
        rejected.push({ ticker, reason: 'asset_class non corrisponde al catalogo.' });
        continue;
      }
      if (action === 'SELL' && !position) { rejected.push({ ticker, reason: 'Non esiste una posizione aperta da vendere.' }); continue; }
      if (action === 'SELL' && position.currentPrice < position.averageBuyPrice && (!override || overrideReason.length < 40)) {
        rejected.push({ ticker, reason: 'Vendita in perdita richiede risk_override=true e una motivazione specifica.' }); continue;
      }
      if (action === 'BUY' && position && position.currentPrice < position.averageBuyPrice && (!override || overrideReason.length < 40)) {
        rejected.push({ ticker, reason: 'Acquisto aggiuntivo su una posizione in perdita richiede risk_override=true e una motivazione specifica.' }); continue;
      }

      let quote;
      try { quote = await deps.marketQuote(instrument.symbol, instrument.exchange, instrument.currency, 'EUR', env); }
      catch (error) { rejected.push({ ticker, reason: error instanceof ApiError ? error.message : 'Quotazione corrente non disponibile.' }); continue; }
      if (action === 'SELL' && position && quote.price < position.averageBuyPrice && (!override || overrideReason.length < 40)) {
        rejected.push({ ticker, reason: 'Il prezzo aggiornato è sotto il prezzo medio: la vendita richiede risk_override e una motivazione di almeno 40 caratteri.' }); continue;
      }
      if (action === 'BUY' && position && quote.price < position.averageBuyPrice && (!override || overrideReason.length < 40)) {
        rejected.push({ ticker, reason: 'Il prezzo aggiornato è sotto il prezzo medio: l’acquisto aggiuntivo richiede risk_override e una motivazione di almeno 40 caratteri.' }); continue;
      }
      const portfolio = await deps.getPortfolio(env.DB, user.id);
      const requested = Number(decision.quantity);
      const quantity = action === 'SELL'
        ? (Number.isFinite(requested) && requested > 0 ? requested : position.quantity)
        : (Number.isFinite(requested) && requested > 0 ? requested : Math.floor(Math.max(0, portfolio.totalEquity * .05 - (position?.quantity || 0) * quote.price) / quote.price * 10000) / 10000);
      if (!(quantity > 0)) { rejected.push({ ticker, reason: 'Quantità non valida.' }); continue; }
      if (action === 'SELL' && quantity > position.quantity + 1e-8) { rejected.push({ ticker, reason: 'La quantità supera la posizione disponibile.' }); continue; }
      if (action === 'BUY' && quantity * quote.price * (1 + feeRate) > portfolio.cashBalance + 1e-8) {
        rejected.push({ ticker, reason: 'Fondi disponibili insufficienti per la quantità richiesta.' }); continue;
      }
      if (action === 'BUY' && ((position?.quantity || 0) + quantity) * quote.price > portfolio.totalEquity * .05 + 1e-6) {
        rejected.push({ ticker, reason: 'L’esposizione totale sul singolo ticker non può superare il 5% del patrimonio.' }); continue;
      }
      try {
        const executionReason = override ? `${reasoning} | Risk override: ${overrideReason}`.slice(0, 500) : reasoning;
        const result = await deps.executePortfolioTrade(env.DB, user.id, { ticker, assetClass, action, quantity, price: quote.price, conviction, reasoning: executionReason, feeRate });
        executed.push({ ...result.trade, priceSource: quote.source });
      } catch (error) {
        rejected.push({ ticker, reason: error instanceof ApiError ? error.message : 'Ordine non eseguito.' });
      }
    }

    const latest = await deps.getPortfolio(env.DB, user.id);
    const result = { run_id: runId, market_regime: regime, analyzed: decisions.length, executed, rejected, portfolio: latest, asOf: new Date().toISOString() };
    await deps.saveSnapshot(env.DB, user.id, { source: 'github-action-agent', agent: { market_regime: regime, decisions }, executed, rejected, portfolio: latest });
    await env.DB.prepare("UPDATE agent_runs SET status='COMPLETED',result_json=? WHERE user_id=? AND run_id=?").bind(JSON.stringify(result), user.id, runId).run();
    return json(result);
  } catch (error) {
    await env.DB.prepare("UPDATE agent_runs SET status='FAILED' WHERE user_id=? AND run_id=?").bind(user.id, runId).run();
    throw error;
  }
}
