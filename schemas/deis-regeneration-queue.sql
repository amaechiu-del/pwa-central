-- Proposed schema only. Apply to an authorized existing database after review.
CREATE TABLE IF NOT EXISTS deis_regeneration_jobs (
 job_id TEXT PRIMARY KEY,
 source_id TEXT NOT NULL,
 target_version TEXT NOT NULL,
 payload TEXT NOT NULL CHECK(json_valid(payload)),
 status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','leased','completed','failed','review-required')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS deis_regeneration_jobs_status_idx ON deis_regeneration_jobs(status,created_at);
