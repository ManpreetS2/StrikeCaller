# StrikeCaller UI/UX Tool & Reference Decisions (`TOOLS.md` Gate)

This log records visual design references, tooling evaluations, and verification practices applied on `omega/ui-ux-overhaul` in accordance with the $0 budget, privacy, and no-untrusted-install policy.

| Candidate | Source / Type | Decision | Rationale, Cost & Security Verification |
|---|---|---|---|
| **Taste Skill** | `https://github.com/leonxlnx/taste-skill` (art-direction heuristics) | **Adopted Principles** (no script/hook install) | Applied visual hierarchy, focal contrast, layout asymmetry, and anti-SaaS-box restraint across 3 distinct UI/UX concept architectures. $0 cost; zero third-party code executed. |
| **Emil Kowalski Skills** (`mobile-native`, `break-ui`, `layout-shift`, `interrupt-ui`) | `https://github.com/emilkowalski/skills` (mobile/interaction engineering rules) | **Adopted Practices** (no hook install) | Enforced `tabular-nums` clocks (zero digit jitter), `>=44px–56px` thumb-zone controls, predictable interruptible state transitions (work/rest/pause), and long-combo wrapping stress checks at `320px`. |
| **UI UX Pro Max** | `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill` (UI critique checklist) | **Adopted Review Lens** | Used structured contrast, typographic scaling, spacing rhythm, and surface separation checks between Dark/Light themes without adding runtime packages. |
| **Curated.design / Layers / Godly** | Visual inspiration directories | **Visual Reference Only** | Studied hardware chronograph, editorial fight-card, and high-contrast OLED athletic patterns offline. No private screenshots uploaded. |
| **Impeccable** | `https://github.com/pbakaus/impeccable` | **Deferred / Hold** | Excluded from automated installation per policy; replaced by deterministic Playwright Chrome DOM telemetry, `verify:release`, and independent OpenCode QA (`OMEGA-SC-QA`). |
| **Repo Stack** (`React 19`, `Tailwind v4`, `Fontsource`, `Lucide`, `Vitest`, `Playwright + local Chrome`) | Existing repository dependencies | **Selected ($0 / Offline Verified)** | Zero new external runtime packages or paid fonts needed; keeps PWA bundle offline-first and `verify:pages` green. |
