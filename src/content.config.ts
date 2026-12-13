import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { file, glob } from "astro/loaders";
import { rssSchema } from "@astrojs/rss";
import { SPRITES, type SpriteName } from "./lib/pixel-sprites";

const dataDir = process.env.DEMO === "true" ? "./src/data/demo" : "./src/data";
const md = (dir: string) => glob({ pattern: "**/[^_]*.md", base: `${dataDir}/${dir}` });
const spriteName = z.enum(Object.keys(SPRITES) as [SpriteName, ...SpriteName[]]);

/** Long-form posts. Also merged into /log. */
const blog = defineCollection({
  loader: md("blog"),
  schema: rssSchema,
});

/**
 * Case files: one Markdown file per project, hackathon, contribution,
 * research piece or internship. The body is the story (problem, constraints,
 * design, trade-offs, what broke, what I'd change).
 */
const work = defineCollection({
  loader: md("work"),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** One line: what it is and why it matters. */
      summary: z.string(),
      kind: z
        .enum(["project", "hackathon", "oss", "research", "internship", "coursework", "freelance"])
        .default("project"),
      status: z.enum(["shipped", "wip", "archived", "abandoned"]).default("shipped"),
      start: z.coerce.date(),
      end: z.coerce.date().optional(),
      /** Hackathon, company, club, course or org name. */
      org: z.string().optional(),
      role: z.string().optional(),
      team: z.number().int().positive().optional(),
      stack: z.array(z.string()).default([]),
      /** One honest, checkable result. Leave out rather than inflate. */
      outcome: z.string().optional(),
      links: z
        .object({
          repo: z.url().optional(),
          demo: z.url().optional(),
          writeup: z.string().optional(),
          video: z.url().optional(),
          paper: z.url().optional(),
        })
        .default({}),
      cover: image().optional(),
      featured: z.boolean().default(false),
      order: z.number().optional(),
      draft: z.boolean().default(false),
      topology: z
        .object({
          label: z.string().optional(),
          nodes: z.array(
            z.object({
              id: z.string(),
              title: z.string(),
              layer: z.string(),
              detail: z.string(),
              invariant: z.string().optional(),
              failureMode: z.string().optional(),
            }),
          ),
        })
        .optional(),
    }),
});

/** Small, dated notes: things learned, half-thoughts, updates. Garden stages, not polish. */
const notes = defineCollection({
  loader: md("notes"),
  schema: z.object({
    title: z.string(),
    type: z.enum(["til", "note", "update"]).default("note"),
    stage: z.enum(["seedling", "budding", "evergreen"]).default("seedling"),
    planted: z.coerce.date(),
    tended: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

/** /now entries. The newest is the live page; older ones form the archive. */
const now = defineCollection({
  loader: md("now"),
  schema: z.object({
    date: z.coerce.date(),
    where: z.string().optional(),
  }),
});

/**
 * "Beyond code": one file per interest or path. `items` holds lists
 * (books, albums, races, sketches…); the Markdown body is free prose.
 */
const shelves = defineCollection({
  loader: md("shelves"),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      blurb: z.string(),
      sprite: spriteName.optional(),
      layout: z.enum(["essay", "list", "grid", "log"]).default("essay"),
      order: z.number().default(0),
      updated: z.coerce.date().optional(),
      items: z
        .array(
          z.object({
            title: z.string(),
            note: z.string().optional(),
            date: z.coerce.date().optional(),
            href: z.url().optional(),
            state: z.string().optional(),
            image: image().optional(),
          }),
        )
        .default([]),
      draft: z.boolean().default(false),
    }),
});

/**
 * Timeline for /about and the résumé. One YAML list; every entry needs a
 * unique `id`.
 */
const timeline = defineCollection({
  loader: file(`${dataDir}/timeline.yaml`),
  schema: z.object({
    id: z.string(),
    date: z.coerce.date(),
    end: z.coerce.date().optional(),
    kind: z.enum([
      "education",
      "internship",
      "hackathon",
      "award",
      "club",
      "talk",
      "cert",
      "milestone",
    ]),
    title: z.string(),
    org: z.string().optional(),
    note: z.string().optional(),
    href: z.string().optional(),
  }),
});

/**
 * Single prose pages (about.md, uses.md, colophon.md). The page route picks
 * the entry by id; a missing file shows an empty state.
 */
const pages = defineCollection({
  loader: md("pages"),
  schema: z.object({
    title: z.string().optional(),
    updated: z.coerce.date().optional(),
  }),
});

export const collections = { blog, work, notes, now, shelves, timeline, pages };
