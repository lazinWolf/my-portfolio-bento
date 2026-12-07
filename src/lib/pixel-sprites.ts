/**
 * Tiny original pixel-sprite set.
 * Chars: "." transparent, "#" ink (currentColor), "+" accent (--sprite-accent),
 * ":" dim ink (~45% opacity).
 */
export interface PixelSprite {
  w: number;
  h: number;
  fps: number;
  frames: string[][];
}

const blank = (w: number) => ".".repeat(w);

/** Move rows up (dy < 0) or down (dy > 0), padding with blank rows. */
function shiftY(rows: string[], dy: number): string[] {
  const w = rows[0].length;
  if (dy < 0) return [...rows.slice(-dy), ...Array(-dy).fill(blank(w))];
  if (dy > 0) return [...Array(dy).fill(blank(w)), ...rows.slice(0, rows.length - dy)];
  return rows;
}

/* ---------------------------------------------------------------- ghost */

// A sheet ghost with a curling tail and little arms (original design).
const ghostBody = [
  "................",
  ".....######.....",
  "....########....",
  "...##########...",
  "...##.####.##...", // eyes
  "...##.####.##...",
  "...#+##..##+#...", // cheeks + mouth
  "..############..",
  ".##############.", // arms
  "..############..",
  "...##########...",
];
const ghostBlink = [...ghostBody];
ghostBlink[4] = "...##########...";
ghostBlink[5] = "...#..####..#..."; // closed eyes

const hemA = [
  "...###########..",
  "....###########.",
  ".....#####.####.",
  "......###....##.",
  "..............#.",
]; // tail curls right
const hemB = [
  "..###########...",
  ".###########....",
  ".####.#####.....",
  ".##....###......",
  ".#..............",
]; // tail swishes left

const ghost: PixelSprite = {
  w: 16,
  h: 16,
  fps: 4,
  frames: [
    [...ghostBody, ...hemA],
    [...ghostBody, ...hemB],
    [...ghostBlink, ...hemA],
    [...ghostBody, ...hemB],
  ].map((f, i) => shiftY(f, i === 1 || i === 2 ? -1 : 0)),
};

/* ----------------------------------------------------------------- rose */

const roseStem = [
  ".......#........",
  ".......###......",
  "...#####........",
  ".......#........",
  ".......#........",
  ".......#........",
];
// each bloom stage is rows 0..9 above the shared stem
const rose: PixelSprite = {
  w: 16,
  h: 16,
  fps: 6,
  frames: [
    // bud
    [
      "................", "................", "................", "................", "................",
      ".......+........", "......+++.......", "......+++.......", ".......#........", "......###.......",
    ],
    [
      "................", "................", "................", "................", ".......+........",
      "......+++.......", ".....+++++......", ".....+++++......", "......+++.......", "......###.......",
    ],
    // opening: outer petals part, spiral heart shows
    [
      "................", "................", "................", "......+++.......", ".....+++++......",
      "....++...++.....", "....++.+.++.....", "....+++.+++.....", ".....+++++......", "......###.......",
    ],
    // bloom
    [
      "................", "................", "................", ".....++++++.....", "....+++..+++....",
      "...++.+++..++...", "...++.+..+.++...", "...+++.++.+++...", "....+++..+++....", ".....##+###.....",
    ],
    // full bloom: petal tips curl outward
    [
      "................", "................", "......++++......", "....++++++++....", "...+++....+++...",
      "...++.++++.++...", "...++.+..+.++...", "...+++.++.+++...", "....+++..+++....", ".....##+###.....",
    ],
  ].map((head) => [...head, ...roseStem]),
};

/* ---------------------------------------------------------------- skull */

const skullTop = [
  "................",
  "................",
  "....########....",
  "...##########...",
  "..############..",
  "..############..",
];
const sockets = ["..##...##...##..", "..##...##...##.."];
const skullMid = ["..############..", "..#####..#####..", "...##########..."];
const teeth = "....#.#..#.#....";

const skull: PixelSprite = {
  w: 16,
  h: 16,
  fps: 3,
  frames: [
    [...skullTop, ...sockets, ...skullMid, teeth, "....########....", ".....######.....", blank(16), blank(16)],
    [
      ...skullTop,
      "..##.+.##.+.##..",
      "..##+++##+++##..",
      ...skullMid,
      teeth,
      "....########....",
      ".....######.....",
      blank(16), blank(16),
    ],
    [...skullTop, ...sockets, ...skullMid, teeth, blank(16), "....########....", ".....######.....", blank(16)],
  ],
};

/* ------------------------------------------------------------- cassette */

const reelFrames = [
  [".+.", "###", ".#."],
  ["#.+", ".#.", "#.#"],
  [".#.", "##+", ".#."],
  ["#.#", ".#.", "#.+"],
];
const cassetteFrame = (i: number) => {
  const r = reelFrames[i];
  return [
    "################",
    "#..............#",
    "#.############.#",
    "#.#..........#.#",
    ...r.map((row) => `#.#.${row}..${row}.#.#`),
    "#.#..........#.#",
    "#.############.#",
    "#...##....##...#",
    "#..##########..#",
    "################",
  ];
};
const cassette: PixelSprite = {
  w: 16,
  h: 12,
  fps: 6,
  frames: [0, 1, 2, 3].map(cassetteFrame),
};

