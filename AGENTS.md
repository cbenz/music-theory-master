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
