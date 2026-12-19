# DEIS queue acceptance
Use an existing authorized staging D1 binding only. Do not apply the proposed schema to production.
Validate duplicate insertion, transaction rollback, dependency ordering, tenant authorization, lease expiry and stale-worker fencing before enabling execution.
The queue adapter currently supports enqueue and list only. Unit fixtures are not live D1 acceptance.
Document extraction requires trusted PDF/HTML/XML parsers with bounded execution, no external entity resolution, no scripts or network access. Parser options alone are not a sandbox. Retain source hashes and draft-only publication controls.
