-- Switch photo ids from Pexels' integer ids to text ids, so Unsplash photos
-- (ids like "Jztmx9yqjBw") fit. A `source` column records where each photo came from.
-- Existing rows, if any, are kept and marked as Pexels photos.

CREATE TABLE photos_old AS SELECT * FROM photos;
CREATE TABLE days_old AS SELECT * FROM days;
DROP TABLE days;
DROP TABLE photos;

CREATE TABLE photos (
  id               TEXT PRIMARY KEY,                -- the source's photo id
  source           TEXT NOT NULL DEFAULT 'unsplash' CHECK (source IN ('unsplash', 'pexels')),
  kind             TEXT NOT NULL CHECK (kind IN ('cat', 'bong')),
  alt              TEXT NOT NULL DEFAULT '',
  width            INTEGER,
  height           INTEGER,
  avg_color        TEXT,
  photographer     TEXT NOT NULL,
  photographer_url TEXT NOT NULL,
  page_url         TEXT NOT NULL,
  src_medium       TEXT NOT NULL,
  src_large        TEXT NOT NULL,
  src_large2x      TEXT NOT NULL,
  blocked          INTEGER NOT NULL DEFAULT 0,      -- set to 1 to hide a photo everywhere
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX photos_kind ON photos (kind);

CREATE TABLE days (
  day        TEXT PRIMARY KEY,
  cat_id     TEXT NOT NULL REFERENCES photos (id),
  bong_id    TEXT NOT NULL REFERENCES photos (id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

INSERT INTO photos (id, source, kind, alt, width, height, avg_color, photographer, photographer_url,
  page_url, src_medium, src_large, src_large2x, blocked, created_at)
SELECT CAST(pexels_id AS TEXT), 'pexels', kind, alt, width, height, avg_color, photographer, photographer_url,
  page_url, src_medium, src_large, src_large2x, blocked, created_at
FROM photos_old;

INSERT INTO days (day, cat_id, bong_id, created_at)
SELECT day, CAST(cat_id AS TEXT), CAST(bong_id AS TEXT), created_at FROM days_old;

DROP TABLE days_old;
DROP TABLE photos_old;
