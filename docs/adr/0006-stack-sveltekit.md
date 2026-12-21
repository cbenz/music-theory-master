# UI stack: SvelteKit for the local-first PWA

The user confirmed SvelteKit as the UI stack. The app is built with SvelteKit 5, TypeScript, and Vite. Because the app is local-first and has no backend, SvelteKit is used in static/SPA mode (no SSR or server routes required); the domain core remains framework-independent.

## Considered options

- **Rust desktop stack such as GPUI / GPUI Kit**: attractive for native feel and CPU-heavy audio, but does not target the mobile PWA surface chosen in ADR 0002. It stays a possible later native client.
- **Plain Vite + Svelte without SvelteKit**: lighter, but loses routing, static adapter and PWA-friendly project conventions that the app needs.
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
