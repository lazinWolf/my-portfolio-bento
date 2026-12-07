# Hub plan: from showroom to home

The template was a **showroom**: one grid of visual work by a frontend designer, with every page a dead end back to `/`.
This site is a **home**: a front door with a fast "hire me" lane, plus rooms for the whole person (work, story, interests, writing, links), all kept alive by small, dated updates.

Owner: final-year BTech CSE, backend / systems / AI, looking for internships with PPO or full-time roles. Visual direction is fixed (see `redesign-ideas.md`). This doc is about structure, content and ownership.

## Principles

1. **10-second lane.** Within 10 seconds of landing, a recruiter can see role, availability, résumé, 3 projects and contact, on every page, not just home.
2. **Proof over claims.** Every skill, project or achievement links to evidence: repo, demo, write-up, certificate, PR.
3. **Whole person, clearly labelled.** Interests live in their own rooms ("Beyond code") off the hiring path, but one click away. They're conversation hooks, not filler.
4. **Small, dated and alive.** Lots of small, dated entries beat a few big ones. Show "last updated" everywhere. Hide anything that's empty or stale; never show fake data.
5. **One source of truth.** Content lives once (Markdown and data files) and feeds the tiles, pages, RSS and résumé.
6. **The site is itself a project.** Changelog, colophon and public source turn the site into backend proof.

## Tone: slightly raw, personal, but intentional

Raw is in the content and the seams. Intentional is in the system. Every raw mark follows a rule, so the result reads as a choice, not as unfinished.

**Raw / personal (what it shows)**
- **First person, plain, specific.** "I wrote a rate limiter because our bot kept getting banned", not "passionate about scalable systems". Lowercase labels are fine.
- **Dates and states everywhere.** `planted 2026-11 · tended 2026-12-07`, `status: wip`, `last updated`. Showing unfinished work honestly is the point.
- **Visible seams.** A "what broke" and "what I'd change" section in every case file, strikethrough edits where you changed your mind (~~frontend~~ backend), a changelog, a "view source" link, a footer line saying the site is never finished.
- **Marginalia.** Small dim pixel-font notes and arrows in the page margins ("← built at 3am", "v2 of this, v1 was worse"), like annotations in a notebook. Margins only, never over content.
- **Real artefacts.** A dithered photo of you, screenshots of actual terminals or diagrams, hand-drawn sprites (yours, from the sprite editor), whiteboard-style architecture sketches as 1-bit images.
- **Stamps.** Pixel "rubber stamps" for state: `SHIPPED`, `WIP`, `ABANDONED`, `HACKATHON`, `48H`. Slightly rotated, always the dim colour or the mood accent.

**Intentional (the rules that hold it together)**
- **One grid, one spacing scale** (4/8px), two typefaces (Departure Mono for labels and headings, Satoshi for body), one accent at a time.
- **Not everything is a card.** The all-cards bento is the template's signature. About half the home tiles drop the card frame and become bare text on black, with stark negative space. Cards are reserved for things you can click into.
- **Raw marks budget:** at most one marginal note, one stamp and one animated sprite per screen.
- **Hierarchy stays strict.** The hire lane (name, status, résumé, work, contact) is never decorated, rotated or annotated.
- **Consistent metadata format** (`yyyy-mm-dd`, `·` separators, the same order everywhere), so raw information still looks designed.
- **Motion stays slow and small.** Low-fps sprites, no hover lifts or parallax, reduced motion respected.

## Map (rooms)

| Room | Path | What it holds | Status |
|---|---|---|---|
| Front door | `/` | Bento grid: intro + status, hire lane, doors to every room | exists, re-point tiles |
| Work | `/work`, `/work/[slug]` | Case files: projects, hackathons, OSS, research, internships | rework `works` |
| About | `/about` | Story, timeline (education → internships → now), values, "paths" | new |
| Beyond code | `/beyond`, `/beyond/[slug]` | One shelf per interest (music, books, films, art, sport, …) | new |
| Log | `/log` | Everything stream: notes/TIL, blog posts, Medium posts, project updates, site changes; filter by type | new (blog folds in) |
| Now | `/now` (+ archive) | What I'm doing this month, dated | new |
| Links | `/links` | Grouped hub with `rel="me"`: Hire / Build / Code profiles / Writing / Elsewhere / Beyond | new (tile exists) |
| Uses | `/uses` | Editor, OS, terminal, hardware, homelab, defaults | new |
| Colophon | `/colophon` | How the site is built: stack, sprite pipeline, dither, data loaders, deploys | new |
| Changelog | `/changelog` | Site changes, generated from git log at build time | new |
| Résumé | `/resume` + `/resume.pdf` | HTML CV built from the same data, with print CSS | new |
| Lab | `/playground` | Experiments, your own sprites and effects | exists |
| Guestbook | `/guestbook` | As is (needs Turso) | exists |

Later or optional slash pages: `/ideas` or `/someday` (things I want to build or learn), `/canon` (what shaped me), `/library` + `/antilibrary`, `/ai` (how I use AI), `/verify`.

## Navigation

Today there's no nav: home is the only map. A hub needs:

- **Persistent top bar on inner pages**: `Dividh Vijay` (home) · Work · About · Beyond · Log · **Résumé ↓**. Pixel font, one line, collapses to a menu on mobile. The hire lane in one row.
- **Constellation map** (`/map`, also the 404 page): each room is a star and its sub-pages orbit it, drawn in the existing starfield style. Signature, on-theme, and genuinely useful as a sitemap.
- **Command palette** (Ctrl/⌘+K, optional): fuzzy-jump to any page, project or note. Cheap, and feels right for an engineer's site.
- Footer: links, RSS, colophon, changelog, source.

