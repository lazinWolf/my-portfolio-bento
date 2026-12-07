# Redesign idea board

Working notes for turning the template into a personal portfolio. Goals: job portfolio, projects, personal brand, a bit about interests, a hub for other URLs. Direction: a moderate rework. These are ideas, not decisions.

## Current direction (owner's call, replaces the concepts below)

**Background and palette:**
- Black or dark cosmic background with sparse cosmic elements.
- Monochrome, with at most one accent colour used sparingly.

**Art and motion:**
- Pixel, indie and retro art, with a lo-fi feel.
- Low-fps sprite animation.
- Dark-alt motifs: skulls, roses, music, ghosts.

**Composition:**
- Stark negative space.
- Content stays in the centre. Decoration lives in the margins and in small details.

**Specific decisions:**
- Use the owner's own photo, with no avatar.
- The globe draws an arc from the visitor's country.
- Rejected: the Raft, curl and "ask me" tiles, and the Blueprint, Phosphor and Turmeric palettes.

## Earlier concepts (rejected)

| | A. "The site is a system" (recommended) | B. "Phosphor terminal" | C. "Turmeric & Ink" |
|---|---|---|---|
| Idea | The bento grid reads like an architecture diagram: tiles are services, with packets flowing between them | Lives in a shell: green phosphor, monospace, CRT scanlines | Writer-engineer: warm off-black, cream text, serif display |
| Palette | Blueprint: ink blue (#0f2447) with a safety-orange accent (#ff7433) | Green-black (#0f1a13) with P1 green (#33dd72) | Plum-black (#1e1824) with turmeric gold (#f2b134) |
| Type | Space Grotesk / IBM Plex Sans / IBM Plex Mono | JetBrains Mono / Geist / Departure Mono | Instrument Serif / Satoshi (kept) / Geist Mono |
| Signature style | `schematic`: dashed chalk outlines, corner tick marks, a 24px grid, dimension labels | `crt`: scanlines, glow, vignette | `riso`: misregistered duotone shadows, paper grain |
| Says | Thinks in systems, specs and trade-offs | Lives in a shell and ships infrastructure | Explains systems clearly, has taste |
| Risk | Least risky | The most expected look for this role | Signals "backend" least |

Contrast was checked for all three. Body text measures between 11.6:1 and 13:1, and the primary accent passes AA in every one. In all three, placeholder text must use `darkslate-300`, not `400`.

## Home layout: "hub-first" (4 columns × 8 rows, fills exactly)

```
c1   c2     c3      c4
[ INTRO 2x3  ][LINKS ][Résumé 1x1]  r1
[            ][ 1x3  ][Globe+time ] r2-3  (1x2)
[ WORKS 2x3  ][About ][Writing    ] r4-6  (1x3 each)
[ SYSTEMS 2x2][Play  ][Guestbook  ] r7
[            ][Now   ][Theme      ] r8
```

On a phone, the order is: intro with the main button, résumé, links, then works.

What changes:
- The timezone and globe tiles merge into one.
- Design works, the separate contacts card and the footer tile are removed.
- Give every tile an explicit `lg:col-start/row-start`. Today the layout only works because of the order tiles appear in the code, and removing one shifts every tile after it.
- Fix the existing `md:col-span-3` bug: on mid-size screens a 2-column grid gets a third column.

Alternatives considered:
- Work-first: puts projects first, but has no links hub.
- Story-first: puts projects too low.

## Signature "systems" tiles (pick 1–2)

| Tile | Size | Honest data | Effort | Wow |
|---|---|---|---|---|
| Raft election: kill a node, watch a new leader get elected | 2x2 | A real toy state machine | M | 5 |
| Terminal `curl`: types a request to the site's real `/api/me.json` | 2x1 | A real endpoint, built from `site-config` | S | 4 |
| Packet route: client → edge → API → queue → DB | 2x1 | Labelled "simulated" | S | 3 |
| Queue and workers: a slider shows backpressure and a dead-letter queue | 2x1 | Labelled "toy queue" | S–M | 4 |
| This site as a system: an SVG diagram of the site's own architecture | 2x1/2x2 | True by construction | S | 3–4 |
| Globe and time: "Based in India, 14:32 IST", with an arc from the visitor | 1x2 | Netlify geo header, labelled as such | M | 4 |
| Ask me: an LLM answers from a fixed bio | 2x2 | Live, so it needs a cost cap and rate limit | M–L | 5 |
| Token stream: a "thinking" shimmer, then token chips | 1x1 | Static sentences | S | 3 |

Rule: show no fake metrics. A made-up uptime or latency number undermines a backend persona.

## What the existing building blocks can become

- `card-grids.ts` ripples: packet pulses along edges between tiles, which would be concept A's connective tissue.
- `Globe.tsx`: needs a `focus` prop (lat/lon plus a marker). Today the view can't be set from outside. Keep the dither reveal.
- `wireframeGlobe.tsx`: a background for the links hub or the location tile. It needs reduced-motion handling and should pause when scrolled off screen.
- `dither.mjs`: works on any image. Use it to dither a photo of you into the site's palette as the new avatar or a static portrait, with no Blender needed. Also usable for build-time OG images.
- `AvatarSprite` / companion: any 6×4 sheet (414×390 cells) or a 13×4 clip atlas drops in. A pixel mascot could replace the original author's likeness.
- `sound.ts`: a CHIME for success and a HEARTBEAT for a health tick. Default sound to off.
- `arrayGlow.tsx`: a health board with one pixel per service.
- `GridTransition`: keep it, but it has no reduced-motion check. Neither do `Pulse`, `PixelHeart` and the kept playground pieces.

## Pages

- `/work` and `/work/[slug]` case studies covering problem, constraints, architecture diagram, decisions and trade-offs, measured results, and what I'd change. Redirect `/works` here.
- `/links`: one-page hub with `rel="me"` and a good OG image.
- `/resume`: HTML version plus a PDF. Link the PDF from the home tile.
- `/now`: job-search status with a last-updated date. Use a separate `/about` for the bio and interests.
- `/blog`: use it as a TIL/notes feed. Aim for 3–5 short real entries before launch.
- `/colophon`: "how this site works". It pairs with the "site as a system" tile.
- `/api/me.json`: makes the curl tile genuine.
- Remove: `/design-works`, `/evolution`, `/travel`.
- Defer: `/uses`.

## What hiring readers look for (research summary)

- Design thinking over polish: APIs, data, auth, deployment and scaling, each with its reasoning.
- Context and trade-offs per project. A missing "why" is the most common weakness.
- Claims they can check: live demos, repos and docs. Expect interview questions about anything you list.
- Résumé and status visible without scrolling.
- Pitfalls: template leftovers, stale dates, a stack list with no context, animation that hurts speed, made-up metrics.
