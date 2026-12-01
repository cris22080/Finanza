PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  watchlist_json TEXT NOT NULL DEFAULT '[]',
  state_json TEXT NOT NULL DEFAULT '{"simulations":[]}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS portfolio_state (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  cash_balance REAL NOT NULL DEFAULT 100000,
  total_equity REAL NOT NULL DEFAULT 100000,
  last_updated TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS positions (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ticker TEXT NOT NULL,
  asset_class TEXT NOT NULL CHECK(asset_class IN ('STOCK','GOV_BOND','CORP_BOND')),
  quantity REAL NOT NULL CHECK(quantity > 0),
  average_buy_price REAL NOT NULL,
  current_price REAL NOT NULL,
  unrealized_pnl REAL NOT NULL,
  PRIMARY KEY(user_id, ticker)
);

CREATE TABLE IF NOT EXISTS trade_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  timestamp TEXT NOT NULL,
  ticker TEXT NOT NULL,
  asset_class TEXT NOT NULL,
  action TEXT NOT NULL CHECK(action IN ('BUY','SELL')),
  quantity REAL NOT NULL,
  execution_price REAL NOT NULL,
  fee_paid REAL NOT NULL,
  conviction_score REAL,
  ai_reasoning TEXT
);
CREATE INDEX IF NOT EXISTS trade_logs_user_time ON trade_logs(user_id, timestamp DESC);

CREATE TABLE IF NOT EXISTS market_snapshots (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  timestamp TEXT NOT NULL,
  payload_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS snapshots_user_time ON market_snapshots(user_id, timestamp DESC);
