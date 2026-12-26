# Verification

`pnpm verify` is the full gate: `check` (Paraglide compile, SvelteKit sync,
`svelte-check`), `lint` (Prettier + ESLint), unit and component tests, the static
build and Playwright E2E. CI runs it on `main` and on every pull request.

## Local loop

- Pre-commit runs `check`, `lint` and the unit/component tests. It is the fast
  guardrail for everyday commits.
- Pre-push has no hook: `pnpm verify` stays an explicit pre-merge command so
  pushing commits one by one does not pay the E2E suite each time.
- `pnpm lint` uses Prettier and ESLint caches (`--cache`), plus
  `eslint --concurrency=auto`. The first run in a fresh worktree or after a
  config change is cold; later runs reuse the cache.
- Preview ports derive from `process.cwd()`, so separate worktrees do not share
  a Playwright preview server.
- Commands are meant to run one at a time on this development machine. Several
  worktrees running `pnpm verify` or the pre-commit tests concurrently contend
  for the same few CPUs and inflate wall time and test timeouts.

## Multiticket implementation runs

- Run `pnpm check && pnpm lint && pnpm test` at each ticket merge into the
  integration branch; keep the full `pnpm verify` for the integration branch
  before review and final merge.
- Mechanical rules (localization source guards, catalog parity, formatting,
  types, tests) run through automated checks. Keep code review for judgement
  calls: cross-file consistency, duplication, spec behaviour.
- Code-review findings are merged back to the integration branch before any
  ticket is closed.

## Tooling decisions

- Prettier/ESLint stay: cached lint is fast, and Biome has no full equivalent of
  the typed TypeScript rules or the Svelte/Tailwind Prettier plugins.
- Playwright Chromium stays: the remaining E2E suite covers only browser
  capabilities the domain and component layers cannot express (PWA/offline,
  deep URL refresh, real IndexedDB and download, responsive geometry,
  canvas/Web Audio timing, rendered icons, minimal full-route smoke flows).
  Lightpanda lacks Web Audio, IndexedDB and service-worker support. Keep
  `agent-browser`/Playwright as the browser path.
- Test counts and timings belong to the run, not to this document; read them
  from `pnpm verify` output or CI.
