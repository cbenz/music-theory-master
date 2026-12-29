# Verification

`pnpm verify` is the full gate: `check` (Paraglide compile, SvelteKit sync,
`svelte-check`), `lint` (Prettier + ESLint + the vocabulary guard), unit and
component tests, the static build and Playwright E2E. CI runs it on `main` and
on every pull request.

## Local loop

- Pre-commit auto-formats staged files, lints them, runs the vocabulary guard
  and `svelte-check` (recompiling Paraglide and syncing SvelteKit only when
  their inputs change), then runs the unit/component tests related to the
  staged files. The full test suite runs when package/config files are staged,
  and always in CI and `pnpm verify`. It is the fast guardrail for everyday
  commits.
- Pre-push has no hook: `pnpm verify` stays an explicit pre-merge command so
  pushing commits one by one does not pay the E2E suite each time.
- `pnpm lint` uses Prettier and ESLint caches (`--cache`), plus
  `eslint --concurrency=auto`. The first run in a fresh worktree or after a
  config change is cold; later runs reuse the cache.
- Preview ports derive from `process.cwd()`, so separate worktrees do not share
  a Playwright preview server.
- Vitest is capped at `maxWorkers: 2` so one run does not saturate the
  4-vCPU development machine when another worktree is testing.
- Multiticket implementation runs should keep at most 2 implementer workers
  active at once on this machine; additional workers wait. Beyond that, test
  and E2E wall time inflates and timeouts become flaky (the component projects
  keep a 10 s timeout for load spikes).

## Browser-fidelity verification

jsdom has no layout, hit testing, pointer capture or browser focus-on-click
sequence: `fireEvent.click` does not focus a button, pointer events do not hit
an element by geometry, and `getBoundingClientRect` returns zeros unless a test
stubs it. A component test can therefore stay green while the same gesture
fails in a real browser.

Reproduce a bug reported in the browser in a browser first. The Orca browser tab
is already open on the bench; use it to read `document.activeElement`, inspect
`data-*` attributes or send real key presses before changing code or tests.
When a component test clicks a control and then exercises a keyboard shortcut,
use `@testing-library/user-event` and assert `document.activeElement` instead of
forcing focus on the container by hand. For focus and re-render lifecycles that
jsdom cannot model, keep one minimal Playwright test in `e2e/` rather than more
stubbed component assertions.

## Multiticket implementation runs

- Run `pnpm check && pnpm lint && pnpm test` at each ticket merge into the
  integration branch; keep the full `pnpm verify` for the integration branch
  before review and final merge.
- Only one merger worker runs in the integration worktree at a time. Queue
  ticket merges until the previous merger has reported and pushed.
- Mechanical rules (localization source guards, catalog parity, formatting,
  types, tests, avoided vocabulary) run through automated checks. Keep code
  review for judgement calls: cross-file consistency, duplication, spec
  behaviour.
- Code-review findings are merged back to the integration branch before any
  ticket is closed, and the review-fix merge runs the full `pnpm verify`
  before tickets are closed.
- Never bypass pre-commit with `--no-verify`. If the related-test hook times
  out under parallel load, run the affected tests explicitly and still pass
  `pnpm verify` before handoff.
- After the review and fix workers report, remove their worktrees with
  `orca worktree rm --worktree path:<path> --force --delete-branch`; the
  integration worktree stays until the merge into `main`.

## Tooling decisions

- Prettier/ESLint stay: cached lint is fast, and Biome has no full equivalent of
  the typed TypeScript rules or the Svelte/Tailwind Prettier plugins.
- Playwright Chromium stays: the remaining E2E suite covers only browser
  capabilities the domain and component layers cannot express (PWA/offline,
  deep URL refresh, real IndexedDB and download, responsive geometry,
  canvas/Web Audio timing, rendered icons, minimal full-route smoke flows).
  Lightpanda lacks Web Audio, IndexedDB and service-worker support. Keep
  `agent-browser`/Playwright as the browser path.
- The vocabulary guard (`scripts/check-vocabulary.mjs`, run by `pnpm lint`)
  rejects new `playground` vocabulary from the avoided term in `GLOSSARY.md`,
  with an explicit allowlist for the legacy `NotePlayground` and
  `tutorial_playground_*` debt.
- Test counts and timings belong to the run, not to this document; read them
  from `pnpm verify` output or CI.