/* ---------------------------------------------------------------- notes */

const notesBase = [
  "............",
  "....########",
  "....########",
  "....#......#",
  "....#......#",
  "....#......#",
  "....#......#",
  "....#......#",
  "..###....###",
  ".####...####",
  "..##.....##.",
  "............",
];
const notes: PixelSprite = {
  w: 12,
  h: 12,
  fps: 4,
  frames: [notesBase, shiftY(notesBase, -1), notesBase, shiftY(notesBase, 1)],
};

/* ----------------------------------------------------------------- moon */

const moonBase = [
  "................",
  "....###.........",
  "...###..........",
  "..####..........",
  ".####...........",
  ".####...........",
  "##:##...........",
  "##::#...........",
  "#####...........",
  "######..........",
  ".##::#..........",
  ".###:##.........",
  "..###:###.......",
  "...#########....",
  "....#######.....",
  "................",
];
const moonGlint = [...moonBase];
moonGlint[2] = "...+##..........";
const moon: PixelSprite = { w: 16, h: 16, fps: 1, frames: [moonBase, moonGlint] };

/* -------------------------------------------------------------- sparkle */

const sparkleDot = [blank(7), blank(7), blank(7), "...#...", blank(7), blank(7), blank(7)];
const sparklePlus = [blank(7), blank(7), "...#...", "..###..", "...#...", blank(7), blank(7)];
const sparkleStar = ["...#...", "...#...", "..###..", "###+###", "..###..", "...#...", "...#..."];
const sparkle: PixelSprite = { w: 7, h: 7, fps: 8, frames: [sparkleDot, sparklePlus, sparkleStar, sparklePlus] };

/* --------------------------------------------------------------- candle */

const wax = [
  "...#....", // wick
  "..####..",
  "..####..",
  ".:####..",
  ".:####..",
  "..####..",
  "..###:..",
  "..###:..",
  "..###:..",
  "..###:..",
  "..###:..",
  ".######.",
];
const candle: PixelSprite = {
  w: 8,
  h: 16,
  fps: 6,
  frames: [
    ["...+....", "..+++...", "..+++...", "...+....", ...wax],
    ["....+...", "...++...", "..+++...", "...+....", ...wax],
    ["..+.....", "..++....", "..+++...", "...+....", ...wax],
  ],
};

/* --------------------------------------------------------------- export */

export const SPRITES = { ghost, rose, skull, cassette, notes, moon, sparkle, candle } satisfies Record<
  string,
  PixelSprite
>;
export type SpriteName = keyof typeof SPRITES;

/** Returns a list of problems (empty when every frame is exactly w x h). */
export function validateSprites(): string[] {
  const errs: string[] = [];
  for (const [name, s] of Object.entries(SPRITES) as [string, PixelSprite][]) {
    s.frames.forEach((f, i) => {
      if (f.length !== s.h) errs.push(`${name}[${i}]: ${f.length} rows, expected ${s.h}`);
      f.forEach((row, y) => {
        if (row.length !== s.w) errs.push(`${name}[${i}] row ${y}: ${row.length} cols, expected ${s.w}`);
        if (/[^.#+:]/.test(row)) errs.push(`${name}[${i}] row ${y}: bad char`);
      });
    });
  }
  return errs;
}

if (import.meta.env?.DEV) {
  const errs = validateSprites();
  if (errs.length) console.warn("[pixel-sprites]\n" + errs.join("\n"));
}

/** SVG path `d` for every pixel of char `ch`, merging horizontal runs. */
export function spriteToPath(frame: string[], ch: string, ox = 0, oy = 0): string {
  let d = "";
  frame.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] !== ch) {
        x++;
        continue;
      }
      let n = 1;
      while (row[x + n] === ch) n++;
      d += `M${x + ox} ${y + oy}h${n}v1h-${n}z`;
      x += n;
    }
  });
  return d;
}

/** Integer-aligned canvas drawing. `dim` defaults to ink at 45% alpha. */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: PixelSprite,
  frame: number,
  x: number,
  y: number,
  scale: number,
  colors: { ink: string; accent?: string; dim?: string },
): void {
  const rows = sprite.frames[((frame % sprite.frames.length) + sprite.frames.length) % sprite.frames.length];
  const s = Math.max(1, Math.round(scale));
  const ox = Math.round(x);
  const oy = Math.round(y);
  const prevAlpha = ctx.globalAlpha;
  rows.forEach((row, py) => {
    let px = 0;
    while (px < row.length) {
      const ch = row[px];
      if (ch === ".") {
        px++;
        continue;
      }
      let n = 1;
      while (row[px + n] === ch) n++;
      if (ch === "#") ctx.fillStyle = colors.ink;
      else if (ch === "+") ctx.fillStyle = colors.accent ?? colors.ink;
      else ctx.fillStyle = colors.dim ?? colors.ink;
      ctx.globalAlpha = ch === ":" && !colors.dim ? prevAlpha * 0.45 : prevAlpha;
      ctx.fillRect(ox + px * s, oy + py * s, n * s, s);
      px += n;
    }
  });
  ctx.globalAlpha = prevAlpha;
}
