# Durable DEIS daily revision monitor (construction only)

Use the existing `createDurableCurriculumScheduledHandler` composition on an authorized staging consumer. The host injects its verified registry, exact DB resolver (same authorized D1 for monitor and queue), R2 snapshot binding, trusted course-scope loader, approved instruction revisions and authorizer. All infrastructure and permission decisions remain with the host. The policy remains disabled; 24-hour interval configured. The new monitor table is a proposed, review-only schema for the existing authorized D1; no remote migration, Worker or Cron was created.

- D1 atomically acquires the singleton monitor lock and records persistent checkpoints. A second invocation returns busy, even after a long pause. Ordinary errors release the lock, leaving incomplete checkpoints retryable.
- The instruction lane records its own daily success, including if the official source registry is empty. A failed instruction revision does not mark the combined curriculum checkpoint complete. No verified source must not advance the combined checkpoint.
- Existing revision processor stages original bytes/draft in R2, enqueues only impacted jobs, then promotes the source pointer; strict queue insert is atomic on conflicting persisted payloads, with duplicate replay checks. A revision or approval conflict fails closed. Removed topics remain review-required; execution and publication remain separately unauthorized.
- A hard process crash can leave the singleton lock held. Time alone cannot prove an old holder stopped writing to R2, so no TTL takeover is implemented. Restricted recovery requires matching token and affirmative trusted stopped-run attestation, conditional update and preserved checkpoint. Do not expose inspect/recover through a public route. A recovery decision needs evidence the old invocation has stopped. No automatic force unlock.
- SQLite/D1-shaped local fixtures and in-memory R2-shaped fixtures exercise the real SQL, two connections, retry, crash-lock recovery, and a synthetic source (not actual curriculum verification). Live D1/R2 semantics, approved source registry, access boundaries, Cron activation and hosted acceptance remain required.

### Staging checklist
1. Confirm the existing authorized D1 and R2 target, exact reviewed consumer commit and proposed schema with owner; do not provision or migrate without approval.
2. Verify source and instruction approval adapters plus egress policy before enabling.
3. Verify concurrent delivery, exact replays, failures and verified stopped-run recovery with synthetic staging sources; confirm no production data or publication.
4. Only then request authorization for staging Cron activation and separately authorized builder execution. Keep production disabled.
