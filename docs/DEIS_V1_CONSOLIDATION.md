# DEIS / DUIS V1 consolidation

Construction branch only. Production and live provider execution are unchanged.

## Batch 1 of 10 — Builder orchestration

- Reuses the regeneration queue, scope tuple, lease, result store, retry store, and progression planner.
- Trusted server registrations bind enabled, verified lanes to actual functions and share a capacity limit by stable executor ID. An unverified lane or disabled global switch cannot run.
- `runBuilderTick` loads one complete bounded source/version scope, converts artifact IDs to scoped job IDs, rejects missing/cyclic dependencies and corrupt authority fields, hydrates persisted retries, then dispatches a bounded wave.
- Authorization is explicitly checked for the source/job (builder ID null) and again for the selected builder. A trusted callback must verify owner scope, official-source provenance, and execution permission. No end-user input or persisted flag grants authority.
- Capacity, retry attempt identity and dependency completion are checked atomically by the conditional lease claim. All orchestrated workers must use the same authoritative builder IDs/capacities and lease path; the legacy unconstrained internal lease method is not a distributed admission route.
- Removal-triggered regeneration stays blocked until an approved review workflow exists. Completed means a **draft result** was stored, not content approval. No publishing route.
- Executor cancellation is cooperative; the existing 90-second abort signal must be honored by any real executor. Expired leases cannot commit results; provider-side cancellation/idempotency still requires live acceptance.
- No new database, migration, cloud resource, deployment or provider calls. Existing schema files remain proposals pending authorized staging review.

### Evidence
Local Node 24.24.0: 34 selected tests passed (27 existing related tests, 7 new tests including real SQLite integration). This is a relevant local subset, not the full repository suite; CI and hosted D1/provider acceptance are separate. In-memory SQL uses D1-shaped adapters. Node SQLite integration tests explicitly skip if unavailable on older runtimes.

### Remaining gates
Verified provider registration and authenticated source authorization; official provenance verification; authorized staging schema application and actual D1 acceptance; scoped instructor review and separate publication approval. The committed lane configuration remains disabled.
