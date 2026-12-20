# Cloudflare education staging reconciliation — 2026-12-20

Sources: owner-supplied Cloudflare agent read-only inventory, and GitHub repository metadata, README and commit checks. Cloudflare findings are reported by the agent, not independently verified here.

## Source transfer (pinned snapshots)
- pwa-central: public, branch feature/dpas-manifest-factory, commit 58eb2780d914895892e1ac46dbe2ca24de14fa7f. https://github.com/amaechiu-del/pwa-central/archive/58eb2780d914895892e1ac46dbe2ca24de14fa7f.zip
- domislink-high-school: public, main commit 7a0cacd7646a972749a31f97f9980eb22ca1fb7c. https://github.com/amaechiu-del/domislink-high-school/archive/7a0cacd7646a972749a31f97f9980eb22ca1fb7c.zip
- domislink-aviation-academy: private, main commit 6bdc808cf71fbcd4f1b14286cdef6e140fd6025f. https://github.com/amaechiu-del/domislink-aviation-academy/archive/6bdc808cf71fbcd4f1b14286cdef6e140fd6025f.zip
- Domislink-Aviation-Academy-App: private, main commit 8f1b5fe7d318c60c2b417a6b9952cc97f1d55f70. Earlier PWA. Recover useful assets, preserve repository; no retirement authorized.

Recommend the enterprise LMS domislink-aviation-academy as canonical, subject to owner confirmation and actual implementation parity. Do not push to either main branch (enterprise README declares an Amplify auto-deploy path). PWA Central is a shared library; consume pinned source, not a standalone Worker. Source delivery is not permission to deploy.

## Reported infrastructure
- High School staging Worker exists, bootstrap only: domislink-high-school-staging, version 7062b5d6-d42e-4bfd-a51a-4ccbb34ecf1e; CACHE KV f4456d28b86643a9b43b3bd6a3e0e281; no reachable hostname, workers.dev and preview disabled.
- Aviation Academy Worker/staging missing; aviation.domislink.com points to an existing coming-soon Pages project. Preserve that route. No new academy Worker or DNS record authorized by this document.
- SSO gateway custom domain sso.domislink.com; staging sso-staging.domislink.com; reported no education client registrations. Staging registry client ID placeholder needs tracing to the actual consumer; it does not by itself prove OIDC discovery is broken. Do not replace a registry-wide setting with an arbitrary academy client ID.
- Production SSO CORS allows church origin only per agent. Do not change production. Verify staging callback client registrations and same-origin server-side exchange. Do not assume CORS controls all OIDC navigation.
- onelink.domislink.com reportedly shares SellNow Worker; do not modify that production mapping or treat OneLink as an independent issuer.
- KV/R2 inventory permissions denied; request narrowly scoped read access through the owner's Cloudflare dashboard, never transmit tokens into chat. Do not provision new storage. No education D1 migrations.

## Activation prerequisites
1. Transfer pinned sources into agent workspace; validate source paths, compute file hashes and run existing tests. Inspect consumer deployment configuration and resolve legacy AWS dependencies locally first. Do not deploy a bootstrap stub as an accepted academy.
2. Ask owner to confirm canonical repo and proposed dedicated staging hostnames highschool-staging.domislink.com / academy-staging.domislink.com, and authorize new aviation staging Worker only if necessary. Reuse existing High School Worker/CACHE. Check origin is not production or serving another app. Stage private access before uploading any reviewed-only draft.
3. Register distinct staging clients via existing registration contract after callback paths are implemented. Verify issuer, audience, token validation, state/nonce/PKCE, membership and tenant isolation. Do not change production origins, clients, keys or routes.
4. No hosted acceptance asserted until actual staging release, authenticated session, asset caching policy, manifest, offline scoring, synchronization and denial tests pass. Only explicitly public synthetic/static assets may use public caching; private data network-only/no-store. Preserve rollback to prior staging version.

GitHub CI on the pinned PWA candidate: foundation run 50617134872 passed; course browser acceptance run 50617134912 passed. These are not live Cloudflare results. See DEIS_V1_HANDOFF.md and DEIS_PRODUCTION_READINESS_04_07.md.
