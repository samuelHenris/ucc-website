-- How many pages of the PDF were made into pictures (0: it opens as a file).
ALTER TABLE files ADD COLUMN pages INTEGER NOT NULL DEFAULT 0;
