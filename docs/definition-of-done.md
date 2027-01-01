# Definition of done

A ticket or change is done when all of the following hold.

- The acceptance criteria of the ticket are met and the behaviour matches the spec and the terms in `GLOSSARY.md`.
- No application behaviour changes outside the ticket's scope.
- User-visible strings go through Paraglide with matching keys in `messages/en.json` and `messages/fr.json`; no visible text is hardcoded.
- UI components follow the sourcing rule in `AGENTS.md` whenever a component is created or modified: `shadcn-svelte`, then `shadcn-svelte-extras`, then a community registry before writing a control by hand. Icons come from Lucide.
- **Responsive mobile and desktop:** the interface works on a phone and on a desktop browser. Layouts must not overflow horizontally, Section cards and Topic rows must keep names and descriptions readable, touch targets stay usable, and layouts are checked at narrow and wide viewports. This requirement is a design rule recorded here and in `DESIGN.md`, not an ADR.
- Tests live in the most targeted layer: Domain tests at the public domain API, Component tests for UI wiring and rendered state, E2E only for browser capabilities such as PWA/offline, deep URL refresh, real IndexedDB persistence, download, responsive geometry/overflow, Web Audio/canvas timing, rendered icons and a minimal set of full-route smoke flows. No E2E assertion covers something expressible in Domain or Component tests. When an acceptance criterion describes a visible behaviour (movement, drag, playback, scale switch, evaluated answer), a test exercises that behaviour through the public component or domain API — clicking, dragging, rendering or evaluating — rather than only checking prop forwarding or a data attribute.
- Documentation is current: `GLOSSARY.md` for vocabulary, `docs/adr/` for architectural decisions, and `PRODUCT.md` / `DESIGN.md` for product and visual rules when the change touches UX.
- `pnpm verify` passes locally, or the handoff states exactly which part could not run and why.
- All changes are committed, the worktree is clean and the branch is pushed when the repository has a remote.
