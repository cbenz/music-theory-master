## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### UI components

Before introducing any new UI component, check whether `shadcn-svelte` or `shadcn-svelte-extras` already provides it. Use or adapt the existing component instead of rewriting it by hand. If neither has it, look for a shadcn-svelte community registry component before building one.

## Localization

A component or content piece is never finished without its localization keys. Every user-visible string — labels, titles, placeholders, aria-labels, hints, option texts, error messages — goes through Paraglide with the same key in both `messages/en.json` and `messages/fr.json`; never hardcode visible English or French text in a component. Content questions, hints and options carry `messageKey` values instead of literal text. `src/lib/i18n/content-localization.test.ts` checks content keys and EN/FR catalog parity, so a feature without its translations fails the test suite.

## Verification

`pnpm verify` is the full gate (check, lint, unit and component tests, build, e2e). Pre-commit runs `check + lint + test`; CI runs `verify` on `main` and on every pull request. Timings and tooling trade-offs are documented in `docs/verification.md`.

## Definition of done

See `docs/definition-of-done.md`. It includes the responsive mobile-and-desktop requirement, which is recorded there and in `DESIGN.md`, not as an ADR.

## Testing layers

Put each test in the most targeted layer that can express it:

- **Domain** (`src/lib/domain/*.test.ts`): rules, content catalog validation, scoring and state transitions.
- **Component** (`src/**/*.svelte.test.ts`, Vitest + jsdom): UI wiring, labels, local interactions and rendered state.
- **E2E** (`e2e/*.spec.ts`, Playwright): only what cannot be expressed above — PWA offline and service worker, deep URL refresh, real IndexedDB persistence and file download, responsive layout and pointer geometry, canvas/Web Audio timing, and a minimal set of full-route smoke flows. Do not add an e2e test for content, translations, pure logic or component state that a domain or component test can cover.
