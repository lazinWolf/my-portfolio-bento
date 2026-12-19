# Dividh Vijay — Portfolio

Personal portfolio for **Dividh Vijay**, Backend, Systems & AI Infrastructure Engineer (`B.Tech CSE '27`, BML Munjal University).

Building autonomous SRE triage agents, Linux intrusion detectors, and idempotent data pipelines.

**Live:** [dividh.netlify.app](https://dividh.netlify.app) · **GitHub:** [@lazinWolf](https://github.com/lazinWolf) · **LinkedIn:** [dividh-vijay](https://www.linkedin.com/in/dividh-vijay/) · **Medium:** [dividh.medium.com](https://dividh.medium.com/)

---

## Features

- **Scrollable bento hub (`/`)** — 4-column desktop grid with natural scrolling, above-the-fold hire lane (`Résumé`, `Contact`, `Selected work`, `now`), and responsive mobile stacking.
- **Monochrome cosmic aesthetic** — black starfield canvas (`CosmicBackdrop`), bone-white ink, `Departure Mono` + `Satoshi`, and 4 switchable accent moods (`bone`, `blood`, `moon`, `ember`) synced across `/` and inner pages.
- **Original 1-bit pixel sprites** — `ghost`, `rose`, `skull`, `cassette`, `notes`, `moon`, `sparkle`, and `candle` rendered via CSS `steps()` strips, plus a built-in **sprite editor** (`/playground/sprite-editor`).
- **Command palette (`⌘K`) & site index (`m`)** — fuzzy-search rooms, case files, and notes; run quick utilities (`copy: email`, `copy: current url`, `open: github/linkedin/medium`, `mood: random`, `candle:toggle`, `summon: ghost/skull/rose/all`).
- **Interactive pixel globe** — pointer-drag rotation with smooth return-to-home, live `IST` clock, and approximate country-level visitor distance arc (`/api/visitor`).
- **Case files (`/work`)** — detailed project write-ups with `ArchitectureTrace` topologies, honest seams, and proof-backed skill links from `stack` and `/resume`.
- **Log & writing (`/log`, `/blog`, `/rss.xml`)** — TILs and engineering notes, plus a Markdown blog pipeline and prerendered RSS feed.
- **Guestbook (`/guestbook`)** — live visitor messages, reactions, and admin replies (`/guestbook/login`) backed by **Drizzle ORM + libSQL / Turso** with Netlify cache invalidation.
- **Constellation map (`/map`) & colophon (`/colophon`)** — interactive star chart of every room, git-derived `/changelog`, and custom `/404`.
- **Playground (`/playground`)** — interactive animation, canvas, and pixel-sprite experiments.
- **SEO & analytics** — `robots.txt`, `sitemap-index.xml`, Open Graph / Twitter cards, JSON-LD `Person` schema, Google Search Console verification, and **Umami** analytics (with `resume button` and `contact button` events).

## Tech Stack

| Area       | Tools                                                                              |
| ---------- | ---------------------------------------------------------------------------------- |
| Framework  | [Astro](https://astro.build) (SSR + prerendered routes)                            |
| Styling    | [UnoCSS](https://unocss.dev/) + CSS variables (`Departure Mono`, `Satoshi`)        |
| UI islands | [SolidJS](https://www.solidjs.com/)                                                |
| Animation  | [Motion](https://motion.dev/), [GSAP](https://gsap.com/), CSS `steps()` sprites    |
| Dataviz    | [D3](https://d3js.org/) (`d3-geo` for the globe)                                   |
| Database   | [Drizzle ORM](https://orm.drizzle.team/) on [libSQL / Turso](https://turso.tech/)  |
| Analytics  | [Umami Cloud](https://umami.is/)                                                   |
| Hosting    | [Netlify](https://www.netlify.com/) (`@astrojs/netlify`, `netlify.toml`)           |

## Local Development

Uses **Node.js** (see [`.nvmrc`](.nvmrc)) and **[pnpm](https://pnpm.io/)**.

```bash
pnpm install
pnpm dev          # dev server at http://localhost:4321
pnpm check        # astro check
pnpm eslint       # lint src/**/*.{js,astro}
pnpm build        # production build to dist/
```

### Environment Variables

| Variable                  | Purpose                                                               |
| ------------------------- | --------------------------------------------------------------------- |
| `SITE_URL`                | Canonical site URL (`https://dividh.netlify.app/`)                    |
| `UMAMI_WEBSITE_ID`        | Optional Umami Cloud website ID                                       |
| `TURSO_DATABASE_URL`      | Optional Turso libSQL URL (enables `/guestbook`)                      |
| `TURSO_AUTH_TOKEN`        | Optional Turso auth token                                             |
| `GUESTBOOK_ADMIN_SECRET`  | Optional ≥32-char secret for admin replies at `/guestbook/login`      |

Without the Turso variables, `/guestbook` renders an offline state and the rest of the site builds normally.

## Credits

Built on top of the open-source **[astro-bento-portfolio](https://github.com/Ladvace/astro-bento-portfolio)** template by **Gianmarco Cavallo (Ladvace)** (MIT License). Original copyright notice is preserved in [`LICENSE`](LICENSE).
