-- Apply only to an authorized staging database after review.
CREATE TABLE IF NOT EXISTS deis_builder_leases (
 job_id TEXT PRIMARY KEY REFERENCES deis_regeneration_jobs(job_id),
 owner_id TEXT NOT NULL,
 token TEXT NOT NULL UNIQUE,
 expires_at INTEGER NOT NULL
);
