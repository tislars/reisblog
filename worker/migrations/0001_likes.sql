-- One row per like: a post, the browser that liked it and the name it gave (NULL = without a name).
-- The rowid keeps the order in which people liked.
CREATE TABLE likes (
  post TEXT NOT NULL,
  visitor TEXT NOT NULL,
  name TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (post, visitor)
);

CREATE INDEX likes_visitor ON likes (visitor);

-- Writes per (hashed) IP address per 10 minutes, against floods. Old slots are cleared as new ones come in.
CREATE TABLE hits (
  key TEXT NOT NULL,
  slot INTEGER NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY (key, slot)
);
