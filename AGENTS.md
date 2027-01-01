## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### UI components

`src/lib/components/ui/` holds unmodified `shadcn-svelte` components. Treat those files as upstream and keep them unchanged so `pnpm dlx shadcn-svelte@latest add -o <component>` can reinstall them cleanly; `components.json` maps the CLI imports to `#lib`, and `.prettierignore` and ESLint leave `ui/` untouched. The pre-commit hook refuses staged changes under `ui/`; for an intentional shadcn CLI reinstall or upgrade, commit with `--no-verify`. Put project behaviour in a wrapper or at the call site outside `ui/` (props, classes, or a dedicated component such as `NativeRangeSlider.svelte`). If a shadcn component itself seems to need a change, raise it before editing it.

Whenever you create or modify a UI component, before adding a control or an interactive behaviour, check whether `shadcn-svelte` or `shadcn-svelte-extras` already provides the fitting primitive (button, switch, field, and so on). When it does, use it, add it through the CLI if missing, and keep project-specific behaviour in a wrapper or at the call site outside `ui/`. If neither provides it, look for a shadcn-svelte community registry component before building the control by hand.

## Design tooling

`PRODUCT.md`, `DESIGN.md` and `.impeccable/design.json` are the shared project design records and stay in the repo. The Impeccable skill itself is installed per developer on their account, not vendored here: run `npx impeccable install --user` (or `impeccable install --user` when the engine is already cached) and pick your harness; restart or reload the agent afterwards. The same install adds the optional design hook under `~/.pi/agent/extensions/` on Pi; it is not committed because not everyone uses Pi.

## Localization

A component or content piece is never finished without its localization keys. Every user-visible string — labels, titles, placeholders, aria-labels, hints, option texts, error messages — goes through Paraglide with the same key in both `messages/en.json` and `messages/fr.json`; never hardcode visible English or French text in a component. Content questions, hints and options carry `messageKey` values instead of literal text. `src/lib/i18n/content-localization.test.ts` checks content keys and EN/FR catalog parity, so a feature without its translations fails the test suite.

## Verification

`pnpm verify` is the full gate (check, lint, unit and component tests, build, e2e). Pre-commit auto-formats staged files, lints them, runs `svelte-check` and the related unit/component tests; the full suite runs when package/config files are staged, and CI runs `verify` on `main` and on every pull request. Run repo tools through `pnpm exec <bin>`, not `npx`: the `packageManager` devEngines pin makes `npx` fail. Multiticket runs: worker concurrency, merger serialisation, merge gate, code-review ordering and worktree cleanup are in `docs/verification.md`; timings and tooling trade-offs are there too.

## Definition of done

See `docs/definition-of-done.md`. It includes the responsive mobile-and-desktop requirement, which is recorded there and in `DESIGN.md`, not as an ADR.

## Testing layers

Put each test in the most targeted layer that can express it. No E2E assertion may cover something expressible in a Domain or Component test; if an assertion could live lower, move it down instead of keeping it in E2E.

When an acceptance criterion describes a visible behaviour (movement, drag, playback, scale switch, evaluated answer), the test exercises that behaviour through the public component or domain API — clicking, dragging, rendering or evaluating — rather than only checking prop forwarding or a data attribute.

- **Domain** (`src/lib/domain/*.test.ts`): rules through the public domain API, content catalog validation, scoring and state transitions. Examples: Generators and constraints, Question generation and uniqueness, session draw/restore, first-attempt scoring, Awards, SRS and Review items, Tutorial Step transitions, completion, Favorites and Custom quiz lifecycle, export/import.
- **Component** (`src/**/*.svelte.test.ts`, Vitest + jsdom): UI wiring, labels, local interactions and rendered state. Examples: localized headings and help text, links, breadcrumbs and back targets, Tutorial gates/skip/revisit, quiz feedback/retry/recap/settings, audio-input gating, Custom quiz builder/star/preparation, Settings and Explore wiring, representation and answer controls.
- When browser fidelity matters (focus, hit-testing, pointer capture, layout), follow [browser-fidelity verification](docs/verification.md#browser-fidelity-verification).
- **E2E** (`e2e/*.spec.ts`, Playwright): only browser-only invariants and minimal full-route smokes — PWA offline and service worker, deep URL refresh, real IndexedDB persistence and file download, highlight/scroll and responsive overflow or popover geometry, canvas/Web Audio timing, rendered icons, and a minimal smoke per major flow.
