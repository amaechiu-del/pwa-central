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

## Batch 2 of 10 — Document extraction and Studio integration

- Reuses the document intelligence router and hash-verified snapshot boundary; exact MIME allowlist now includes CSV, DOCX and XLSX.
- Node-only operator adapters extract text from DOCX/XLSX using Python standard library, HTML with inert HTMLParser, and text PDF through explicit opt-in pdftotext. Bounds input, archive expansion, entry count, output, and process time; rejects macros, traversal, encrypted members and DTD/entity declarations; omits spreadsheet formula cells. Does not execute scripts or formulas, fetch embedded URLs or unpack to disk.
- This is plain text extraction, not full layout fidelity, OCR, official verification or an Office/PDF sandbox. Native PDF parsing and other untrusted sources require independently enforced process/network isolation. Missing tooling fails closed. No Worker-side subprocess or live parser service provisioned.
- Studio contract recovered from existing review/deis-generation-v1 commit 7b811fea652fce54958dffd9c879376e74b85c87. The existing runner and contract are content-hash pinned; no duplicate Studio implementation, endpoint, credentials or bearer-token workaround.
- Bridge maps DEIS lesson, practiceQuestions and visualAids into the actual Studio v1 lesson, questions and illustration kinds. It hashes the context into request identity, checks reply identity, zero-spend/template metadata and review gates, and preserves original DEIS provenance. Studio optional review never strips DEIS pending review. Other kinds and >50 questions fail closed; no real LLM provider is connected.
- Trusted loadDraftRequest callback binds a canonical request/context to the exact source/version/artifact job. Integration remains operator-local and disabled for real orchestrated execution.

Evidence: local Node 24.24.0 selected suites plus the 9 existing Studio contract tests, 99 passed, 0 skipped. Includes actual generated DOCX/XLSX/PDF inputs, malformed archives, HTML stripping, and lesson/questions/illustration using the exact retrieved pinned Studio runner. Cross-repository test is opt-in with DEIS_STUDIO_RUNNER; standard CI must not fetch or execute unpinned remote code. Production untouched.

## Batch 3 of 10 — Curriculum, syllabus and instruction updater

- Connects the existing verified-source monitor, document router, syllabus normalizer, semantic diff, transitive regeneration planner and D1 queue through a trusted revision processor. Source SHA-256 is the version; a byte-only change with unchanged normalized topics queues no regeneration.
- A scoped, normalized syllabus and plan are staged using the existing R2 snapshot key. The D1 queue insert is idempotent and strict readback checks exact persisted payloads. Latest pointer advances only after queue verification; interrupted writes retry without duplicating jobs. Separate storage systems are not atomic, so real execution must also verify the staged source/version and authorization before taking a lease.
- Missing extraction, normalization or prior normalized baseline preserves bytes in pending review without advancing the checkpoint. A changed legacy baseline is not silently treated as empty. A changed normalization/impact plan for an already staged hash is flagged, not overwritten.
- Uses stable topic IDs and bounds syllabus size. Removal jobs are queued with mandatory removal review; official requirements stay unset. The trusted normalizer may produce draft topics from unstructured text but raw documents cannot update instructions.
- Approved instruction revisions use the existing approval validation and transitive job schema, separate instruction: source namespace, and explicit trusted authorization. The instruction check and curriculum monitor can share the existing durable daily lease/checkpoint; failures prevent the checkpoint from being advanced.
- No scheduler trigger, bindings, provider, new database or publication activation. Existing production/policy switches remain unchanged; official source registry is still empty pending verification. Host must wire trusted scope, normalizer, instruction registry and durable lease.

Evidence: 123 selected local tests passed including the 9 existing cross-repository Studio contract tests and exact runner integration; zero skipped with the explicit local runner and optional extraction tools present. New tests exercise staged-queue retry, semantic no-op, removal, missing legacy baseline, approved instruction scope, strict queue parity, MIME acceptance and scheduling checkpoint. Hosted R2/D1 and source verification remain separate acceptance gates.

## Batch 4 of 10 — Educational generation

- Reuses the existing generation request, lesson assembly, mock examination, builder registry, lease and result storage. Adds a stricter educational request contract that binds exact topic selection, source/version, instruction revision, language, question count and configured training exam settings into the deterministic request ID.
- The trusted educational executor verifies the exact authorized source/version/artifact job before calling an explicitly supplied generator; validates request identity, original question provenance, topic coverage, uniqueness, answer indices, explanations and bounded sizes. Complete lessons require objectives, explanation, worked examples, visual-aid prompts and exercises. Answer text is derived from the selected correct option. Mock settings are caller-owned practice settings, never official marks. Any returned source/approval claims are rejected or replaced with trusted draft metadata.
- Actual local deterministic English JSS1 Fractions generator: original lesson, six worked examples, three visual prompts and three exercises; 25 lesson practice questions, separate 25-question practice bank and 25-question mock (30 minutes, no official or training pass threshold unless configured). These are distinct original question sets, not official NERDC material. The reproducible JSON draft preserves the SHA-256 of the user-requested original authoring brief; NERDC is the requested authority only, official alignment/source/requirements remain unverified.
- Reproduce from repository root: `node scripts/generate-fractions-draft.mjs > content/jss1-fractions-draft.json`. The checked-in output is an instructor-review specimen, not a public course or issued certificate.
- The generic validator/executor can accept a trusted provider in future, but the only new actual content generator is the local Fractions template. No LLM invocation, provider credentials, spend, official curriculum claims, live instructions, or new infrastructure. Other subjects and instruction-to-curriculum scope resolution still need reviewed content/provider adapters. No production activation.

Evidence: 142 selected local tests passed, including the existing pinned Studio contract/runner tests, independently recalculated 300 distinct fraction answers, generated-file reproducibility, lesson/question/exam validation, real SQLite builder queue and scoring integration. GitHub full foundation/browser acceptance is separate. Review remains pending.
