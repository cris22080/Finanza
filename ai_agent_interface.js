'use strict';

const { WATCHLIST } = require('./market_data_service');

const allowedRegimes = new Set(['RISK_ON', 'RISK_OFF', 'NEUTRAL']);
const allowedClasses = new Set(['STOCK', 'GOV_BOND', 'CORP_BOND']);
const allowedActions = new Set(['BUY', 'SELL', 'HOLD']);

/**
 * @typedef {object} AgentDecision
 * @property {string} ticker
 * @property {'STOCK'|'GOV_BOND'|'CORP_BOND'} asset_class
 * @property {'BUY'|'SELL'|'HOLD'} action
 * @property {number} conviction
 * @property {string} reasoning
 *
 * @typedef {object} AgentResponse
 * @property {'RISK_ON'|'RISK_OFF'|'NEUTRAL'} market_regime
 * @property {AgentDecision[]} decisions
 *
 * @typedef {object} AgentContext
 * @property {{positions: Array<{ticker:string, quantity:number}>}} portfolio
 * @property {{assets: Array<{ticker:string, assetClass:string, currentPrice:number, rsi14:number, change7dPct:number, sma20:number|null}>}} market
 */

/** @param {unknown} value @returns {AgentResponse} */
function validateDecisionResponse(value) {
  if (!value || !allowedRegimes.has(value.market_regime) || !Array.isArray(value.decisions)) throw new Error('Risposta agente non valida.');
  for (const item of value.decisions) {
    if (!WATCHLIST.some(asset => asset.ticker === item.ticker) || !allowedClasses.has(item.asset_class) || !allowedActions.has(item.action)
      || typeof item.conviction !== 'number' || item.conviction < 0 || item.conviction > 1 || typeof item.reasoning !== 'string' || item.reasoning.length > 500) {
      throw new Error(`Decisione agente non valida per ${item?.ticker || 'ticker sconosciuto'}.`);
    }
  }
  return value;
}

/** @param {AgentContext} contextPayload @returns {AgentResponse} */
function get_mock_agent_decisions(contextPayload) {
  const assets = contextPayload?.market?.assets;
  if (!Array.isArray(assets)) throw new Error('Payload di mercato mancante.');
  const held = new Map((contextPayload.portfolio?.positions || []).map(position => [position.ticker, position]));
  const positive = assets.filter(asset => asset.sma20 && asset.currentPrice >= asset.sma20).length;
  const regime = positive / Math.max(1, assets.length) >= 0.6 ? 'RISK_ON' : positive / Math.max(1, assets.length) <= 0.35 ? 'RISK_OFF' : 'NEUTRAL';
  const decisions = assets.map(asset => {
    const position = held.get(asset.ticker);
    let action = 'HOLD';
    let conviction = 0.55;
    let reason = `Segnale neutrale: RSI(14) ${asset.rsi14.toFixed(1)}, variazione 7 giorni ${asset.change7dPct.toFixed(2)}%.`;
    if (asset.rsi14 < 32 && asset.change7dPct > -10) {
      action = 'BUY'; conviction = 0.72;
      reason = `RSI(14) a ${asset.rsi14.toFixed(1)} e andamento a 7 giorni ${asset.change7dPct.toFixed(2)}%: possibile rimbalzo, segnale simulato.`;
    } else if (position && asset.rsi14 > 72) {
      action = 'SELL'; conviction = 0.75;
      reason = `RSI(14) a ${asset.rsi14.toFixed(1)}: condizione di ipercomprato sulla posizione esistente, segnale simulato.`;
    }
    return { ticker: asset.ticker, asset_class: asset.assetClass, action, conviction, reasoning: reason };
  });
  return validateDecisionResponse({ market_regime: regime, decisions });
}

module.exports = { get_mock_agent_decisions, validateDecisionResponse };
