#!/usr/bin/env node
/**
 * Turn a portrait photo into a monochrome dithered PNG for the lo-fi site.
 *
 *   node scripts/dither-photo.mjs --in <photo.jpg|png> [options]
 *
 *     --out        src/assets/me-dither.png  output PNG
 *     --width      360                       output width in px (aspect kept)
 *     --algo       bayer4                    bayer2 | bayer4 | bayer8 | threshold
 *                                            (dither.mjs only exports ordered Bayer
 *                                            dithering; threshold = no dithering)
 *     --contrast   1.2                       1 = unchanged, pivots on mid grey
 *     --brightness 0                         added to each channel (0-255 scale)
 *     --ink        "#ecebe6"                 colour of "on" (light) pixels
 *     --bg         transparent               colour of "off" pixels, or "transparent"
 *
 * Pipeline: load -> resize -> grayscale -> contrast/brightness -> 1-bit dither
 * (src/lib/dither.mjs) -> map on/off pixels to ink/bg -> PNG.
 */
import { createCanvas, loadImage } from "canvas";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { ditherImage } from "../src/lib/dither.mjs";

const USAGE =
  "usage: node scripts/dither-photo.mjs --in <photo.jpg|png> " +
  "[--out src/assets/me-dither.png] [--width 360] " +
  "[--algo bayer2|bayer4|bayer8|threshold] [--contrast 1.2] [--brightness 0] " +
  '[--ink "#ecebe6"] [--bg transparent|"#000000"]';

const ALGOS = {
  bayer2: { matrix: 2, ordered: true },
  bayer4: { matrix: 4, ordered: true },
  bayer8: { matrix: 8, ordered: true },
  threshold: { matrix: 2, ordered: false },
};

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 || args[i + 1] === undefined ? fallback : args[i + 1];
};

const fail = (message) => {
  console.error(`error: ${message}`);
  process.exit(1);
};

/** "#abc" or "#aabbcc" -> [r, g, b]; null if malformed. */
const parseHex = (value) => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (!m) return null;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  const n = parseInt(hex, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const inFile = flag("in");
if (!inFile) {
  console.error(USAGE);
  process.exit(1);
}
const inPath = path.resolve(inFile);
if (!fs.existsSync(inPath)) fail(`--in file not found: ${inFile}`);

const outPath = path.resolve(flag("out", "src/assets/me-dither.png"));
const width = Number(flag("width", "360"));
const algoName = flag("algo", "bayer4");
const contrast = Number(flag("contrast", "1.2"));
const brightness = Number(flag("brightness", "0"));
const inkRaw = flag("ink", "#ecebe6");
const bgRaw = flag("bg", "transparent");

if (!Number.isInteger(width) || width < 1) {
  fail(`--width must be a positive integer, got ${flag("width")}`);
}
if (!ALGOS[algoName]) {
  fail(
    `--algo must be one of ${Object.keys(ALGOS).join(", ")}, got ${algoName}`,
  );
}
if (!Number.isFinite(contrast))
  fail(`--contrast must be a number, got ${flag("contrast")}`);
if (!Number.isFinite(brightness)) {
  fail(`--brightness must be a number, got ${flag("brightness")}`);
}
const ink = parseHex(inkRaw);
if (!ink) fail(`--ink must be #rgb or #rrggbb, got ${inkRaw}`);
const bg = bgRaw === "transparent" ? null : parseHex(bgRaw);
if (bgRaw !== "transparent" && !bg) {
  fail(`--bg must be "transparent" or #rgb/#rrggbb, got ${bgRaw}`);
}

let img;
try {
  img = await loadImage(inPath);
} catch (err) {
  fail(`could not decode ${inFile}: ${err.message}`);
}

// Load: resize to the target width, compositing any transparency onto black.
const height = Math.max(1, Math.round((img.height * width) / img.width));
const scaled = createCanvas(width, height);
const sctx = scaled.getContext("2d");
sctx.fillStyle = "#000000";
sctx.fillRect(0, 0, width, height);
sctx.imageSmoothingEnabled = true;
sctx.drawImage(img, 0, 0, width, height);
const image = sctx.getImageData(0, 0, width, height);
const { data } = image;

// Grayscale (same Rec. 709-ish weights as luminance() in dither.mjs).
for (let p = 0; p < width * height * 4; p += 4) {
  const l = Math.round(
    0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2],
  );
  data[p] = l;
  data[p + 1] = l;
  data[p + 2] = l;
}

// Contrast/brightness and 1-bit dither, using the library's own quantiser.
const { matrix, ordered } = ALGOS[algoName];
ditherImage(image, {
  palette: ["#000000", "#ffffff"],
  matrix: [matrix, matrix],
  ordered,
  contrast,
  brightness,
});

// Map "on" (white) pixels to ink and "off" (black) pixels to bg or transparent.
const out = sctx.createImageData(width, height);
const outData = out.data;
for (let p = 0; p < width * height * 4; p += 4) {
  const on = data[p] >= 128;
  const colour = on ? ink : (bg ?? [0, 0, 0]);
  outData[p] = colour[0];
  outData[p + 1] = colour[1];
  outData[p + 2] = colour[2];
  outData[p + 3] = on || bg ? 255 : 0;
}

const canvas = createCanvas(width, height);
canvas.getContext("2d").putImageData(out, 0, 0);
const png = canvas.toBuffer("image/png");

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, png);
console.log(
  `wrote ${outPath} (${width}x${height}, ${(png.length / 1024).toFixed(1)} kB, ` +
    `${algoName}, contrast ${contrast}, brightness ${brightness})`,
);
