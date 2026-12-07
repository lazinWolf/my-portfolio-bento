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

This repo started as a clone of the open-source `astro-bento-portfolio` template (by Gianmarco Cavallo, MIT) and is being turned into the owner's own portfolio (branch `redesign`). The original author's works, pages, avatar and analytics IDs have been removed. Keep the original copyright line in `LICENSE`, as MIT requires, and the footer credit link.

Design direction: black/cosmic background, monochrome bone-white ink with one "mood" accent, pixel/lo-fi, low-fps sprite animation, stark negative space, dark-alt motifs (ghost, rose, skull, cassette, candle, moon). Decoration stays out of the centre content. Notes and backlog: `docs/redesign-ideas.md`, `docs/feature-ideas.md`.

Placeholders still to fill are marked `TODO` (grep for it): `src/site-config.ts` (domain, tagline, résumé PDF), `WorksCard.astro`, `AboutMe.astro` stack, `InterestsCard.astro`, and the photo slot (see below). `scripts/setup.mjs` predates the new `site-config.ts` shape; edit the config by hand.

## Architecture

Astro (SSR, `output: "server"`) deployed via the Netlify adapter in edge middleware mode. Most pages opt back into static generation with `export const prerender = true`; only the guestbook pages and `src/pages/api/*` routes run on the server. When adding a page, add `prerender = true` unless it needs per-request data.

- **Content collections** (`src/content.config.ts`): `blog` (RSS schema) and `works` (Markdown project entries, schema defined there). The base directory switches to `src/data/demo/` when `DEMO=true`, which is how the demo site is built from the same repo. Blog/works pages (`src/pages/blog`, `src/pages/works`) and the home grid tile adapt to which collections have entries (Works tile, Blog tile, or a split of both).
- **Site configuration** lives in `src/site-config.ts` (`SITE` object: author, links, location/timezone, visited countries for the travel map, `works.detailPages` / `works.descriptions` flags). `SITE_URL` env var sets Astro's `site` in `astro.config.mjs`.
- **UI islands**: SolidJS (`.tsx`, tsconfig `jsxImportSource: solid-js`). Most interactivity is plain `<script>` in `.astro` components, though.
- **Client navigation**: `BasicLayout.astro` mounts `<ClientRouter />` (view transitions). Client scripts must re-initialize on `astro:page-load` (not `DOMContentLoaded`) and clean up their listeners/animations, as pages swap without reloads.
- **Theming**: colours are CSS variables in `src/style.css` mapped to UnoCSS tokens (`darkslate-50` bone text … `darkslate-700` page black; `primary-*` = the current mood accent). Moods (`mood-blood`, `mood-moon`, `mood-ember`; default bone) are body classes set by `src/lib/appearance.ts` (`MOODS`, `setMood`, `moodchange` event) from localStorage `mood`. Use tokens, never hard-coded colours. Fonts: `font-pixel` (Departure Mono, fontsource) for headings/labels, Satoshi for body. `CosmicBackdrop.astro` is the persisted starfield canvas behind every page.
- **Animation**: `src/lib/motion-gate.ts` (`runWhileVisible`, `prefersReducedMotion`, `observeResize`) gates rAF loops to visible elements and respects reduced motion; reuse it for new animated components. GSAP and Motion are used by playground pieces.
- **Guestbook**: without `TURSO_DATABASE_URL` the page shows an offline state and the API returns 503. Input validation, honeypot/time trap and a best-effort in-memory rate limit live in `src/lib/guestbook-validate.ts`. Drizzle ORM over libSQL/Turso (`src/lib/db.ts`, env `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`). Admin replies are gated by `GUESTBOOK_ADMIN_SECRET` (≥32 chars; declared in the `astro:env` schema) via `src/lib/guestbook-auth.ts` and `/guestbook/login`. Responses are cached with the Netlify cache provider under the `guestbook` tag (`src/lib/guestbook-cache.ts`); API mutations must call `invalidateGuestbook`. The rest of the site builds without these env vars.
- **Location tile**: `LocationCard` + `Globe.tsx` (`focus`/`home`/`arcFrom`/`fps` props). `src/pages/api/visitor.ts` returns the visitor's country-level coordinates from Netlify geo (never city or IP, never stored); in dev Netlify mocks it as (0,0).
- **Playground** (`src/pages/playground/*`, components in `src/components/playground/`): standalone animation experiments, each page wrapping one component, listed in `playground/index.astro`.

## Assets and art (offline, `scripts/`)

- **Sprites**: `src/lib/pixel-sprites.ts` holds original pixel art as string grids (`.` clear, `#` ink, `+` accent, `:` dim) plus `spriteToPath`/`drawSprite`; `<PixelSprite name scale play>` renders them as CSS `steps()` strips (no JS). Add sprites there; `validateSprites()` checks frame sizes.
- **Icons/og-image**: `node scripts/make-icons.mjs [--sprite ghost]` renders favicons, app icons and `public/og-image.png` from a sprite via sharp (Node >= 23.6; it imports the `.ts` modules directly).
- **Photo**: `node scripts/dither-photo.mjs --in <photo>` writes `src/assets/me-dither.png` (1-bit, bone ink); `IntroCard` picks up `me-dither.png` or `me.{jpg,png,webp}` automatically. The local `canvas` build can't draw shapes (fillRect is a no-op), so prefer sharp for new scripts.
- `src/lib/dither.mjs` is a port of `dither-me-this`; after changing it, run `node scripts/verify-dither-port.mjs <image.png>`.
