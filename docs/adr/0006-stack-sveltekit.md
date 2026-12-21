# UI stack: SvelteKit for the local-first PWA

The user confirmed SvelteKit as the UI stack. The app is built with SvelteKit 5, TypeScript, and Vite. Because the app is local-first and has no backend, SvelteKit is used in static/SPA mode (no SSR or server routes required); the domain core remains framework-independent.

## Considered options

- **Rust desktop stack such as GPUI / GPUI Kit**: attractive for native feel and CPU-heavy audio, but does not target the mobile PWA surface chosen in ADR 0002. It stays a possible later native client.
- **Native Shell (nsh.dev)**: Apache-2.0, TSX on a Rust engine, packages native iOS/Android/desktop plus a web Wasm runtime. Rejected for v1 because its web target is a static site with the NSH runtime rather than SvelteKit routing/PWA conventions, its JSX is its own component model (no Svelte components, no arbitrary DOM/sheet-music libraries), the runtime is young (0.8.x), and the app's clean-URL routing, i18n and offline/service-worker behaviour are not documented as first-class. Worth reconsidering only if a native mobile client becomes the primary target and the domain core stays portable.
- **GPUI Shell (gpui-kit.com/shell)**: JavaScript Views on QuickJS inside a Rust GPUI desktop app, no DOM/HTML/CSS/WebView, desktop (macOS/Windows/Linux) only and M0 experimental. Rejected for v1: it cannot serve the PWA/mobile web surface and cannot reuse SvelteKit or browser sheet-music libraries.
- **Plain Vite + Svelte without SvelteKit**: lighter, but loses the file-based router and static adapter that give clean URLs and PWA-friendly project conventions. For clean URLs, SvelteKit's static adapter with SPA fallback (or explicit client-side router) is kept.
- **React/Next.js**: larger ecosystem, but the user is most productive in Svelte and the legacy prototypes (`music-theory-assistant`, `music-theory-explorer`, `ear-pro-2000`) are already SvelteKit 5 + TypeScript + Tonal + sheet-music libraries.

## Trade-offs accepted

- SvelteKit's SSR/server features are unused; browser-only APIs (audio, microphone, DOM sheet-music libraries) must be guarded on the client.
- Svelte 5 runes and the Svelte ecosystem are younger than React's; some libraries lag behind, and shadcn-svelte has fewer components than shadcn/ui.
- Interactive sheet-music libraries (OSMD, VexFlow, abcjs) manipulate SVG imperatively, outside Svelte reactivity; that cost was already measured in the legacy spike.
- If a native client is needed later, the Svelte code will not be reusable as-is; the framework-independent domain core is what carries over.

## Consequences

- The walking-skeleton ticket no longer chooses a stack; it builds on SvelteKit in static SPA mode.
- Real-time audio/pitch detection, when it arrives, uses Web Audio / WebAssembly in the browser; Node.js is not a runtime constraint.
- Tests use the tooling around SvelteKit/Vite (unit tests through the domain core seam, component tests later).
