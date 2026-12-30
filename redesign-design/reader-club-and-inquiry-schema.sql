-- Add only to the isolated redesign READER_DB; never modify production PBH_DB.
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS reader_clubs (
 id TEXT PRIMARY KEY,
 owner_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
 description TEXT NOT NULL CHECK(length(description)<=1200),
 book_id TEXT REFERENCES reader_catalog_books(id),
 meeting_date TEXT,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 closed INTEGER NOT NULL DEFAULT 0 CHECK(closed IN (0,1))
);
CREATE TABLE IF NOT EXISTS reader_club_members (
 club_id TEXT NOT NULL REFERENCES reader_clubs(id) ON DELETE CASCADE,
 reader_id TEXT NOT NULL REFERENCES reader_accounts(id) ON DELETE CASCADE,
 joined_at INTEGER NOT NULL,
 PRIMARY KEY(club_id,reader_id)
);
CREATE INDEX IF NOT EXISTS reader_club_members_reader ON reader_club_members(reader_id);
CREATE TABLE IF NOT EXISTS reader_editorial_requests (
 id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('plus','blast','letter','contact')),
 email TEXT NOT NULL,name TEXT NOT NULL,request_key TEXT NOT NULL,details TEXT NOT NULL,
 created_at INTEGER NOT NULL,notice_sent INTEGER NOT NULL DEFAULT 0 CHECK(notice_sent IN (0,1)),
 UNIQUE(kind,email,request_key)
);
CREATE TABLE IF NOT EXISTS reader_showcase_author_news (
 author TEXT NOT NULL,email TEXT NOT NULL,token_hash TEXT NOT NULL UNIQUE,
 requested INTEGER NOT NULL,confirmed INTEGER,consent TEXT NOT NULL,PRIMARY KEY(author,email)
);
CREATE TABLE IF NOT EXISTS reader_showcase_news_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT,author TEXT NOT NULL,email TEXT NOT NULL,event TEXT NOT NULL CHECK(event IN ('subscribe','unsubscribe')),recorded INTEGER NOT NULL
);
