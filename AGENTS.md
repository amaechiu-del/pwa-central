# DomisLink agent instructions

Follow owner-approved DUIS and the shared DPAS technical baseline:
- https://github.com/amaechiu-del/domislink-services-registry/blob/d5491ae9b4a6d149dd24142b5848aed4909ef8e9/docs/DUIS_MASTER_DIRECTIVE.md
- https://github.com/amaechiu-del/domislink-services-registry/blob/7d0dae1bea1d2b4f14e9ba19c4e58b073fca1468/docs/DPAS_PWA_ACCELERATION_STANDARD.md

Primary internal standards, not exclusive sources of truth. Reuse existing assets, preserve production, avoid duplicate infrastructure, test independent batches and record evidence. No unauthorized provisioning or migration.

## Repository responsibility
Extend existing framework-neutral PWA utilities into the shared PWA Factory. Inspect existing tests and registry before adding modules. Preserve per-origin service workers, opt-in public caching and controlled updates. Resolve OneLink versus central SSO terminology through verified existing contracts, not a new identity provider.

Documentation adoption does not establish functional acceptance.

## Direct delivery (DUIS 2026-12-20)
- Pinned central standard: https://github.com/amaechiu-del/domislink-services-registry/blob/0bbe9f8b32022272611ab7b11c0e7610a575b717/docs/DUIS_DIRECT_CLOUDFLARE_DELIVERY.md
- Keep the shared library in its existing foundation/browser CI. Applications consume pinned modules in their own approved staging pipeline; do not deploy this library as a Worker or transfer source archives to Cloudflare agents. Existing academy runtime adapters and live identity/storage acceptance remain release gates. No automatic production release.
