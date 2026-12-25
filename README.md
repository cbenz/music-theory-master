# Music Theory Master

Learn music in practice, from the physics of sound through ear, voice, notation, chords and harmony. The app is a free, multilingual (FR/EN), local-first progressive web app with no backend and no online account.

## Stack

- SvelteKit 5 + Svelte 5 runes + TypeScript strict, built as a static SPA with `adapter-static` and the Vercel SPA rewrite in `vercel.json`.
- Tailwind CSS 4 and shadcn-svelte components (bits-ui). See `components.json`.
- UI component sourcing: use `shadcn-svelte` first, then `shadcn-svelte-extras`, then a shadcn-svelte community registry before writing a component by hand. See `AGENTS.md`.
- Paraglide JS (Inlang) with FR/EN messages in `messages/`, locale stored in `localStorage`, and English URLs without a locale prefix.
- `@vite-pwa/sveltekit` for the installable manifest, precache and offline service worker.
- Pure, framework-independent domain core in `src/lib/domain/`, with a persistence port and IndexedDB adapter in `src/lib/persistence/`.
- Vitest for domain-core tests through the public domain API, plus ESLint, Prettier and `svelte-check`.

## Development

```sh
pnpm install
pnpm test          # domain-core tests (Vitest)
pnpm check         # Paraglide compile + SvelteKit sync + svelte-check
pnpm lint          # Prettier check + ESLint
pnpm build         # static SPA build in build/
pnpm preview       # preview the production build
pnpm verify        # check + lint + unit tests + build + e2e
```

See [`docs/verification.md`](./docs/verification.md) for the verification timings and [`docs/deployment.md`](./docs/deployment.md) for Vercel previews.

Deep English URLs such as `/topics/sound-acoustics` and `/explore/explore-frequency` resolve to the SPA fallback page in production and after a refresh.

## Licensing

Music Theory Master is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. See [`LICENSE`](./LICENSE) and [`NOTICE`](./NOTICE).
