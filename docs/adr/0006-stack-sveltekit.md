# Stack: SvelteKit local-first PWA

The stack is SvelteKit 5 + TypeScript + Vite, built as a static SPA (`adapter-static`, `ssr = false`, SPA fallback) and deployed as a static site on Vercel with a rewrite of deep paths to the fallback page. No server routes or Vercel functions in v1.

The domain core stays pure TypeScript, framework-independent, and is the single testing seam.

## UI and state

- Tailwind CSS 4 + shadcn-svelte primitives (bits-ui): use an existing design system rather than inventing one.
- Svelte 5 runes and `.svelte.ts` classes for screen state; no XState/Redux or state-machine library in v1 (`runed` or the user's `ts-statemachine` may be revisited later if a Quiz session or Tutorial justifies it).
- i18n: Paraglide JS (Inlang ecosystem, official Svelte CLI add-on), FR/EN messages compiled at build time, locale stored in `localStorage`, no locale prefix in URLs (URLs stay English). Locale switch reloads the document.
- PWA: `@vite-pwa/sveltekit` for manifest, precache and service-worker updates; if it is incompatible with the installed Vite/SvelteKit version, fall back to a minimal hand-written service worker.
- Tooling: pnpm, TypeScript strict, Vitest for the domain core, Playwright later for e2e flows, ESLint + Prettier + `svelte-check`. Biome and Oxc were rejected for now: Biome's Svelte support is experimental opt-in (Svelte 5 only) and Oxc has partial Svelte linting with no template linting yet; re-evaluate when Biome stabilizes Svelte.

## Content, notation, audio, storage

- Sheet music: VexFlow 5 behind the Representation adapter, using `note.getSVGElement()` for per-note interactivity; local type stubs where `svelte-check` needs them. abcjs, OSMD and Verovio were compared in the legacy spike; VexFlow is the better fit for an interactive app.
- Music theory: Tonal 6 hidden behind the domain core; custom modules on top for spelling, enharmonics, degrees, inversions and harmony where Tonal is incomplete. Tonal types are never exposed to the UI.
- Audio: `smplr` for sampled piano notes/chords + native Web Audio API for oscillators, interference and analysis. Tone.js is deferred until complex rhythm scheduling needs it.
- Persistence: one versioned JSON document in IndexedDB behind a small adapter, with JSON file export/import. `localStorage` is too limited/synchronous; OPFS adds worker complexity for this volume. A hosted backend (Supabase, InstantDB or similar) is deferred until accounts/sync exist.

## Considered options

- **Rust desktop stack such as GPUI / GPUI Kit**: attractive for native feel and CPU-heavy audio, but does not target the mobile PWA surface chosen in ADR 0002. It stays a possible later native client.
- **Native Shell (nsh.dev)**: Apache-2.0, TSX on a Rust engine, packages native iOS/Android/desktop plus a web Wasm runtime. Rejected for v1 because its web target is a static site with the NSH runtime rather than SvelteKit routing/PWA conventions, its JSX is its own component model (no Svelte components, no arbitrary DOM/sheet-music libraries), the runtime is young (0.8.x), and clean-URL routing, i18n and offline/service-worker behavior are not documented as first-class. Worth reconsidering only if native mobile becomes the primary target and the domain core stays portable.
- **GPUI Shell (gpui-kit.com/shell)**: JavaScript Views on QuickJS inside a Rust GPUI desktop app, no DOM/HTML/CSS/WebView, desktop only (macOS/Windows/Linux) and M0 experimental. Rejected for v1: it cannot serve the PWA/mobile web surface and cannot reuse SvelteKit or browser sheet-music libraries.
- **Plain Vite + Svelte without SvelteKit**: lighter, but loses the file-based router and static adapter that give clean URLs and PWA-friendly project conventions. Clean URLs are a requirement, so SvelteKit is kept.
- **abcjs for sheet music**: lightest and simplest per-note mapping, but its per-note interactivity is a DOM class/delegation workaround rather than an official API. VexFlow's explicit note API is a better fit; abcjs stays a possible adapter fallback.
- **Biome / Oxc instead of ESLint + Prettier**: not idiomatic with Svelte yet (experimental/partial support); deferred.

## Consequences

- Node.js is not a runtime constraint for audio; real-time pitch detection later will use Web Audio / WebAssembly in the browser.
- If a native client is built later, the SvelteKit UI will not be reusable as-is; the pure domain core is what carries over.
- The walking-skeleton ticket builds on this stack and does not choose one.
