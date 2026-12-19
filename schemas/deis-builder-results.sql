-- Staging review required; apply after queue and lease schemas.
CREATE TABLE IF NOT EXISTS deis_builder_results (
 job_id TEXT PRIMARY KEY REFERENCES deis_regeneration_jobs(job_id),
 lease_token TEXT NOT NULL,
 result_json TEXT NOT NULL CHECK(json_valid(result_json)),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
