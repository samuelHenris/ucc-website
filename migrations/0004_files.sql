-- PDFs the church has added to an event or a notice. The files are in the PHOTOS store.
-- last_used: the last day something on the site needed it; a week later the nightly clean-up deletes it.
CREATE TABLE files (id TEXT PRIMARY KEY, name TEXT NOT NULL, size INTEGER NOT NULL, created_at TEXT NOT NULL, last_used TEXT NOT NULL);
