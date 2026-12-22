-- Who may sign in to /admin/. Keyed by email, so Google sign-in can use the same list later.
CREATE TABLE admins (
  email TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at TEXT NOT NULL
);
-- Only a hash of each session's token is kept.
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL REFERENCES admins(email) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
-- Failed sign-ins, for the limit on guessing. Cleared after a day.
CREATE TABLE login_attempts (id INTEGER PRIMARY KEY, email TEXT NOT NULL, ip TEXT NOT NULL, at TEXT NOT NULL);
CREATE INDEX login_attempts_at ON login_attempts(at);

-- One row per Sunday. draft: what the admin is working on; published: what visitors see (NULL: not on the site).
CREATE TABLE sundays (
  date TEXT PRIMARY KEY,
  draft TEXT NOT NULL,
  published TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  published_at TEXT
);
