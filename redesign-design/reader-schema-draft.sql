-- PROPOSED READER SCHEMA: review before applying to a separate staging D1 database.
-- Existing pbh_books and pbh_authors identifiers remain stable.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS reader_accounts (
  id TEXT PRIMARY KEY, email_normalized TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL, verified_at TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS reader_sessions (
  token_hash TEXT PRIMARY KEY, reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS reader_lists (
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES pbh_books(id) ON DELETE CASCADE,
  shelf TEXT NOT NULL CHECK (shelf IN ('want','reading','read')),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(reader_id,book_id)
);
CREATE TABLE IF NOT EXISTS reader_follows (
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES pbh_authors(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(reader_id,author_id)
);
CREATE TABLE IF NOT EXISTS reader_ratings (
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES pbh_books(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(reader_id,book_id)
);
CREATE TABLE IF NOT EXISTS reader_reviews (
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES pbh_books(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 4000),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','published','rejected')),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(reader_id,book_id)
);
CREATE TABLE IF NOT EXISTS author_claim_requests (
  id TEXT PRIMARY KEY, author_id TEXT NOT NULL REFERENCES pbh_authors(id) ON DELETE CASCADE,
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, decided_at TEXT
);
CREATE TABLE IF NOT EXISTS author_profile_owners (
  author_id TEXT PRIMARY KEY REFERENCES pbh_authors(id) ON DELETE RESTRICT,
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE RESTRICT,
  verified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS reader_follow_author ON reader_follows(author_id);
CREATE INDEX IF NOT EXISTS reader_rating_book ON reader_ratings(book_id);
CREATE INDEX IF NOT EXISTS reader_review_book_status ON reader_reviews(book_id,status);
