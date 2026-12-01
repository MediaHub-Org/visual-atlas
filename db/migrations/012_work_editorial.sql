-- Local editorial edits survive seed refreshes independently of review status.
-- A URL records the editor's reference; it does not certify its independence.
ALTER TABLE works ADD COLUMN editorial_override boolean NOT NULL DEFAULT false;
ALTER TABLE works ADD COLUMN editorial_source_url text;
ALTER TABLE works ADD COLUMN editorial_revision integer NOT NULL DEFAULT 0;
ALTER TABLE works ADD CONSTRAINT works_editorial_revision_nonnegative CHECK (editorial_revision >= 0);
