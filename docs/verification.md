# Verification loop timings

Measured on the development machine (4 vCPUs, Node 26.15, pnpm 12.29) in the
`follow-ups` worktree with `node_modules` already installed.

## Before

| Command | Wall time | Notes |
| --- | ---: | --- |
| `pnpm check` | 25.0 s | Paraglide compile + SvelteKit sync + svelte-check |
| `pnpm lint` | 91.4 s | Prettier 9.7 s + ESLint 78.3 s (no cache) |
| `pnpm test` | 23.9 s | 262 tests, first Vite run |
| `pnpm build` | 18.6 s | static SPA build |
| `pnpm test:e2e` | 124.0 s | includes `pnpm build` (18.6 s) + Playwright 105 s, 55 tests |
| `pnpm verify` | ~264 s | check + lint + test + e2e, run by the pre-commit hook on every commit |

`verify` runs `build` once (inside `test:e2e`); the build was only repeated
because the old pre-commit hook ran the whole `verify` on every commit.

## Changes

- `pnpm lint` uses Prettier and ESLint caches (`--cache`), plus
  `eslint --concurrency=auto`. Warm lint drops to 2.7 s (Prettier 1.3 s, ESLint
  1.6 s). The first run after a config change is still ~76 s because typed
  ESLint has to rebuild its cache.
- Pre-commit runs `check + lint + test` (~37 s warm). There is no pre-push
  hook: `pnpm verify` stays an explicit pre-merge command and runs in CI, so
  pushing commits one by one does not pay the full e2e suite each time.
- Playwright derives its preview port from `process.cwd()` and uses the same
  port for `baseURL` and `vite preview`, so parallel worktrees cannot reuse
  each other's server.
- CI (`verify.yml`) runs on every pull request and on pushes to `main` (no
  longer on `v1-integration`). Local hooks do not wait for CI.

Warm timings after the cache and hook changes: `check` 22.7 s, `lint` 2.7 s,
`build` 18.6 s. The test suite is now split across layers: 263 domain
assertions plus 22 Svelte component tests (Vitest + jsdom + Testing Library)
run in ~39 s, and 15 Playwright e2e tests run in ~36–41 s (61 s including the
build), down from 55 tests in 105 s. Full `pnpm verify` now takes 117 s.

## Rust tooling (OXC/Biome) and alternative browsers

- **Prettier/ESLint**: cached lint is already 2.7 s per loop. Prettier cold is
  9.3 s; ESLint cold is 67–78 s, and the cold path is dominated by typed
  `typescript-eslint` rules plus Svelte rules. Biome has no full equivalent of
  the typed TypeScript rules or the Svelte/Tailwind Prettier plugins, so
  switching would trade a rare ~70 s cold lint for lost rule coverage and a
  risky rewrite of `eslint.config.js`. Not changed.
- **Playwright Chromium**: e2e was reduced from 55 tests (~101–105 s) to 15
  tests (~41 s). The remaining tests cover what the domain and component layers
  cannot express: PWA offline and service worker, deep URL refresh, real
  IndexedDB persistence and file download, responsive layout and pointer
  geometry, canvas/Web Audio timing, rendered icons, and a few full-route smoke
  flows. The slowest kept flows (tutorial 18.9 s, tapping 9.1 s) wait on app
  behaviour (Web Audio, timers, IndexedDB and UI state), not browser startup.
  `agent-browser` is an automation CLI layered on Chromium/Playwright, so it
  does not make this suite faster. Lightpanda cannot run the suite unchanged:
  it lacks full Web Audio, IndexedDB and service-worker support, which the app
  and its regression tests rely on. Keep Playwright Chromium.
