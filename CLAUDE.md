# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm** (Node version in `.nvmrc`).

```bash
pnpm dev          # dev server at http://localhost:4321
pnpm dev:demo     # dev server with DEMO=true (reads content from src/data/demo/)
pnpm build        # production build (Netlify adapter, output in dist/)
pnpm preview      # preview the production build
pnpm check        # type-check (astro check) — the closest thing to a test suite
pnpm eslint       # lint src/**/*.{js,astro}
pnpm format       # prettier over src/
pnpm site-setup   # interactive personalization: rewrites src/site-config.ts and SITE_URL in .env
```

There is no test runner. Verify changes with `pnpm check`, `pnpm eslint`, and `pnpm build`. The Husky pre-commit hook runs `lint-staged` (`eslint --fix` on staged `src/**/*.{js,astro}`).

## Project context

This repo started as a clone of the open-source `astro-bento-portfolio` template (by Gianmarco Cavallo, MIT) and is being turned into the owner's own portfolio. Content that still belongs to the original author should be replaced, not extended:

- `src/site-config.ts` (name, links, location, visited countries); `pnpm site-setup` covers most of this
- `src/data/works/*.md` and `src/assets/works/`: the original author's projects
- Hard-coded name in `public/site.webmanifest`, the `apple-mobile-web-app-title` meta in `src/layouts/BasicLayout.astro`, and `scripts/make-icons.mjs`
- Default `site` URL fallback in `astro.config.mjs`
- Analytics in `BasicLayout.astro`: Umami (`UMAMI_WEBSITE_ID`) and Ahrefs (`AHREFS_ANALYTICS_KEY`), both read from env vars
- Avatar spritesheets/favicons in `public/` (see the pipeline below), `.github/FUNDING.yml`, `README.md`, and pages about the original site's history (`src/pages/evolution.astro`, `src/assets/evolution/`)

Keep the original copyright line in `LICENSE`, as MIT requires; the owner can add their own line next to it.

## Architecture

Astro (SSR, `output: "server"`) deployed via the Netlify adapter in edge middleware mode. Most pages opt back into static generation with `export const prerender = true`; only the guestbook pages and `src/pages/api/*` routes run on the server. When adding a page, add `prerender = true` unless it needs per-request data.

- **Content collections** (`src/content.config.ts`): `blog` (RSS schema) and `works` (Markdown project entries, schema defined there). The base directory switches to `src/data/demo/` when `DEMO=true`, which is how the demo site is built from the same repo. Blog/works pages (`src/pages/blog`, `src/pages/works`) and the home grid tile adapt to which collections have entries (Works tile, Blog tile, or a split of both).
- **Site configuration** lives in `src/site-config.ts` (`SITE` object: author, links, location/timezone, visited countries for the travel map, `works.detailPages` / `works.descriptions` flags). `SITE_URL` env var sets Astro's `site` in `astro.config.mjs`.
- **UI islands**: SolidJS (`.tsx`, tsconfig `jsxImportSource: solid-js`) and Svelte (`.svelte`) — both integrations are enabled. Most interactivity is plain `<script>` in `.astro` components, though.
- **Client navigation**: `BasicLayout.astro` mounts `<ClientRouter />` (view transitions). Client scripts must re-initialize on `astro:page-load` (not `DOMContentLoaded`) and clean up their listeners/animations, as pages swap without reloads.
- **Appearance/theming**: `src/lib/appearance.ts` applies theme and style classes (`style-glass`, `style-sharp`, `style-neon`, plus avatar color themes from `src/lib/avatar-sprite.mjs`) to `<body>` from `localStorage`. Colors in `uno.config.ts` (`darkslate-*`, `primary-*`) map to CSS variables, so themes work by redefining those variables in `src/style.css` — use the UnoCSS tokens, not hard-coded colors.
- **Animation**: `src/lib/motion-gate.ts` (`runWhileVisible`, `prefersReducedMotion`, `observeResize`) gates rAF loops to visible elements and respects reduced motion; reuse it for new animated components. GSAP, Motion, Lenis and Rive (`.riv` assets in `src/riveAnimations/`, enabled via `vite.assetsInclude`) are all in use.
- **Guestbook**: Drizzle ORM over libSQL/Turso (`src/lib/db.ts`, env `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`). Admin replies are gated by `GUESTBOOK_ADMIN_SECRET` (≥32 chars; declared in the `astro:env` schema) via `src/lib/guestbook-auth.ts` and `/guestbook/login`. Responses are cached with the Netlify cache provider under the `guestbook` tag (`src/lib/guestbook-cache.ts`); API mutations must call `invalidateGuestbook`. The rest of the site builds without these env vars.
- **Playground** (`src/pages/playground/*`, components in `src/components/playground/`): standalone animation experiments, each page wrapping one component, listed in `playground/index.astro`.

## Avatar asset pipeline (offline, `scripts/`)

The dithered pixel avatar spritesheets in `public/` are generated, not hand-made:

1. `blender --background <file.blend> --python scripts/render-turntable.py` renders turntable PNG frames (configured via `TT_*` env vars).
2. `node scripts/dither-avatar.mjs --in <frames-dir>` dithers frames into per-theme spritesheets using `src/lib/dither.mjs` and the palettes in `src/lib/avatar-palettes.mjs`.
3. `node scripts/make-icons.mjs --in <frames-dir>` builds favicons/manifest icons (needs a frame rendered at `TT_SIZE=1536`).

`src/lib/dither.mjs` is a port of `dither-me-this`; after changing it, run `node scripts/verify-dither-port.mjs <frame.png>` to confirm the output still matches the library.
