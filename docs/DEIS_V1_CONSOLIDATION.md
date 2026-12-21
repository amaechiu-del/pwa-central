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

## Batch 5 of 10 — Visual learning, animation and virtual laboratories

- Reuses the existing fraction model, SVG utilities, science models and synthetic ATC position functions. A fixed educational model registry validates numeric/select parameters, rejects arbitrary keys and executable inputs, and exposes accessible units, assumptions and results.
- Ten actual local activities: equivalent fraction bars, fraction number line, fraction of a quantity, constant acceleration, idealized ball trajectory, ideal resistor, wave properties, refraction, monohybrid inheritance, and fictional flight progress. Motion and wave plots have user-controlled animation markers and play/pause/reset; no live traffic, real flight clearances or operational separation assessment. The mathematical labs are not real-world equipment instructions.
- Original SVG graphics are generated from bounded model parameters, not untrusted markup. The scoped visual builder reuses the existing visual-aid specification, checks the completed lesson dependency and source/version, preserves source provenance and instructor-review state, and never publishes. No image/LLM provider is invoked.
- The ten checked-in draft visual assets reproduce from the original Fractions lesson and separately hashed original laboratory brief. Node packager builds a local classroom preview using trusted module files and the existing release inventory; SVGs are regenerated and compared, not blindly copied. Local preview server retains its existing default and serves custom preview directories only on loopback, with private/no-store response headers and SVG MIME support.
- Run from repository root: `node scripts/build-learning-visual-preview.mjs`, then set `DOMISLINK_PREVIEW_DIR=dist-learning-visuals` and run `node src/course-preview-server.mjs` (PowerShell: `$env:DOMISLINK_PREVIEW_DIR = "dist-learning-visuals"`). The preview is not yet a downloadable/offline PWA; the next batch integrates it with the existing factory. No infrastructure or deployment changes.
- Evidence: 197 selected local tests passed, including actual SVG generation, independent model values, malicious input rejection, reproducibility, exact lesson dependency in SQLite, hashed package and HTTP delivery. Local Chromium launch could not run because the installed wrapper lacks its binary; added a real headless Chromium activity/animation/mobile acceptance to the existing GitHub workflow using its installed browser. Do not claim browser acceptance until that run passes.


## Batches 6–10 — V1 candidate checkpoint (2026-12-20)

- Batch 6: integrated offline course and visual lab packaging, release inventories and ZIP export. Commit 5de3ebbd1a9b6f29818d92ee7c0d8c23a5adee5d.
- Batch 7: scoped student progress API, D1 schema/repository, academic access, browser sync queue and education service discovery. Commit c96727776c9f7bbf01ff4edd172f19aeee1a4a5c. Adapters only; live identity, D1 and registry wiring unverified.
- Batch 8: shared academy pathways and three draft packages: JSS1 fractions practice (25), mock (25), ATC remedial (20). Commit 95b6d4450d42fcac8f44a42c23098e469053fb7d. Export command: node scripts/export-academy-pilots.mjs HTTPS_ORIGIN NEW_OUTPUT_DIRECTORY --approved-public-assets. Explicit asset approval is required; this is not publication approval.
- Batch 9: search navigation fix, lesson authorization on progress reads, sanitized repository errors and regression tests. Candidate code commit 3786955bf2982cf1ce6b411d875b2e692eb9607c. GitHub foundation run 50613516646 and browser run 50613516634 both completed successfully. Workflow success is not proof of live Cloudflare acceptance or every browser/device scenario.
- Batch 10: this consolidation records the candidate, not a production release. Preserve feature branch and existing deployments. No new resources, paid providers, public release or database migration authorized by this checkpoint.

### Outstanding release gates (blocking production promotion)

1. Verify official curriculum sources and applicable requirements; retain original-practice labels and review status.
2. Connect both academy runtimes to pinned shared modules; verify actual central SSO token validation, tenant membership, OneLink and registry entries.
3. Validate D1 transaction/idempotency semantics on authorized existing staging infrastructure; reconcile local and remote revision semantics and enforce student role for student writes.
4. Verify authorized Cloudflare staging bindings, scheduler and R2/D1 access. Test scoped PWA installation, offline recovery, cache headers and browser/device behavior for each pilot.
5. Verify real AI provider execution only with explicit provider/spend authorization; deterministic local generation is not general-purpose AI generation.
6. Record acceptance evidence and rollback target before any promotion. No public release or official result issuance without applicable approval.

Resume from the feature branch, inspect current head and CI, resolve these gates in independently testable batches. Do not duplicate existing services. V1 status: construction checkpoint, release candidate pending hosted acceptance.

## Cross-academy scoped regeneration — 2026-12-21

The existing revision processor accepts a trusted `loadScope` response with
either legacy `artifacts` or `courses` (never both). Course blueprints are
`{academy, courseId, topicIds}`; topicIds=null means all syllabus topics,
while an explicit array selects stable IDs. The existing Academy pathway
registry verifies the academy/authority/level combination. The graph uses
source/academy/course/kind/topic IDs, and produces the seven existing artifact
kinds: syllabus, course, lesson, practice questions, visual aids, mock exam and
PWA. Per-topic branches fan out independently; changed topics regenerate their
lesson/questions/visuals and the affected course aggregates only. New topics
enter all-topic selections; removed topics remain in the impact graph and
retain the queue's mandatory removal review. An unmapped topic or oversized
graph leaves the source checkpoint pending. Blueprint changes without source
changes are not a curriculum revision; use the separately authorized
instruction/configuration revision path.

Persisted jobs carry academyScope (target repo, course, pathway, topic IDs).
The scoped generation adapter requires the exact source hash, source ID and
artifact scope, narrows prompt inputs and rejects removal-review jobs or
unverified requirements. The existing Studio bridge checks exact course/module/
topic for scoped requests and rejects dropping scope metadata in its trusted
job loader. Studio v1 still supports only lesson/questions/illustration;
other kinds remain on the existing lanes. Topic IDs must satisfy the existing
Studio v1 identifier restrictions. These are trusted internal graph/loader
contracts, not tenant authorization or a public generation endpoint. A real
executor must resolve unchanged aggregate inputs from reviewed previous
artifact versions; this planning batch does not establish that runtime
integration or enable any provider. Source monitoring, execution and
publication gates remain disabled/unchanged; no official source, D1 or R2
verification and no hosted deployment is implied.


## Provider-builder construction — 2026-12-21

The separate [Studio provider-builder integration](DEIS_STUDIO_PROVIDER_BUILDER.md) connects the existing durable queue to the scoped brief-to-draft contract. Actual queue/result/lease integration and mock provider fixtures passed locally, including the cross-repo Studio adapter and quota ledger for both academies. Registration, hosted identity/storage, live provider authorization, official sources, aggregate builders and publication remain pending; existing execution gates stay disabled.
