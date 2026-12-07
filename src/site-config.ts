/*
 * Everything personal on the site reads from here. Strings marked TODO are
 * placeholders to replace before launch.
 */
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
   * The links hub tile. Order is display order. `icon` is any astro-icon name
   * from src/icons (pixel-*) or leave it out for a plain arrow.
   */
  hub: [
    { label: "GitHub", href: "https://github.com/lazinWolf", icon: "pixel-github", note: "code" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/dividh-vijay/", icon: "pixel-linkedin", note: "work" },
    { label: "Medium", href: "https://dividh.medium.com/", note: "writing" },
    { label: "X / Twitter", href: "https://x.com/Dividh2", note: "noise" },
    { label: "Email", href: "mailto:dividhvijay@gmail.com", note: "say hi" },
  ],
  works: {
    detailPages: false,
    descriptions: true,
  },
};
