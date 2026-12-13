/*
 * Everything personal on the site reads from here. Strings marked TODO are
 * placeholders to replace before launch.
 */
export type HubGroup = "hire" | "code" | "writing" | "elsewhere" | "beyond";
export interface HubLink {
  label: string;
  href: string;
  icon?: string;
  note?: string;
  group: HubGroup;
  me?: boolean;
}

export const SITE = {
  site: {
    // TODO: your real domain. SITE_URL in .env overrides Astro's `site`.
    url: "https://example.com/",
    domain: "example.com",
  },
  author: {
    firstName: "Dividh",
    lastName: "Vijay",
    fullName: "Dividh Vijay",
    shortName: "Dividh",
    jobTitle: "Backend, Systems and AI Engineer",
    twitterHandle: "Dividh2",
    // TODO: one or two sentences, shown under your name on the home page.
    tagline:
      "I build backends, distributed systems and AI tooling. Quiet code, loud results.",
  },
  location: {
    countryName: "India",
    countryCode: "IN",
    timezone: "Asia/Kolkata",
    // Where the globe points and where the visitor arc lands. Country-level is fine.
    lat: 20.6,
    lon: 78.9,
  },
  links: {
    github: "https://github.com/lazinWolf",
    linkedin: "https://www.linkedin.com/in/dividh-vijay/",
    medium: "https://dividh.medium.com/",
    email: "dividhvijay@gmail.com",
    // TODO: drop a PDF at public/resume.pdf, or point this somewhere else.
    resume: "/resume.pdf",
  },
  /*
   * The links hub (home tile + /links). Order is display order within a group.
   * group: hire | code | writing | elsewhere | beyond. `icon` is an astro-icon
   * name from src/icons (pixel-*) or leave it out. `me: false` for links that
   * aren't your own profile (rel="me" is only for profiles that are you).
   */
  hub: [
    { label: "GitHub", href: "https://github.com/lazinWolf", icon: "pixel-github", note: "code", group: "hire" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/dividh-vijay/", icon: "pixel-linkedin", note: "work", group: "hire" },
    { label: "Email", href: "mailto:dividhvijay@gmail.com", note: "say hi", group: "hire" },
    { label: "Medium", href: "https://dividh.medium.com/", note: "writing", group: "writing" },
    { label: "X / Twitter", href: "https://x.com/Dividh2", note: "noise", group: "elsewhere" },
    // TODO: add Codeforces / LeetCode (group "code") and any non-CS profiles (group "beyond").
  ] as HubLink[],
  works: {
    detailPages: false,
    descriptions: true,
  },
};
