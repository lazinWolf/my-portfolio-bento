/*
 * The site map. One list drives the header, the index menu, the footer and
 * the /map page, so adding a section means adding one object here.
 *
 * group: "hire" = the fast lane for recruiters, "self" = the person,
 * "meta" = pages about the site itself.
 */
import type { SpriteName } from "./pixel-sprites";

export type SectionGroup = "hire" | "self" | "meta";

export interface Section {
  id: string;
  label: string;
  path: string;
  blurb: string;
  group: SectionGroup;
  sprite?: SpriteName;
  /** Shown in the header's inline nav (desktop). Everything is in the index menu. */
  primary?: boolean;
}

export const SECTIONS: Section[] = [
  {
    id: "work",
    label: "work",
    path: "/work",
    blurb: "projects, hackathons, open source, the stories behind them",
    group: "hire",
    sprite: "skull",
    primary: true,
  },
  {
    id: "about",
    label: "about",
    path: "/about",
    blurb: "who I am, where I've been, a timeline",
    group: "hire",
    sprite: "ghost",
    primary: true,
  },
  {
    id: "beyond",
    label: "beyond code",
    path: "/beyond",
    blurb: "the rest of me: interests, hobbies, other paths",
    group: "self",
    sprite: "rose",
    primary: true,
  },
  {
    id: "log",
    label: "log",
    path: "/log",
    blurb: "notes, things I learned, posts, updates, all in one stream",
    group: "self",
    sprite: "candle",
    primary: true,
  },
  {
    id: "now",
    label: "now",
    path: "/now",
    blurb: "what I'm doing this month",
    group: "self",
    sprite: "moon",
    primary: true,
  },
  {
    id: "links",
    label: "links",
    path: "/links",
    blurb: "everywhere else I am online",
    group: "hire",
    sprite: "sparkle",
  },
  {
    id: "uses",
    label: "uses",
    path: "/uses",
    blurb: "tools, setup, defaults",
    group: "self",
    sprite: "cassette",
  },
  {
    id: "playground",
    label: "playground",
    path: "/playground",
    blurb: "experiments with sprites and motion",
    group: "self",
    sprite: "notes",
  },
  {
    id: "guestbook",
    label: "guestbook",
    path: "/guestbook",
    blurb: "leave a note",
    group: "self",
  },
  {
    id: "colophon",
    label: "colophon",
    path: "/colophon",
    blurb: "how this site is built",
    group: "meta",
  },
  {
    id: "changelog",
    label: "changelog",
    path: "/changelog",
    blurb: "commit history straight from git",
    group: "meta",
  },
  {
    id: "map",
    label: "constellation",
    path: "/map",
    blurb: "star chart of every room on the site",
    group: "meta",
  },
];

export const GROUP_LABELS: Record<SectionGroup, string> = {
  hire: "the work",
  self: "the person",
  meta: "the site",
};

export function sectionFor(pathname: string): Section | undefined {
  const p = pathname.replace(/\/+$/, "") || "/";
  return SECTIONS.find((s) => p === s.path || p.startsWith(`${s.path}/`));
}

/** `/work/rate-limiter` -> [{label:"work", href:"/work"}, {label:"rate-limiter", href:"/work/rate-limiter"}] */
export function crumbs(pathname: string): { label: string; href: string }[] {
  const parts = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  return parts.map((part, i) => ({
    label: decodeURIComponent(part),
    href: `/${parts.slice(0, i + 1).join("/")}`,
  }));
}
