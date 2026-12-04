CREATE TABLE IF NOT EXISTS agent_runs (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  run_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('RUNNING','COMPLETED','FAILED')),
  result_json TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY(user_id, run_id)
);
