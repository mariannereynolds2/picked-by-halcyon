-- Public community activity for the isolated READER_DB preview.
-- Existing private ratings/reviews deliberately are not copied into these tables.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS reader_public_ratings (
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES reader_catalog_books(id),
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(reader_id,book_id)
);
CREATE INDEX IF NOT EXISTS reader_public_rating_book ON reader_public_ratings(book_id);
CREATE TABLE IF NOT EXISTS reader_public_reviews (
  id TEXT NOT NULL UNIQUE,
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES reader_catalog_books(id),
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 4000),
  published_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0,1)),
  PRIMARY KEY(reader_id,book_id)
);
CREATE INDEX IF NOT EXISTS reader_public_review_book ON reader_public_reviews(book_id,hidden,updated_at DESC,id DESC);
