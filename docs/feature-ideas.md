# Feature ideas

Research basis: indieweb culture ([88x31 buttons](https://indieweb.org/88x31), [webrings](https://github.com/XXIIVV/webring), [slash pages like /now, /uses, /colophon](https://dev.to/ademagic/now-now-now-now-1jp4), [the small-web revival guide](https://indieweb-blog-starter.netlify.app/blog/indieweb-weird-retro-guide)) and pixel craft ([Josh Comeau on sprites and `steps()`](https://www.joshwcomeau.com/animation/sprites/), [a retro portfolio with hidden functional easter eggs](https://contra.com/p/cMsOLPXb-personal-portfolio-site-development), [the Codrops 8-bit portfolio write-up](https://tympanus.net/codrops/2025/12/23/building-a-nostalgic-8-bit-universe-with-modern-tech-a-vibe-coding-journey/)). Pattern: memorable sites reward curiosity with small, real, hand-made details. Rules for all ideas: no fake data, reduced-motion safe, keyboard reachable, no audio by default. Effort S/M/L. Top 5 marked ★.

## A. Signature interactions / easter eggs

**A1 ★ Moon phase that is real.** Moon sprite in a margin shows today's actual phase (computed from date, no API); hover tooltip names it. Fits: moon motif, quiet, honest. Stack: `src/lib/pixel-sprites.ts` plus an 8-frame moon sheet, tiny pure function in `src/lib/`. Effort S. Risk: none. Reduced motion: static, it's already static.

**A2 Konami / "type to summon".** Typing `ghost`, `rose` or `skull` (or Konami) drops that sprite to wander the page at 4 fps. Fits: dark-alt motifs, rewards curiosity. Stack: one global key-buffer listener re-bound on `astro:page-load`; sprites from `pixel-sprites.ts`; loop via `runWhileVisible`. Effort S. Risk: key-listener leaks (clean up on swap). Fallback: sprite appears static for 3s then fades. Also add a visible hint in the footer, for keyboard and touch users.

**A3 Candle you can light.** A candle tile or footer detail: click/Enter lights it; the flame flickers at low fps, the starfield dims slightly while lit; state in `localStorage`. Fits: candle motif, a "mood" without text. Stack: sprite + `appearance.ts` class toggle. Effort S. Fallback: lit/unlit static frames.

**A4 Cursor ghost trail.** Optional, off by default: a faint pixel sparkle trail in the margins only. Stack: small canvas, `runWhileVisible`. Effort S. Risk: clutter; keep to margins. Fallback: disabled.

**A5 ★ Cassette player (opt-in sound).** Music tile is a cassette sprite; pressing play spools reels (steps animation) and plays 8-bit tones from `sound.ts` or a real owned track. Fits: music motif, lo-fi, no audio by default. Stack: `sound.ts` (Web Audio), `AvatarCompanion`-style sprite component. Effort M. Risk: autoplay rules (user gesture only, so fine), audio licensing if using real tracks. Fallback: reels static; controls remain.

## B. Content components that help hiring

**B1 ★ Project "case file" modal/page.** Each work: problem, constraints, design decision, trade-off, what broke, link. Real engineering reasoning, not screenshots. Fits: backend/systems role, replaces the rejected demo tiles with prose. Stack: `works` collection schema in `src/content.config.ts`, `works.detailPages` flag already exists, View Transitions morph from tile (`card-morph.ts`). Effort M. Risk: writing time is the real cost. Fallback: instant swap.

**B2 Honest "status" tile for hiring.** One line: "Open to internships with PPO / full-time, from <date>, India (remote ok)". Owner-edited, with a dated "last updated". Stack: `site-config.ts` field + `Now.astro`. Effort S. Risk: goes stale, so the date is shown.

**B3 Stack with receipts.** Each stack item links to the repo or post that proves it ("Postgres → project X"); unproven items go in a dimmer "learning" row. Stack: `site-config.ts` data, existing stack tile. Effort S. Risk: none; very credible.

**B4 Printable one-page CV from the same data.** `/cv` page built from site-config and works frontmatter, with print CSS, so the PDF never drifts from the site. Stack: prerendered Astro page, `@media print`. Effort M. Fallback: n/a.

**B5 Repo pulse (real GitHub data).** Last 5 public commits/repos fetched at build or via cached API route, labelled with the timestamp. Stack: `src/pages/api/*` with the Netlify cache pattern from `guestbook-cache.ts`. Effort M. Risk: rate limits, so cache and degrade to hidden. No fake fallback data.

## C. Indieweb / hub features

**C1 ★ /now, /uses, /colophon slash pages.** /now (dated, real), /uses (editor, OS, hardware, tools), /colophon (fonts, sprite pipeline, dither tool, how it's built). Colophon doubles as engineering proof. Stack: Markdown pages, prerendered; link from the footer. Effort S. Risk: staleness (show updated date).

**C2 88x31 button wall.** Owner's own 88x31 button (dithered photo or ghost, 2-frame) plus a "grab my button" copy snippet, and a footer shelf of friends' buttons. Stack: `scripts/dither-photo.mjs` output, `StyleGlyph`/sprites. Effort S. Fallback: static first frame.

**C3 Webring / blogroll membership.** Join a small hand-curated ring (e.g. one of the many on GitHub) or make `/links` a blogroll of people the owner reads. Stack: data file + footer prev/next widget. Effort S. Risk: depends on ring admins; a blogroll has none.

**C4 Guestbook upgrades: sprite stickers.** Visitors pick a pixel sticker (ghost, rose, skull) beside their message; optional "signed from <country>" using the already-built visitor endpoint (`api/visitor.ts`). Stack: existing Turso schema plus an enum column, `guestbook-validate.ts` allowlist. Effort M. Risk: moderation (admin replies exist). Do not store IPs.

**C5 Real RSS + "follow" corner.** RSS already exists; make it visible with a pixel RSS icon and a `/feeds` or `/follow` explanation. Effort S.

## D. Reusable systems (owner extends later)

**D1 ★ Sprite and effect registry.** One manifest (`name → sheet, frame size, fps, frames, anchor`) feeding a single `<Sprite name="ghost">` component using CSS `steps()` and a canvas fallback; reduced-motion shows frame 0. Everything in A and C uses it. Stack: formalise `src/lib/pixel-sprites.ts`, add `src/components/Sprite.astro`, reuse `motion-gate.ts`. Effort M. Risk: over-engineering, so keep the manifest a plain object.

**D2 Mood/theme packs.** A pack is `{id, accent, starfield params, sprite set, optional sound}` registered in one file; the mood picker lists registered packs. Owner adds a pack by adding one object plus CSS variables. Stack: `appearance.ts`, `src/style.css` variables, UnoCSS tokens. Effort M. Risk: contrast, so assert AA in a check script.

**D3 Seasonal/date events.** A date-rule table (Diwali diyas as candles, Halloween ghosts, full moon, owner's birthday, new year) that swaps sprite sets or adds one margin detail. Stack: pure `getActiveEvents(date)` in `src/lib`, evaluated client-side on `astro:page-load`; uses D1/D2. Effort M. Risk: timezone edge cases (use visitor-local date). Fallback: static decoration only.

**D4 Dither-everything pipeline.** Generalise `scripts/dither-photo.mjs` to a build-time Astro step so any image in works/blog is 1-bit dithered on request (`?dither`). Stack: `src/lib/dither.mjs`. Effort M. Risk: build time; cache outputs.

## Recommended sequence
1. D1 sprite registry (unblocks most others).
2. C1 slash pages + B2 status line (cheap, hiring value now).
3. B1 case files for the best 2–3 works (the biggest hiring win; start writing early).
4. A1 moon, A2 summon, A3 candle (fast signature touches using D1).
5. D2 mood packs, then A5 cassette, then C4 and D3.
Skip or defer: A4, B5, D4 until the basics ship.
