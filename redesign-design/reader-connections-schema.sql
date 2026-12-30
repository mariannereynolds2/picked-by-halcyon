-- Reader-to-reader relationships; apply to the isolated preview READER_DB only.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS reader_connections (
 follower_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
 followed_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 PRIMARY KEY(follower_id,followed_id),
 CHECK(follower_id<>followed_id)
);
CREATE INDEX IF NOT EXISTS reader_connections_followed ON reader_connections(followed_id,created_at DESC);
