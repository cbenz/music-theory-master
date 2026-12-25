## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### UI components

Before introducing any new UI component, check whether `shadcn-svelte` or `shadcn-svelte-extras` already provides it. Use or adapt the existing component instead of rewriting it by hand. If neither has it, look for a shadcn-svelte community registry component before building one.
