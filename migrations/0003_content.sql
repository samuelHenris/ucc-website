-- Editable parts of the site, one row each ("home", "calendar"). draft and published hold JSON; published NULL: the site's own words show.
CREATE TABLE content (
  key TEXT PRIMARY KEY,
  draft TEXT NOT NULL,
  published TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  published_at TEXT
);
-- Photos the church has added. The files are in the PHOTOS store, one per size.
CREATE TABLE photos (id TEXT PRIMARY KEY, alt TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, created_at TEXT NOT NULL);
-- Goes up by one each time something is published, so ready-made pages are made afresh.
CREATE TABLE site_state (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL);
INSERT INTO site_state VALUES (1, 1);
CREATE TABLE page_cache (path TEXT PRIMARY KEY, stamp TEXT NOT NULL, html TEXT NOT NULL);
