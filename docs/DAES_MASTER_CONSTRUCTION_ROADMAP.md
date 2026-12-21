# DAES master construction roadmap

Owner directive: native Android-like, interactive GUI globally. Extend existing DPAS, DEIS and DUIS; do not create duplicate infrastructure or applications. PWAs remain the delivery baseline, with feature-detected device capabilities.

## Construction batches

| Batch | Scope | Dependencies | State |
|---|---|---|---|
| DAES-01 | Adaptive shell: Render bottom navigation, rail, drawer, safe areas and responsive panels | None | partial-committed |
| DAES-02 | Navigation and actions: Accessible routes, overflow, floating actions and back behavior | DAES-01 | pending |
| DAES-03 | Gestures and sheets: Touch gestures, dialogs, focus restoration and keyboard alternatives | DAES-02 | pending |
| DAES-04 | Split workspaces: Resizable panels, persisted non-sensitive layout and keyboard resizing | DAES-01 | pending |
| DAES-05 | Command palette: Scoped search, keyboard shortcuts and authorized actions | DAES-02 | pending |
| DAES-06 | Dashboard widgets: Movable widgets, accessible charts and scoped data adapters | DAES-04 | pending |
| DAES-07 | Interactive learning: Object hotspots, contextual help, animations, drag and match exercises | DAES-01 | partial-committed |
| DAES-08 | Visual workflows: Canvas, layers, undo/redo, typed workflow graph and validation | DAES-04 | pending |
| DAES-09 | Contextual AI: Scoped workspace context, explicit actions and provider quotas | DAES-05, DAES-08 | pending |
| DAES-10 | Voice: Permission-aware dictation and narration with text alternatives | DAES-09 | pending |
| DAES-11 | Offline recovery: Reuse DPAS service worker, scoped storage, conflict and logout handling | DAES-01 | pending |
| DAES-12 | Activity centre: Central notification adapters, read state and permission checks | DAES-02 | pending |
| DAES-13 | Biometrics: Reuse Central SSO WebAuthn; no local credential store | DAES-01 | pending |
| DAES-14 | Device capture: Feature-detected camera, microphone, QR and document capture | DAES-03 | pending |
| DAES-15 | Install and share: Manifest, shortcuts, install UX and supported share APIs | DAES-11 | pending |
| DAES-16 | Design system: Tokens, themes, typography, contrast and reduced motion | None | pending |
| DAES-17 | 3D learning: Bounded training-only scenes and accessible 2D fallback | DAES-07 | pending |
| DAES-18 | GUI generation: Validated declarative component specifications, no arbitrary executable code | DAES-08, DAES-16 | pending |
| DAES-19 | OneLink launcher: Registry-backed navigation and central identity | DAES-02, DAES-13 | pending |
| DAES-20 | Acceptance and rollout: Browser/device tests, tenant isolation, staging evidence and authorized promotion | DAES-01, DAES-02, DAES-03, DAES-04, DAES-05, DAES-06, DAES-07, DAES-08, DAES-09, DAES-10, DAES-11, DAES-12, DAES-13, DAES-14, DAES-15, DAES-16, DAES-17, DAES-18, DAES-19 | pending |

## Parallel execution waves
1. DAES-01, DAES-16
2. DAES-02, DAES-04, DAES-07, DAES-11, DAES-13
3. DAES-03, DAES-05, DAES-06, DAES-08, DAES-12, DAES-15, DAES-17, DAES-19
4. DAES-09, DAES-14, DAES-18
5. DAES-10
6. DAES-20

## Adoption
- AI Studio: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- Virtual High School: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- Aviation Academy: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- FlightSim: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- DABO: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- Church: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- Linkups: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- Store: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- SellNow: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- WhatsApp Business OS: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- OneLink: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.
- Central Control Centre: inspect existing UI and reuse shared components; pin exact tested versions; preserve existing routes, authentication and data.

## Design and acceptance
Use Material-inspired adaptive navigation, 48 CSS pixel touch targets, safe areas, keyboard focus, reduced motion, dark/light themes, accessible dialogs and real operational controls. No decorative fake actions. Device features require permission and support detection. Public information pages may remain lightweight. AI-generated GUI uses typed allowlisted components and validated JSON; GraphQL only through existing authorized APIs where appropriate. Never expose secrets or trust client-side roles. Reuse central SSO, OneLink, Registry, Pay, Studio and messaging. No new paid services or resources without approval.

## Batch execution protocol
Inspect repository head, AGENTS and existing modules; choose dependency-ready work; implement on isolated branches; test functional, security, accessibility, tenant isolation and offline behavior as applicable; commit and push; verify CI; update machine-readable tracker with exact evidence and blockers. Hosted acceptance on approved isolated Cloudflare targets precedes production promotion. No automatic production promotion. Do not mark partial implementations complete.

## Baseline
085bf42d2a08843df22a46561e89d2b2bd45bd90: adaptive policy and educational interaction foundations exist; rendering and global adoption pending. The roadmap is a construction plan, not evidence of completed deployment.
