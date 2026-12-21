# DEIS official-source admission (2026-12-21)

Discovery is not official alignment. The inventory contains ten candidates and zero approved sources. The revised NERDC landing page links the JSS1 portal; the complete applicable Mathematics curriculum was not retrieved. The NCAA gazette Part 2 and FAA Private Pilot Airplane ACS document are review candidates only. EASA's Aircrew page documents an October 2026 publication and November replacement; the applicable edition and subsequent amendments remain to be confirmed.

- Source documents and exact URLs: `config/deis-official-source-candidates.json`.
- `compileApprovedSourceRegistry` requires exact candidate identity, region, URL, qualification/country/subject, authorized reviewer, approval time and archived SHA-256 bytes. Historical or discovery-only records cannot be promoted.
- The host may inject `createAuthorizedSourceRegistryLoader` into the existing durable scheduler. Supply existing authorized reviewer and archive adapters; no new DB, R2 bucket, timer, Worker, live fetch or publication is introduced by this batch.
- Initial snapshot must match the approved baseline; subsequent changes remain draft and the curriculum processor rejects country/qualification/subject mismatch or cross-academy course mapping. Course mapping remains a trusted host responsibility.
- Before enablement, verify applicable current edition, amendments, rights to process the document, reviewer identity, archive hash, and academy course mapping. Official requirements remain null; the test uses synthetic bytes only. The live monitor is disabled.
