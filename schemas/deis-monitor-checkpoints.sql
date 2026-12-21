-- Review-only schema for an already authorized staging D1 database.
-- No automatic migration. A monitor lock deliberately has no expiry: D1 cannot
-- fence a stale holder's separate R2 write by elapsed time alone.
CREATE TABLE IF NOT EXISTS deis_monitor_checkpoints (
 monitor_id TEXT PRIMARY KEY CHECK(monitor_id='deis-curriculum-monitor'),
 last_completed_at TEXT,
 last_instruction_completed_at TEXT,
 lock_token TEXT UNIQUE,
 locked_at INTEGER,
 last_recovered_at INTEGER,
 CHECK((lock_token IS NULL AND locked_at IS NULL) OR (lock_token IS NOT NULL AND locked_at IS NOT NULL))
);
