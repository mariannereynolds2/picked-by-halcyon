-- Apply only to the isolated preview READER_DB. Existing passwordless accounts are preserved.
CREATE TABLE IF NOT EXISTS reader_profiles (
  reader_id TEXT PRIMARY KEY REFERENCES reader_accounts(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL, last_name TEXT NOT NULL, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_salt TEXT NOT NULL, password_verifier TEXT NOT NULL, genres TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'confirmed' CHECK(stage IN ('confirmed','books','goal','complete')),
  goal INTEGER CHECK(goal BETWEEN 1 AND 1000), goal_year INTEGER,
  verified_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reader_registration (
  challenge_hash TEXT PRIMARY KEY, email TEXT NOT NULL, first_name TEXT NOT NULL, last_name TEXT NOT NULL,
  username TEXT NOT NULL, password_salt TEXT NOT NULL, password_verifier TEXT NOT NULL, genres TEXT NOT NULL,
  code_hash TEXT NOT NULL, expires_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS reader_registration_email ON reader_registration(email);
CREATE INDEX IF NOT EXISTS reader_registration_expiry ON reader_registration(expires_at);
CREATE TABLE IF NOT EXISTS reader_notifications (
  id TEXT PRIMARY KEY, reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  message TEXT NOT NULL, created_at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS reader_notifications_account ON reader_notifications(reader_id,created_at);
CREATE TABLE IF NOT EXISTS reader_goal_reads (
  reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES reader_catalog_books(id), year INTEGER NOT NULL,
  PRIMARY KEY(reader_id,book_id,year)
);
