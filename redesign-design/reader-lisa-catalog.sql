-- Add stable book and author IDs for the January 1 feature without altering existing activity.
INSERT OR IGNORE INTO reader_catalog_books(id) VALUES ('lisa-tax-sale-properties'),('lisa-realtor-who-gives-back');
INSERT OR IGNORE INTO reader_catalog_authors(id) VALUES ('lisa-maxvill');
