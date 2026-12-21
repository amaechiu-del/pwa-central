# DomisLink interactive GUI construction standard (proposed shared baseline)

Owner direction: application-style GUI globally, not static web experiences.

Use existing DPAS and DEIS components; preserve production, central SSO, tenant boundaries and existing infrastructure.

## Acceptance
- Application shell with responsive navigation, contextual actions, searchable workspaces, dialogs and meaningful loading/error/empty states.
- Interactive data tables, filters, forms, dashboards and live state where relevant.
- Educational diagrams: pointer hover, click/touch, keyboard focus, contextual object explanations, adjustable parameters, play/pause/reset, reduced motion.
- Drag/drop must have keyboard alternatives. No hover-only essential information.
- Offline PWA support where appropriate; private data must follow existing scoped storage and logout rules.
- Public informational pages may remain lightweight; authenticated workflows must perform real operations, not decorative controls.
- Validate keyboard, touch, desktop, mobile, accessibility, tenant isolation and browser behavior before hosted acceptance.
- No new infrastructure, provider spend, or production deployment implied by this standard.

Status: shared-library proposal; adoption across individual repositories and hosted acceptance pending.
