-- One shared password, no email. A code from an authenticator app is planned as the second step.
DROP TABLE admin_sessions;
DROP TABLE admins;
DROP TABLE login_attempts;
CREATE TABLE admin (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE admin_sessions (token_hash TEXT PRIMARY KEY, expires_at TEXT NOT NULL);
CREATE TABLE login_attempts (id INTEGER PRIMARY KEY, ip TEXT NOT NULL, at TEXT NOT NULL);
CREATE INDEX login_attempts_at ON login_attempts(at);
