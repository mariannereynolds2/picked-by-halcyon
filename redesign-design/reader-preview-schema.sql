-- Isolated redesign preview database only (READER_DB); no production catalog data.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS reader_accounts (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reader_login_links (
  token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reader_links_expiry ON reader_login_links(expires_at);
CREATE TABLE IF NOT EXISTS reader_login_attempts (
  id TEXT PRIMARY KEY, email_hash TEXT NOT NULL, ip_hash TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reader_attempt_email ON reader_login_attempts(email_hash,created_at);
CREATE INDEX IF NOT EXISTS reader_attempt_ip ON reader_login_attempts(ip_hash,created_at);
CREATE TABLE IF NOT EXISTS reader_sessions (
  token_hash TEXT PRIMARY KEY, reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reader_sessions_expiry ON reader_sessions(expires_at);
CREATE TABLE IF NOT EXISTS reader_catalog_books (id TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS reader_catalog_authors (id TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS reader_book_state (
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES reader_catalog_books(id),
  shelf TEXT CHECK(shelf IS NULL OR shelf IN ('want','reading','read')),
  rating INTEGER CHECK(rating IS NULL OR rating BETWEEN 1 AND 5),
  review TEXT CHECK(review IS NULL OR length(review)<=4000),
  PRIMARY KEY(reader_id,book_id)
);
CREATE TABLE IF NOT EXISTS reader_follows (
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES reader_catalog_authors(id),
  PRIMARY KEY(reader_id,author_id)
);
