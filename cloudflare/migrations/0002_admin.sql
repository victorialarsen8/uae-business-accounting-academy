-- Login history and anonymous guest counts for the admin dashboard.
-- ADMIN_EMAILS is a Worker secret. It is not stored in this file.

CREATE TABLE IF NOT EXISTS login_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_login_events_user_at ON login_events (user_id, at);

CREATE TABLE IF NOT EXISTS guest_events (
  id TEXT PRIMARY KEY,
  guest_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_guest_events_at ON guest_events (at);
