-- Apply only to an authorized staging database after review.
CREATE TABLE IF NOT EXISTS deis_builder_leases (
 job_id TEXT PRIMARY KEY REFERENCES deis_regeneration_jobs(job_id),
 owner_id TEXT NOT NULL,
 token TEXT NOT NULL UNIQUE,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS deis_builder_leases_owner_expiry_idx ON deis_builder_leases(owner_id,expires_at);
