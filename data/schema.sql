-- table: days
CREATE TABLE days (
  date TEXT PRIMARY KEY,
  status TEXT,          -- ok | empty | error
  rows INTEGER,
  bytes INTEGER,
  http INTEGER,
  error TEXT,
  fetched_at TEXT
);

-- table: observations
CREATE TABLE observations (
  provider TEXT, date TEXT, city_key TEXT, city_label TEXT,
  fajr TEXT, sunrise TEXT, dhuhr TEXT, asr TEXT, maghrib TEXT, isha TEXT,
  raw_times TEXT, hijri TEXT, source_url TEXT, fetched_at TEXT, meta TEXT,
  PRIMARY KEY (provider, date, city_key)
);

-- table: runs
CREATE TABLE runs (id INTEGER PRIMARY KEY AUTOINCREMENT, started_at TEXT, finished_at TEXT, note TEXT, stats TEXT);

-- index: idx_obs_city
CREATE INDEX idx_obs_city ON observations(city_key, date);
