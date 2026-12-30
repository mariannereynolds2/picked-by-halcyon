-- Additive migration for preview READER_DB only. Old review attribution is deliberately unchanged.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS reader_profile_details (
 reader_id TEXT PRIMARY KEY REFERENCES reader_accounts(id) ON DELETE CASCADE,
 bio TEXT NOT NULL DEFAULT '' CHECK(length(bio)<=800),
 interests TEXT NOT NULL DEFAULT '[]',
 avatar TEXT CHECK(avatar IS NULL OR length(avatar)<=180000),
 public_profile INTEGER NOT NULL DEFAULT 0 CHECK(public_profile IN (0,1)),
 updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reader_review_attribution (
 review_id TEXT PRIMARY KEY REFERENCES reader_public_reviews(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS reader_review_likes (
 review_id TEXT NOT NULL REFERENCES reader_public_reviews(id) ON DELETE CASCADE,
 reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY(review_id,reader_id)
);
CREATE INDEX IF NOT EXISTS reader_review_likes_reader ON reader_review_likes(reader_id);
