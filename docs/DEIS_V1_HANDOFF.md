# DEIS V1 construction checkpoint — 2026-12-20

This is an isolated construction candidate, not a production release. The machine-readable companion is `config/deis-v1-release-readiness.json`. The baseline `3786955bf2982cf1ce6b411d875b2e692eb9607c` passed GitHub Actions foundation run 50613516646 and browser run 50613516634. New integrated academy browser tests have been added; do not mark them passed without their own run evidence.

## Reproduce without production access

From the root of `amaechiu-del/pwa-central`, on the existing `feature/dpas-manifest-factory` branch, using Node 22:

```sh
npm test
npm run check
node scripts/export-academy-pilots.mjs https://example.invalid ./deis-v1-draft-exports --approved-public-assets
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium
node scripts/browser-academy-pilot-acceptance.mjs
```

The explicit public-assets flag is for synthetic original course fixtures only; it does not authorize public publication. The export directory must not exist. The browser fixture serves only loopback, not Cloudflare. The three archives use /courses/fractions-practice/, /courses/fractions-mock/, and /courses/atc-remedial/ respectively. Do not flatten these paths or register a cross-origin service worker. No student or instructor records belong in the archives.

## Remaining release work

- Verify authority-specific curriculum revisions directly against official sources and retain provenance; unset requirements stay unset. The 24-hour updater configuration does not establish a live scheduled job. Review draft generation before publication.
- Complete instructor review of all generated learning material. Remedial competency target is 85% for training only; official pass marks and official results remain unset/false.
- Reuse the existing high-school and aviation-academy repositories; consume audited, versioned packages on isolated staging branches. Do not provision or migrate D1 under this checkpoint.
- Integrate trusted Central SSO verification, server-derived subject and tenant membership, course authorization and student synchronization. The current API and role adapters are not evidence of live identity or D1 acceptance. Keep OneLink integration aligned with the existing contract.
- Confirm authorized staging origin and access-control mechanism before deployment. Do not make reviewed-only drafts public to enable service-worker caching. Only explicitly approved public static assets may be cached; private/API responses must remain network-only and no-store.
- Record hosted HTTPS response, manifest start URL/scope, 192/512 icons, service-worker installation, offline reload, scores/explanations, synchronization and tenant-isolation results for the actual candidate commit. Test private responses and revoked access.
- Produce a rollback reference to the existing known-good staging version. Require an explicit owner decision before production promotion.

Update the JSON tracker with real run/commit evidence after each gate. Never infer hosted or official validation from a local or CI test. Keep automatic publication disabled.
