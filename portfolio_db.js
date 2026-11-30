'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const directory = path.join(__dirname, 'data');
fs.mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(path.join(directory, 'portfolio.sqlite'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS portfolio_state (
    user_id TEXT PRIMARY KEY, cash_balance REAL NOT NULL, total_equity REAL NOT NULL,
    last_updated TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS positions (
    user_id TEXT NOT NULL, ticker TEXT NOT NULL,
    asset_class TEXT NOT NULL CHECK(asset_class IN ('STOCK','GOV_BOND','CORP_BOND')),
    quantity REAL NOT NULL CHECK(quantity > 0), average_buy_price REAL NOT NULL,
    current_price REAL NOT NULL, unrealized_pnl REAL NOT NULL,
    PRIMARY KEY(user_id, ticker)
  );
  CREATE TABLE IF NOT EXISTS trade_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, timestamp TEXT NOT NULL,
    ticker TEXT NOT NULL, asset_class TEXT NOT NULL, action TEXT NOT NULL CHECK(action IN ('BUY','SELL')),
    quantity REAL NOT NULL, execution_price REAL NOT NULL, fee_paid REAL NOT NULL,
    conviction_score REAL, ai_reasoning TEXT
  );
  CREATE TABLE IF NOT EXISTS market_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, timestamp TEXT NOT NULL,
    payload_json TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS trade_logs_user_time ON trade_logs(user_id, timestamp DESC);
  CREATE INDEX IF NOT EXISTS snapshots_user_time ON market_snapshots(user_id, timestamp DESC);
`);

function ensurePortfolio(userId) {
  const now = new Date().toISOString();
  db.prepare('INSERT OR IGNORE INTO portfolio_state(user_id,cash_balance,total_equity,last_updated) VALUES(?,?,?,?)').run(userId, 100000, 100000, now);
}

function getPortfolio(userId, market = null) {
  ensurePortfolio(userId);
  const positions = db.prepare('SELECT ticker,asset_class,quantity,average_buy_price,current_price,unrealized_pnl FROM positions WHERE user_id=? ORDER BY ticker').all(userId);
  if (market) {
    const priceMap = new Map(market.assets.map(asset => [asset.ticker, asset.currentPrice]));
    const update = db.prepare('UPDATE positions SET current_price=?, unrealized_pnl=? WHERE user_id=? AND ticker=?');
    for (const position of positions) {
      const currentPrice = priceMap.get(position.ticker) || position.current_price;
      position.current_price = currentPrice;
      position.unrealized_pnl = (currentPrice - position.average_buy_price) * position.quantity;
      update.run(currentPrice, position.unrealized_pnl, userId, position.ticker);
    }
  }
  const state = db.prepare('SELECT cash_balance,total_equity,last_updated FROM portfolio_state WHERE user_id=?').get(userId);
  const marketValue = positions.reduce((sum, position) => sum + position.quantity * position.current_price, 0);
  const totalEquity = state.cash_balance + marketValue;
  db.prepare('UPDATE portfolio_state SET total_equity=?,last_updated=? WHERE user_id=?').run(totalEquity, new Date().toISOString(), userId);
  return { cashBalance: state.cash_balance, totalEquity, marketValue, unrealizedPnl: positions.reduce((sum, position) => sum + position.unrealized_pnl, 0), lastUpdated: new Date().toISOString(), positions };
}

function executeTrade(userId, { ticker, assetClass, action, quantity, price, conviction = null, reasoning = null, feeRate = 0.001 }) {
  if (!['BUY', 'SELL'].includes(action)) throw Object.assign(new Error('action deve essere BUY o SELL.'), { status: 400 });
  if (!['STOCK', 'GOV_BOND', 'CORP_BOND'].includes(assetClass)) throw Object.assign(new Error('asset_class non valido.'), { status: 400 });
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 1e9 || !Number.isFinite(price) || price <= 0) throw Object.assign(new Error('Quantità o prezzo non validi.'), { status: 400 });
  if (conviction !== null && (!Number.isFinite(conviction) || conviction < 0 || conviction > 1)) throw Object.assign(new Error('La convinzione deve essere compresa tra 0 e 1.'), { status: 400 });
  ensurePortfolio(userId);
  const fee = quantity * price * feeRate;
  const total = quantity * price;
  const now = new Date().toISOString();
  db.exec('BEGIN IMMEDIATE');
  try {
    const state = db.prepare('SELECT cash_balance FROM portfolio_state WHERE user_id=?').get(userId);
    const existing = db.prepare('SELECT * FROM positions WHERE user_id=? AND ticker=?').get(userId, ticker);
    if (action === 'BUY') {
      if (total + fee > state.cash_balance + 1e-8) throw Object.assign(new Error('Saldo virtuale insufficiente.'), { status: 409 });
      const nextQuantity = (existing?.quantity || 0) + quantity;
      const average = ((existing?.average_buy_price || 0) * (existing?.quantity || 0) + price * quantity) / nextQuantity;
      db.prepare(`INSERT INTO positions(user_id,ticker,asset_class,quantity,average_buy_price,current_price,unrealized_pnl)
        VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,ticker) DO UPDATE SET asset_class=excluded.asset_class,quantity=excluded.quantity,average_buy_price=excluded.average_buy_price,current_price=excluded.current_price,unrealized_pnl=excluded.unrealized_pnl`)
        .run(userId, ticker, assetClass, nextQuantity, average, price, (price - average) * nextQuantity);
      db.prepare('UPDATE portfolio_state SET cash_balance=cash_balance-?,last_updated=? WHERE user_id=?').run(total + fee, now, userId);
    } else {
      if (!existing || quantity > existing.quantity + 1e-8) throw Object.assign(new Error('Quantità da vendere superiore alla posizione disponibile.'), { status: 409 });
      const remaining = existing.quantity - quantity;
      if (remaining <= 1e-8) db.prepare('DELETE FROM positions WHERE user_id=? AND ticker=?').run(userId, ticker);
      else db.prepare('UPDATE positions SET quantity=?,current_price=?,unrealized_pnl=? WHERE user_id=? AND ticker=?').run(remaining, price, (price - existing.average_buy_price) * remaining, userId, ticker);
      db.prepare('UPDATE portfolio_state SET cash_balance=cash_balance+?,last_updated=? WHERE user_id=?').run(total - fee, now, userId);
    }
    db.prepare(`INSERT INTO trade_logs(user_id,timestamp,ticker,asset_class,action,quantity,execution_price,fee_paid,conviction_score,ai_reasoning)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).run(userId, now, ticker, assetClass, action, quantity, price, fee, conviction, reasoning);
    const portfolio = getPortfolio(userId);
    db.exec('COMMIT');
    return { trade: { ticker, assetClass, action, quantity, executionPrice: price, feePaid: fee, convictionScore: conviction, aiReasoning: reasoning, timestamp: now }, portfolio };
  } catch (error) { db.exec('ROLLBACK'); throw error; }
}

function saveSnapshot(userId, payload) {
  db.prepare('INSERT INTO market_snapshots(user_id,timestamp,payload_json) VALUES(?,?,?)').run(userId, new Date().toISOString(), JSON.stringify(payload));
}
function listTrades(userId, limit = 100) { return db.prepare('SELECT id,timestamp,ticker,asset_class AS assetClass,action,quantity,execution_price AS executionPrice,fee_paid AS feePaid,conviction_score AS convictionScore,ai_reasoning AS aiReasoning FROM trade_logs WHERE user_id=? ORDER BY id DESC LIMIT ?').all(userId, limit); }
function listSnapshots(userId, limit = 20) { return db.prepare('SELECT id,timestamp,payload_json AS payload FROM market_snapshots WHERE user_id=? ORDER BY id DESC LIMIT ?').all(userId, limit).map(row => ({ ...row, payload: JSON.parse(row.payload) })); }

module.exports = { getPortfolio, executeTrade, saveSnapshot, listTrades, listSnapshots };
