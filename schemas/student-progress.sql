CREATE TABLE IF NOT EXISTS deis_student_progress (
 app_id TEXT NOT NULL, tenant_id TEXT NOT NULL, account_id TEXT NOT NULL,
 lesson_id TEXT NOT NULL, completed INTEGER NOT NULL CHECK(completed IN (0,1)),
 revision INTEGER NOT NULL CHECK(revision >= 1), updated_at INTEGER NOT NULL,
 PRIMARY KEY(app_id,tenant_id,account_id,lesson_id)
);
CREATE TABLE IF NOT EXISTS deis_student_operations (
 app_id TEXT NOT NULL, tenant_id TEXT NOT NULL, account_id TEXT NOT NULL,
 operation_id TEXT NOT NULL, lesson_id TEXT NOT NULL,
 completed INTEGER NOT NULL CHECK(completed IN (0,1)),
 expected_revision INTEGER NOT NULL CHECK(expected_revision >= 0),
 updated_at INTEGER NOT NULL,
 PRIMARY KEY(app_id,tenant_id,account_id,operation_id)
);
