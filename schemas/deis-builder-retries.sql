CREATE TABLE IF NOT EXISTS deis_builder_retries (
 job_id TEXT PRIMARY KEY REFERENCES deis_regeneration_jobs(job_id),
 attempts INTEGER NOT NULL CHECK(attempts BETWEEN 1 AND 6),
 next_attempt_at INTEGER,
 category TEXT NOT NULL,
 lease_token TEXT NOT NULL
);
