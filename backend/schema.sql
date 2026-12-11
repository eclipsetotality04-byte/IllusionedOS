CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  stage3_first_read_at INTEGER,
  residual_read_count INTEGER NOT NULL DEFAULT 0,
  revision_released INTEGER NOT NULL DEFAULT 0,
  resync_accepted INTEGER NOT NULL DEFAULT 0,
  report_opened INTEGER NOT NULL DEFAULT 0,
  report_verified INTEGER NOT NULL DEFAULT 0,
  report_token_hash TEXT,
  next_fragment INTEGER NOT NULL DEFAULT 1,
  fragment_admin_override INTEGER NOT NULL DEFAULT 0,
  admin_stage3_override INTEGER NOT NULL DEFAULT 0,
  attempt_window_started_at INTEGER NOT NULL DEFAULT 0,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  completed_at INTEGER
);

CREATE TABLE IF NOT EXISTS fragment_answers (
  fragment_index INTEGER PRIMARY KEY CHECK (fragment_index BETWEEN 1 AND 3),
  answer_digest TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_events (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (session_id) REFERENCES sessions(id)
);

CREATE INDEX IF NOT EXISTS audit_events_session_created
  ON audit_events(session_id, created_at);