## Content model (`src/content.config.ts`)

| Collection | Shape | Feeds |
|---|---|---|
| `work` (replaces `works`) | `kind: project / hackathon / oss / research / internship / coursework`, `status: shipped / wip / archived`, `period`, `role`, `team`, `stack[]`, `links {repo, demo, writeup, video, paper}`, `outcome` (one honest line), `featured`, `order`. Body = case file: problem → constraints → design → trade-offs → what broke → what I'd change | Work tile, /work, résumé, log |
| `notes` | `type: til / note / update`, `stage: seedling / budding / evergreen`, `planted`, `tended`, `tags[]` | Log, Writing tile, RSS |
| `blog` | Existing long-form posts | Log, RSS |
| `timeline` (YAML data) | `date`, `kind: education / internship / hackathon / award / club / talk / cert`, `title`, `org`, `link` | About, résumé, "proof" strip |
| `now` | Dated Markdown; the latest is /now, the rest is the archive | Now tile, /now |
| `shelves` | One file per interest: `title`, `sprite`, `blurb`, `layout: list / gallery / log / essay`, `order`, `items[]` (or Markdown body) | Beyond tile, /beyond |
| `medium` (loader) | Medium RSS → title, date, url, excerpt | Log, Writing tile (external entries) |
| `github` (loader) | Pinned repos, languages, recent activity, contribution calendar | Activity tile, /work extras |

All loaders follow the same rule: fetch before `store.clear()`, keep the last good data on failure, never throw, and hide when empty. `DEMO=true` reads fixtures.

## Front door (home grid), re-pointed

Same 4×8 grid; mostly retargeting existing tiles:

- **Intro**: name, role, one-line **status** ("Final-year CSE · open to SDE internships with PPO / full-time from <month year> · India, remote OK") with last-updated date; Résumé + Contact buttons.
- **Selected work**: the 3 `featured` entries with kind badges (project / hackathon / OSS).
- **Now**: latest `now` entry plus its date.
- **Log** (replaces Writing): the latest 3 items of any type, with type glyphs.
- **Beyond code** (replaces "Off the clock"): small doors to each shelf, using sprites (cassette = music, rose = …, candle = …).
- **Stack**: "stack with receipts". Each item links to the project that proves it; unproven items go in a dimmer "learning" row.
- **Location/globe**, **Links**, **Playground**, **Guestbook**, **Mood**, **Footer**: as is.
- Later: an **Activity** tile (GitHub calendar plus a Codeforces rating sparkline) once the loaders exist.

## Live data (research summary)

Best value for this profile, and all of it is rebuilt daily (GitHub Actions cron → Netlify build hook). There are no runtime API calls except "now playing":

1. **GitHub** (official API with a token): pinned repos, activity, contribution calendar. Effort S–M, low risk.
2. **Medium RSS**: your existing writing goes into the log. Effort S. It only returns the latest ~10 posts.
3. **Codeforces** (no auth) and/or **Lichess / Chess.com** if relevant. Effort S.
4. **ListenBrainz or Last.fm** now-playing: a cached API route, the only "live" piece. Effort S.
5. LeetCode only as a best-effort extra: it's unofficial, has been blocked before, and could break.

Skip: Instagram (app review, tokens that expire), Goodreads (API closed), Strava (location privacy), CodeChef (no API). Link to these instead.

Some rows came from the research agent's memory rather than docs it actually read (Last.fm, Codeforces, LeetCode, Lichess). Verify before building.

## Making it yours (not the template's)

- **Your words**: first person and specific. No "passionate developer". Every claim links to proof.
- **Your face**: the dithered photo (`scripts/dither-photo.mjs`).
- **Your art**: a **sprite editor** in the Lab that draws on a grid and exports the `pixel-sprites.ts` string format, so the ghosts, roses and future motifs become your own drawings, and the editor itself is a playground piece.
- **Your history**: the changelog from git, the colophon, a "view source" link. The site's evolution is your story, not the template author's.
- **Your rituals**: date-based touches (Diwali candles, full moon, your birthday) and your own mood packs.
- **Your button**: an 88x31 badge made from your photo or ghost, plus a blogroll of people you read.

## Phases

| Phase | Outcome | Needs from owner | Effort |
|---|---|---|---|
| 0. Content | Status line, bio, 3 case files, timeline, interests list, résumé PDF | **Writing**: this blocks everything else | owner |
| 1. Skeleton | `work`/`notes`/`timeline`/`now` schemas, top nav, /about /now /links /uses /colophon /resume, hire strip | handles, choices below | M |
| 2. Beyond code | `shelves` + /beyond + home tile | which interests, what to show per shelf | M |
| 3. Log | /log stream + filters, Medium loader, unified RSS, changelog | — | M |
| 4. Alive | GitHub + Codeforces loaders, daily rebuild, Activity tile, optional now-playing | tokens and usernames | M |
| 5. Signature | Constellation map / 404, command palette, sprite editor, seasonal events | — | M–L |

Phases 1 and 3 can start with placeholder-free empty states while phase 0 is written.

## Open questions for the owner

1. What are your paths beyond CS? Hobbies, interests, things you make or follow: music, art, writing, sport, games, films, books, anything.
2. Which profiles exist: Codeforces / LeetCode / CodeChef handles, ListenBrainz / Last.fm / Spotify, Letterboxd, chess, YouTube?
3. Which 3–5 things should the Work room lead with: projects, hackathons, open source, research, internships?
4. Do you still write on Medium, and do you want the site to become the main home for writing (Medium as cross-post) or stay a mirror?
5. Graduation month and year, and what roles and locations you're open to (for the status line).
6. Domain: do you own one, or should we pick one?
