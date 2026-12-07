/*
 * Builds favicons, app icons and the default og-image from a pixel sprite.
 *
 *   node scripts/make-icons.mjs [--sprite ghost] [--frame 0] [--ink #ecebe6] [--bg #000000] [--accent #b3262e]
 *
 * Writes to public/: favicon.svg, favicon.ico, favicon-96x96.png,
 * apple-touch-icon.png, web-app-manifest-192x192.png,
 * web-app-manifest-512x512.png and og-image.png (1200x630).
 * Needs Node >= 23.6 (imports the TypeScript sprite module directly) and sharp.
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { SPRITES, spriteToPath } from "../src/lib/pixel-sprites.ts";
import { SITE } from "../src/site-config.ts";

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const name = args.sprite ?? "ghost";
const sprite = SPRITES[name];
if (!sprite) {
  console.error(`Unknown sprite "${name}". Options: ${Object.keys(SPRITES).join(", ")}`);
  process.exit(1);
}
const frame = sprite.frames[Number(args.frame ?? 0)] ?? sprite.frames[0];
const ink = args.ink ?? "#ecebe6";
const bg = args.bg ?? "#000000";
const accent = args.accent ?? "#b3262e";
const out = path.resolve("public");

/* Every raster is rendered from SVG by sharp, so the edges stay crisp. */
const layers = (ox, oy) => `
<path fill="${ink}" d="${spriteToPath(frame, "#", ox, oy)}"/>
<path fill="${ink}" fill-opacity=".45" d="${spriteToPath(frame, ":", ox, oy)}"/>
<path fill="${accent}" d="${spriteToPath(frame, "+", ox, oy)}"/>`;

const iconPng = (size) =>
  sharp(Buffer.from(svg), { density: 72 * (size / 20) })
    .resize(size, size, { kernel: "nearest" })
    .png()
    .toBuffer();

function write(file, data) {
  fs.writeFileSync(path.join(out, file), data);
  console.log(`  public/${file}`);
}

/* SVG favicon: crisp at any size. */
const pad = 2;
const vb = Math.max(sprite.w, sprite.h) + pad * 2;
const ox = pad + (vb - pad * 2 - sprite.w) / 2;
const oy = pad + (vb - pad * 2 - sprite.h) / 2;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges">
<rect width="${vb}" height="${vb}" fill="${bg}"/>${layers(ox, oy)}
</svg>
`;

/* ICO with a single embedded 48px PNG (supported by every current browser). */
function ico(png) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(48, 6);
  header.writeUInt8(48, 7);
  header.writeUInt16LE(1, 12);
  header.writeUInt16LE(32, 14);
  header.writeUInt32LE(png.length, 18);
  const offset = Buffer.alloc(4);
  offset.writeUInt32LE(22, 0);
  return Buffer.concat([header.subarray(0, 18), header.subarray(18, 22), offset, png]);
}

/* og-image: black, sparse stars, sprite left, name and role right. */
function ogImage() {
  const W = 1200;
  const H = 630;
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let stars = "";
  for (let i = 0; i < 140; i++) {
    const s = rand() < 0.08 ? 3 : 2;
    stars += `<rect x="${Math.floor(rand() * W)}" y="${Math.floor(rand() * H)}" width="${s}" height="${s}" fill="${ink}" fill-opacity="${(0.15 + rand() * 0.6).toFixed(2)}"/>`;
  }
  const scale = 16;
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const og = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" shape-rendering="crispEdges">
<rect width="${W}" height="${H}" fill="${bg}"/>${stars}
<g transform="translate(120 ${(H - sprite.h * scale) / 2}) scale(${scale})">${layers(0, 0)}</g>
<text x="470" y="300" fill="${ink}" font-family="monospace" font-weight="700" font-size="60">${esc(SITE.author.fullName)}</text>
<text x="470" y="360" fill="#8f8c85" font-family="monospace" font-size="30">${esc(SITE.author.jobTitle)}</text>
</svg>`;
  return sharp(Buffer.from(og)).png().toBuffer();
}

console.log(`Icons from sprite "${name}":`);
write("favicon.svg", svg);
write("favicon-96x96.png", await iconPng(96));
write("apple-touch-icon.png", await iconPng(180));
write("web-app-manifest-192x192.png", await iconPng(192));
write("web-app-manifest-512x512.png", await iconPng(512));
write("favicon.ico", ico(await iconPng(48)));
write("og-image.png", await ogImage());
