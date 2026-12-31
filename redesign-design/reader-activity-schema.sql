-- Additive index only on the isolated READER_DB. No reader data is changed.
CREATE INDEX IF NOT EXISTS reader_public_review_feed ON reader_public_reviews(hidden,updated_at DESC,id DESC);
