import { createEffect, createSignal, onCleanup, onMount } from "solid-js";
import { geoDistance } from "d3-geo";
import {
  observeResize,
  prefersReducedMotion,
  runWhileVisible,
} from "../lib/motion-gate";
import worldUrl from "../lib/world.json?url";

type CountryFeature = {
  properties: { name: string };
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon;
};

type World = { features: CountryFeature[]; countryMap: Uint16Array };

type GeoPoint = { lat: number; lon: number };

type Props = {
  class?: string;
  /** Point turned to face the viewer (with a small tilt). */
  focus?: GeoPoint;
  /** Owner's location: gets a blinking pixel marker and is the arc's end. */
  home?: GeoPoint;
  /** Visitor's location: an arc is drawn from here to `home`. */
  arcFrom?: GeoPoint | null;
  /** Quantises rotation and arc updates for a stepped lo-fi feel. */
  fps?: number;
  /** Projection radius in CSS px; defaults to fitting the container. */
  scale?: number;
  /** Stops idle drift (the view still eases to its target). */
  isStatic?: boolean;
  /** Fetch /api/visitor, draw the arc, and emit `globe:visitor`. */
  fetchVisitor?: boolean;
  /** Home country code, used to detect "same country" visitors. */
  homeCountry?: string;
};

export type VisitorDetail = {
  status: "unknown" | "far" | "near" | "same-country";
  km?: number;
};

type Rgb = [number, number, number];
type LonLat = [number, number];
type Dash = { on: number; off: number };

const DEG = Math.PI / 180;
const EARTH_KM = 6371;

// Equirectangular raster where each pixel holds a country id (feature index + 1).
const COUNTRY_MAP_WIDTH = 2048;
const COUNTRY_MAP_HEIGHT = 1024;
const NO_COUNTRY = 0;
const OFF_SPHERE = 0xffff;
const TRANSPARENT = 0;

const DEFAULT_FPS = 10;
const FALLBACK_HEIGHT = 200;
const LARGE_CELL_MIN_RADIUS_PX = 64;
const FIT_FRACTION = 0.8;
const DETAIL_MIN_RADIUS = 20;
const REVEAL_DURATION_MS = 640;

const VIEW_TILT_LON = -10;
const VIEW_TILT_LAT = 8;
const DRIFT_DEG = 6;
const DRIFT_PERIOD_MS = 26000;
const VIEW_EASE = 0.18;
const ARC_PULL = 0.4;
const ARC_MAX_PULL_DEG = 150;

const ARC_DELAY_MS = 500;
const ARC_DURATION_MS = 2600;
const ARC_PULSE_PERIOD_MS = 4500;
const ARC_MAX_LIFT = 0.35;
const BLINK_MS = 600;

const LIGHT_DIRECTION = normalize([-0.45, 0.55, 0.7]);
const SHADE_RANGE = 0.4;
const BAYER_4X4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BAYER_LEVELS = BAYER_4X4.length;

const GRATICULE_STEP_DEG = 20;
const TROPIC_LAT = 23.5;
const GRATICULE_DASH: Dash = { on: 2, off: 4 };
const TROPIC_DASH: Dash = { on: 1, off: 3 };
const EQUATOR_DASH: Dash = { on: 4, off: 2 };

const WAVE_BITMAP = ["010010", "101101"];
const WAVE_SEED = 42;
const WAVE_MAX_LAT = 70;
const WAVE_OCEAN_MARGIN_DEG = 2;
const WAVE_MIN_VISIBILITY = 0.25;

const CellKind = { Outside: 0, Sphere: 1, Limb: 2 } as const;
const SeaMark = { None: 0, Graticule: 1, Equator: 2, Wave: 3 } as const;

function normalize(vector: [number, number, number]) {
  const length = Math.hypot(...vector);
  return vector.map((component) => component / length) as typeof vector;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const range = (start: number, end: number, step: number) =>
  Array.from(
    { length: Math.ceil((end - start) / step) },
    (_, i) => start + i * step,
  );

const mixRgb = (from: Rgb, to: Rgb, amount: number): Rgb =>
  from.map((channel, i) =>
    Math.round(channel + (to[i] - channel) * amount),
  ) as Rgb;

// Packs a color for a Uint32Array view over ImageData (little-endian ABGR).
const toPixel = ([r, g, b]: Rgb): number =>
  ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;

const bayerRank = (col: number, row: number) =>
  BAYER_4X4[(col & 3) | ((row & 3) << 2)];

const forEachBitmapPixel = (
  bitmap: string[],
  visit: (x: number, y: number) => void,
) =>
  bitmap.forEach((line, y) => {
    for (let x = 0; x < line.length; x++) if (line[x] === "1") visit(x, y);
  });

let colorProbe: CanvasRenderingContext2D | null = null;

function readCssColor(value: string, fallback: Rgb): Rgb {
  colorProbe ??= document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  if (!colorProbe || !value) return fallback;
  colorProbe.clearRect(0, 0, 1, 1);
  colorProbe.fillStyle = "#000";
  colorProbe.fillStyle = value;
  colorProbe.fillRect(0, 0, 1, 1);
  const [r, g, b] = colorProbe.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

// Theme classes live on <body>, so the CSS variables are read from there.
const PALETTE_VARS = [
  ["--darkslate-50", [247, 247, 247]],
  ["--darkslate-300", [154, 154, 154]],
  ["--darkslate-400", [56, 56, 56]],
  ["--darkslate-800", [14, 14, 14]],
  ["--darkslate-900", [11, 11, 11]],
  ["--primary-300", [236, 121, 129]],
  ["--primary-400", [230, 79, 89]],
] as const;

let paletteCache: { key: string; palette: Palette } | null = null;

// Rebuilt only when the underlying CSS variables change (theme switch).
function readPalette(): Palette {
  const style = getComputedStyle(document.body);
  const raw = PALETTE_VARS.map(([name]) => style.getPropertyValue(name).trim());
  const key = raw.join("|");
  if (paletteCache?.key === key) return paletteCache.palette;
  const [bone, muted, border, sea, deep, accentSoft, accent] = PALETTE_VARS.map(
    ([, fallback], i) => readCssColor(raw[i], fallback as unknown as Rgb),
  );
  const seaMarks = new Uint32Array(4);
  seaMarks[SeaMark.Graticule] = toPixel(mixRgb(border, sea, 0.55));
  seaMarks[SeaMark.Equator] = toPixel(mixRgb(border, sea, 0.2));
  seaMarks[SeaMark.Wave] = toPixel(border);
  const palette = {
    sea: toPixel(sea),
    seaShade: toPixel(deep),
    land: toPixel(mixRgb(muted, deep, 0.5)),
    landShade: toPixel(mixRgb(muted, deep, 0.75)),
    coast: toPixel(muted),
    limb: toPixel(border),
    seaMarks,
    accent: toPixel(accent),
    accentSoft: toPixel(accentSoft),
    bone: toPixel(bone),
  };
  paletteCache = { key, palette };
  return palette;
}

type Palette = {
  sea: number;
  seaShade: number;
  land: number;
  landShade: number;
  coast: number;
  limb: number;
  seaMarks: Uint32Array;
  accent: number;
  accentSoft: number;
  bone: number;
};

let worldPromise: Promise<World> | null = null;

function loadWorld(): Promise<World> {
  worldPromise ??= fetch(worldUrl)
    .then((res) => res.json())
    .then((world) => {
      const features = world.features as CountryFeature[];
      return { features, countryMap: rasterizeCountries(features) };
    });
  return worldPromise;
}

const toMapX = (lon: number) => ((lon + 180) / 360) * COUNTRY_MAP_WIDTH;
const toMapY = (lat: number) => ((90 - lat) / 180) * COUNTRY_MAP_HEIGHT;
const nearestPixelCenter = (coordinate: number) => Math.ceil(coordinate - 0.5);

// Even-odd scanline fill, so holes in a polygon stay empty.
function fillPolygon(
  countryMap: Uint16Array,
  rings: GeoJSON.Position[][],
  countryId: number,
) {
  const projectedRings = rings.map((ring) =>
    ring.map(([lon, lat]) => [toMapX(lon), toMapY(lat)]),
  );
  const ys = projectedRings.flat().map(([, y]) => y);
  const firstRow = Math.max(0, Math.floor(Math.min(...ys)));
  const lastRow = Math.min(COUNTRY_MAP_HEIGHT - 1, Math.ceil(Math.max(...ys)));
  const crossingsByRow: number[][] = Array.from(
    { length: lastRow - firstRow + 1 },
    () => [],
  );

  for (const ring of projectedRings) {
    ring.forEach(([x1, y1], i) => {
      const [x2, y2] = ring[(i + 1) % ring.length];
      if (y1 === y2) return;
      const startRow = Math.max(firstRow, nearestPixelCenter(Math.min(y1, y2)));
      const endRow = Math.min(
        lastRow,
        nearestPixelCenter(Math.max(y1, y2)) - 1,
      );
      for (let row = startRow; row <= endRow; row++) {
        const t = (row + 0.5 - y1) / (y2 - y1);
        crossingsByRow[row - firstRow].push(x1 + t * (x2 - x1));
      }
    });
  }

  crossingsByRow.forEach((crossings, offset) => {
    crossings.sort((a, b) => a - b);
    const rowStart = (firstRow + offset) * COUNTRY_MAP_WIDTH;
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const from = Math.max(0, nearestPixelCenter(crossings[i]));
      const to = Math.min(
        COUNTRY_MAP_WIDTH - 1,
        nearestPixelCenter(crossings[i + 1]) - 1,
      );
      countryMap.fill(countryId, rowStart + from, rowStart + to + 1);
    }
  });
}

function rasterizeCountries(features: CountryFeature[]): Uint16Array {
  const countryMap = new Uint16Array(COUNTRY_MAP_WIDTH * COUNTRY_MAP_HEIGHT);
  features.forEach(({ geometry }, index) => {
    const polygons =
      geometry.type === "Polygon"
        ? [geometry.coordinates]
        : geometry.coordinates;
    for (const rings of polygons) fillPolygon(countryMap, rings, index + 1);
  });
  return countryMap;
}

// Longitude and latitude are in radians.
function countryAt(countryMap: Uint16Array, lon: number, lat: number) {
  const turns = lon / (2 * Math.PI) + 0.5;
  const x = Math.min(
    COUNTRY_MAP_WIDTH - 1,
    Math.floor((turns - Math.floor(turns)) * COUNTRY_MAP_WIDTH),
  );
  const y = clamp(
    Math.floor((0.5 - lat / Math.PI) * COUNTRY_MAP_HEIGHT),
    0,
    COUNTRY_MAP_HEIGHT - 1,
  );
  return countryMap[y * COUNTRY_MAP_WIDTH + x];
}

const seededRandom = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Returns wave positions in radians, spread over open ocean.
function placeWaves(
  countryMap: Uint16Array,
  count: number,
  minSeparationDeg: number,
): LonLat[] {
  const random = seededRandom(WAVE_SEED);
  const margin = WAVE_OCEAN_MARGIN_DEG;
  const clearanceOffsets: LonLat[] = [
    [0, 0],
    [margin, 0],
    [-margin, 0],
    [0, margin],
    [0, -margin],
  ];
  const isOpenOcean = (lon: number, lat: number) =>
    clearanceOffsets.every(
      ([lonOffset, latOffset]) =>
        countryAt(
          countryMap,
          (lon + lonOffset) * DEG,
          clamp(lat + latOffset, -89, 89) * DEG,
        ) === NO_COUNTRY,
    );

  const placed: LonLat[] = [];
  for (
    let attempt = 0;
    placed.length < count && attempt < count * 100;
    attempt++
  ) {
    const lon = random() * 360 - 180;
    const lat = Math.asin(random() * 2 - 1) / DEG;
    if (Math.abs(lat) > WAVE_MAX_LAT || !isOpenOcean(lon, lat)) continue;
    const isCrowded = placed.some(
      (other) => geoDistance([lon, lat], other) < minSeparationDeg * DEG,
    );
    if (!isCrowded) placed.push([lon, lat]);
  }
  return placed.map(([lon, lat]) => [lon * DEG, lat * DEG]);
}

type GraticuleLine = {
  pointAt: (t: number) => LonLat;
  arcLength: number;
  mark: number;
  dash: Dash;
};

const meridian = (lonDeg: number): GraticuleLine => ({
  pointAt: (t) => [lonDeg * DEG, (-80 + t * 160) * DEG],
  arcLength: 160 * DEG,
  mark: SeaMark.Graticule,
  dash: GRATICULE_DASH,
});

const parallel = (latDeg: number, mark: number, dash: Dash): GraticuleLine => ({
  pointAt: (t) => [(t * 360 - 180) * DEG, latDeg * DEG],
  arcLength: 2 * Math.PI * Math.cos(latDeg * DEG),
  mark,
  dash,
});

const GRATICULE_LINES: GraticuleLine[] = [
  ...range(-180, 180, GRATICULE_STEP_DEG).map(meridian),
  ...range(-60, 61, GRATICULE_STEP_DEG)
    .filter((lat) => lat !== 0)
    .map((lat) => parallel(lat, SeaMark.Graticule, GRATICULE_DASH)),
  parallel(TROPIC_LAT, SeaMark.Graticule, TROPIC_DASH),
  parallel(-TROPIC_LAT, SeaMark.Graticule, TROPIC_DASH),
  parallel(0, SeaMark.Equator, EQUATOR_DASH),
];

type CellGrid = {
  cols: number;
  rows: number;
  cellSize: number;
  centerCol: number;
  centerRow: number;
  cellCount: number;
};

function createGrid(width: number, height: number, cellSize: number): CellGrid {
  const cols = Math.floor(width / cellSize);
  const rows = Math.floor(height / cellSize);
  return {
    cols,
    rows,
    cellSize,
    centerCol: cols / 2,
    centerRow: rows / 2,
    cellCount: cols * rows,
  };
}

const cellIndex = (grid: CellGrid, col: number, row: number) =>
  col < 0 || row < 0 || col >= grid.cols || row >= grid.rows
    ? -1
    : row * grid.cols + col;

type CellBounds = {
  firstCol: number;
  lastCol: number;
  firstRow: number;
  lastRow: number;
};

const fullBounds = (grid: CellGrid): CellBounds => ({
  firstCol: 0,
  lastCol: grid.cols - 1,
  firstRow: 0,
  lastRow: grid.rows - 1,
});

const boundsAroundCenter = (grid: CellGrid, radius: number): CellBounds => ({
  firstCol: Math.max(0, Math.floor(grid.centerCol - radius)),
  lastCol: Math.min(grid.cols - 1, Math.ceil(grid.centerCol + radius)),
  firstRow: Math.max(0, Math.floor(grid.centerRow - radius)),
  lastRow: Math.min(grid.rows - 1, Math.ceil(grid.centerRow + radius)),
});

const forEachCell = (
  grid: CellGrid,
  visit: (col: number, row: number, index: number) => void,
  { firstCol, lastCol, firstRow, lastRow }: CellBounds = fullBounds(grid),
) => {
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      visit(col, row, row * grid.cols + col);
    }
  }
};

const distanceFromCenter = (grid: CellGrid, col: number, row: number) =>
  Math.hypot(col + 0.5 - grid.centerCol, row + 0.5 - grid.centerRow);

// Unit-sphere coordinates of every cell inside the globe's circle. The circle
// stays fixed while zooming; only the sphere radius behind it grows.
function createSphereCells(grid: CellGrid, clipRadius: number) {
  const kind = new Uint8Array(grid.cellCount);
  const normalX = new Float32Array(grid.cellCount);
  const normalY = new Float32Array(grid.cellCount);
  const normalZ = new Float32Array(grid.cellCount);
  const isShaded = new Uint8Array(grid.cellCount);
  const [lightX, lightY, lightZ] = LIGHT_DIRECTION;

  const setRadius = (radius: number, bounds?: CellBounds) =>
    forEachCell(
      grid,
      (col, row, index) => {
        const distance = distanceFromCenter(grid, col, row);
        if (distance > clipRadius) {
          kind[index] =
            distance <= clipRadius + 1 ? CellKind.Limb : CellKind.Outside;
          return;
        }
        const x = (col + 0.5 - grid.centerCol) / radius;
        const y = -(row + 0.5 - grid.centerRow) / radius;
        const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
        kind[index] = CellKind.Sphere;
        normalX[index] = x;
        normalY[index] = y;
        normalZ[index] = z;
        const shadeThreshold =
          ((bayerRank(col, row) + 0.5) / BAYER_LEVELS) * SHADE_RANGE;
        isShaded[index] =
          x * lightX + y * lightY + z * lightZ < shadeThreshold ? 1 : 0;
      },
      bounds,
    );

  setRadius(clipRadius);
  return {
    kind,
    normalX,
    normalY,
    normalZ,
    isShaded,
    bounds: boundsAroundCenter(grid, clipRadius + 1),
    setRadius: (radius: number) =>
      setRadius(radius, boundsAroundCenter(grid, clipRadius + 1)),
  };
}

type SphereCells = ReturnType<typeof createSphereCells>;

// The view is the lon/lat point facing the viewer, in degrees.
type View = { lon: number; lat: number };

function createProjection(
  grid: CellGrid,
  view: View,
  radius: number,
  countryMap: Uint16Array,
) {
  const viewLon = view.lon * DEG;
  const sinViewLat = Math.sin(view.lat * DEG);
  const cosViewLat = Math.cos(view.lat * DEG);
  return {
    radius,
    countryAtNormal(x: number, y: number, z: number) {
      const lat = Math.asin(z * sinViewLat + y * cosViewLat);
      const lon = viewLon + Math.atan2(x, z * cosViewLat - y * sinViewLat);
      return countryAt(countryMap, lon, lat);
    },
    // Returns -1 when the point faces away or falls outside the grid.
    cellAt(lon: number, lat: number, minVisibility = 0) {
      const cosLat = Math.cos(lat);
      const sinLat = Math.sin(lat);
      const lonDelta = lon - viewLon;
      const cosLonDelta = Math.cos(lonDelta);
      const visibility =
        sinViewLat * sinLat + cosViewLat * cosLat * cosLonDelta;
      if (visibility <= minVisibility) return -1;
      const x = cosLat * Math.sin(lonDelta);
      const y = cosViewLat * sinLat - sinViewLat * cosLat * cosLonDelta;
      return cellIndex(
        grid,
        Math.floor(grid.centerCol + x * radius),
        Math.floor(grid.centerRow - y * radius),
      );
    },
    // Cell [col, row] of a point `lift` above the surface (fraction of the
    // radius), or null when the disc hides it. Lifted points behind the limb
    // stay visible once they clear the disc's silhouette.
    cellXY(lon: number, lat: number, lift = 0): [number, number] | null {
      const cosLat = Math.cos(lat);
      const sinLat = Math.sin(lat);
      const lonDelta = lon - viewLon;
      const cosLonDelta = Math.cos(lonDelta);
      const z = sinViewLat * sinLat + cosViewLat * cosLat * cosLonDelta;
      const x = cosLat * Math.sin(lonDelta) * (1 + lift);
      const y =
        (cosViewLat * sinLat - sinViewLat * cosLat * cosLonDelta) * (1 + lift);
      if (z <= 0 && x * x + y * y <= 1) return null;
      return [
        Math.floor(grid.centerCol + x * radius),
        Math.floor(grid.centerRow - y * radius),
      ];
    },
  };
}

type Projection = ReturnType<typeof createProjection>;

function createPixelCanvas(container: HTMLElement, grid: CellGrid) {
  const width = grid.cols * grid.cellSize;
  const height = grid.rows * grid.cellSize;
  const dpr = window.devicePixelRatio || 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  Object.assign(canvas.style, {
    width: `${width}px`,
    height: `${height}px`,
    display: "block",
    imageRendering: "pixelated",
    flexShrink: "0",
  });
  container.appendChild(canvas);
  const context = canvas.getContext("2d")!;
  context.imageSmoothingEnabled = false;

  // One buffer pixel per cell, scaled up without smoothing on present.
  const buffer = document.createElement("canvas");
  buffer.width = grid.cols;
  buffer.height = grid.rows;
  const bufferContext = buffer.getContext("2d")!;
  const image = bufferContext.createImageData(grid.cols, grid.rows);

  return {
    canvas,
    pixels: new Uint32Array(image.data.buffer),
    present() {
      bufferContext.putImageData(image, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(buffer, 0, 0, canvas.width, canvas.height);
    },
  };
}

function playReveal(onStep: (step: number) => void): () => void {
  const start = performance.now();
  let frame = 0;
  const tick = (now: number) => {
    const step = Math.min(
      BAYER_LEVELS,
      Math.floor(((now - start) / REVEAL_DURATION_MS) * BAYER_LEVELS) + 1,
    );
    onStep(step);
    if (step < BAYER_LEVELS) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

// Unit-vector helpers for great-circle math (lon/lat in degrees).
type Vec = [number, number, number];
const toVec = ({ lat, lon }: GeoPoint): Vec => [
  Math.cos(lat * DEG) * Math.cos(lon * DEG),
  Math.cos(lat * DEG) * Math.sin(lon * DEG),
  Math.sin(lat * DEG),
];
const fromVec = ([x, y, z]: Vec): GeoPoint => ({
  lon: Math.atan2(y, x) / DEG,
  lat: Math.asin(clamp(z, -1, 1)) / DEG,
});
const angleBetween = (a: Vec, b: Vec) =>
  Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
const slerp = (a: Vec, b: Vec, t: number): Vec => {
  const omega = angleBetween(a, b);
  if (omega < 1e-6) return a;
  const s = Math.sin(omega);
  const wa = Math.sin((1 - t) * omega) / s;
  const wb = Math.sin(t * omega) / s;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
};

export const distanceKm = (a: GeoPoint, b: GeoPoint) =>
  angleBetween(toVec(a), toVec(b)) * EARTH_KM;

const wrapDelta = (target: number, current: number) =>
  ((((target - current) % 360) + 540) % 360) - 180;

type GlobeInput = {
  focus: GeoPoint;
  home: GeoPoint | undefined;
  arcFrom: GeoPoint | null;
};

type GlobeState = {
  view: View;
  revealStep: number;
  arcKey: string;
  arcStart: number;
};

function renderGlobe(
  container: HTMLDivElement,
  { features: _features, countryMap }: World,
  getInput: () => GlobeInput,
  options: { fps: number; scale?: number; isStatic?: boolean },
): { dispose: () => void; redraw: () => void } {
  const reducedMotion = prefersReducedMotion();
  const width = Math.max(container.clientWidth, 1);
  const height = container.clientHeight || FALLBACK_HEIGHT;
  const radiusPx =
    options.scale ?? Math.max(12, (Math.min(width, height) / 2) * FIT_FRACTION);
  const cellSize = radiusPx >= LARGE_CELL_MIN_RADIUS_PX ? 3 : 2;
  const grid = createGrid(width, height, cellSize);
  const sphereRadius = radiusPx / cellSize;
  const isDetailed = sphereRadius >= DETAIL_MIN_RADIUS;
  const sphere: SphereCells = createSphereCells(grid, sphereRadius);
  const waves = isDetailed ? placeWaves(countryMap, 16, 13) : [];
  const { canvas, pixels, present } = createPixelCanvas(container, grid);

  const state: GlobeState = {
    view: { lon: 0, lat: 0 },
    revealStep: reducedMotion ? BAYER_LEVELS : 0,
    arcKey: "",
    arcStart: performance.now(),
  };

  const countries = new Uint16Array(grid.cellCount).fill(OFF_SPHERE);
  const seaMarks = new Uint8Array(grid.cellCount);
  const { cols } = grid;

  const sampleCountries = (projection: Projection) =>
    forEachCell(
      grid,
      (_col, _row, i) => {
        countries[i] =
          sphere.kind[i] === CellKind.Sphere
            ? projection.countryAtNormal(
                sphere.normalX[i],
                sphere.normalY[i],
                sphere.normalZ[i],
              )
            : OFF_SPHERE;
      },
      sphere.bounds,
    );

  // Single cells of land read as noise at this resolution.
  const dropIsolatedCells = () =>
    forEachCell(
      grid,
      (_col, _row, i) => {
        const country = countries[i];
        if (country === NO_COUNTRY || country === OFF_SPHERE) return;
        const hasSameNeighbor =
          countries[i - 1] === country ||
          countries[i + 1] === country ||
          countries[i - cols] === country ||
          countries[i + cols] === country;
        if (!hasSameNeighbor) countries[i] = NO_COUNTRY;
      },
      sphere.bounds,
    );

  const traceLine = (
    projection: Projection,
    { pointAt, arcLength, mark, dash }: GraticuleLine,
  ) => {
    const steps = Math.ceil(arcLength * projection.radius * 2);
    let previousCell = -1;
    let cellsCrossed = 0;
    for (let step = 0; step <= steps; step++) {
      const cell = projection.cellAt(...pointAt(step / steps));
      if (cell < 0) {
        previousCell = -1;
        continue;
      }
      if (cell === previousCell) continue;
      previousCell = cell;
      cellsCrossed++;
      const isInGap = cellsCrossed % (dash.on + dash.off) >= dash.on;
      if (!isInGap && countries[cell] === NO_COUNTRY) seaMarks[cell] = mark;
    }
  };

  const stampWave = (anchorCell: number) => {
    const left =
      (anchorCell % grid.cols) - Math.floor(WAVE_BITMAP[0].length / 2);
    const top =
      Math.floor(anchorCell / grid.cols) - Math.floor(WAVE_BITMAP.length / 2);
    forEachBitmapPixel(WAVE_BITMAP, (x, y) => {
      const cell = cellIndex(grid, left + x, top + y);
      if (cell >= 0 && countries[cell] === NO_COUNTRY) {
        seaMarks[cell] = SeaMark.Wave;
      }
    });
  };

  const markSea = (projection: Projection) => {
    seaMarks.fill(SeaMark.None);
    for (const line of GRATICULE_LINES) traceLine(projection, line);
    for (const [lon, lat] of waves) {
      const anchorCell = projection.cellAt(lon, lat, WAVE_MIN_VISIBILITY);
      if (anchorCell >= 0) stampWave(anchorCell);
    }
  };

  const cellPixel = (
    palette: Palette,
    index: number,
    col: number,
    row: number,
  ) => {
    if (
      state.revealStep < BAYER_LEVELS &&
      bayerRank(col, row) >= state.revealStep
    ) {
      return TRANSPARENT;
    }
    switch (sphere.kind[index]) {
      case CellKind.Outside:
        return TRANSPARENT;
      case CellKind.Limb:
        return palette.limb;
    }
    const country = countries[index];
    const isShaded = sphere.isShaded[index] === 1;
    if (country !== NO_COUNTRY) {
      if (isDetailed) {
        const touchesSea =
          countries[index - 1] === NO_COUNTRY ||
          countries[index + 1] === NO_COUNTRY ||
          countries[index - cols] === NO_COUNTRY ||
          countries[index + cols] === NO_COUNTRY;
        if (touchesSea) return palette.coast;
      }
      return isShaded ? palette.landShade : palette.land;
    }
    const mark = seaMarks[index];
    if (mark !== SeaMark.None) return palette.seaMarks[mark];
    return isShaded ? palette.seaShade : palette.sea;
  };

  const plot = (col: number, row: number, color: number) => {
    const index = cellIndex(grid, col, row);
    if (index >= 0) pixels[index] = color;
  };

  const plotCross = (col: number, row: number, color: number) => {
    plot(col, row, color);
    plot(col - 1, row, color);
    plot(col + 1, row, color);
    plot(col, row - 1, color);
    plot(col, row + 1, color);
  };

  const plotRing = (col: number, row: number, color: number) => {
    for (const [dx, dy] of [
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
    ]) {
      plot(col + dx, row + dy, color);
    }
  };

  const targetView = (input: GlobeInput): View => {
    let anchor: GeoPoint = input.focus;
    if (input.arcFrom) {
      const a = toVec(input.home ?? input.focus);
      const b = toVec(input.arcFrom);
      if (angleBetween(a, b) < ARC_MAX_PULL_DEG * DEG) {
        anchor = fromVec(slerp(a, b, ARC_PULL));
      }
    }
    return {
      lon: anchor.lon + VIEW_TILT_LON,
      lat: clamp(anchor.lat * 0.7 + VIEW_TILT_LAT, -70, 70),
    };
  };

  const drawArc = (
    projection: Projection,
    palette: Palette,
    input: GlobeInput,
    now: number,
  ) => {
    const home = input.home;
    const from = input.arcFrom;
    if (!home || !from) return;
    const a = toVec(from);
    const b = toVec(home);
    const omega = angleBetween(a, b);
    if (omega < 1e-3) return;
    const lift = Math.min(ARC_MAX_LIFT, 0.08 + omega * 0.12);
    const samples = Math.max(
      12,
      Math.ceil(omega * projection.radius * (1 + lift / 2)),
    );
    const elapsed = now - state.arcStart - ARC_DELAY_MS;
    const progress = reducedMotion ? 1 : clamp(elapsed / ARC_DURATION_MS, 0, 1);
    if (progress <= 0) return;
    const cellAtT = (t: number) => {
      const p = fromVec(slerp(a, b, t));
      return projection.cellXY(
        p.lon * DEG,
        p.lat * DEG,
        Math.sin(Math.PI * t) * lift,
      );
    };

    const last = Math.floor(progress * samples);
    for (let i = 0; i <= last; i++) {
      const isDash = (i >> 1) % 2 === 0;
      const cell = cellAtT(i / samples);
      if (!cell) continue;
      const isHead = !reducedMotion && progress < 1 && last - i < 6;
      if (isHead) plot(cell[0], cell[1], palette.accentSoft);
      else if (isDash) plot(cell[0], cell[1], palette.accent);
    }

    // The "shooting star": a bright head while drawing, then a slow pulse.
    let headT: number | null = null;
    if (!reducedMotion) {
      if (progress < 1) headT = progress;
      else {
        const sinceDone = now - state.arcStart - ARC_DELAY_MS - ARC_DURATION_MS;
        const pulse = (sinceDone % ARC_PULSE_PERIOD_MS) / ARC_PULSE_PERIOD_MS;
        if (pulse < 0.5) headT = pulse * 2;
      }
    }
    if (headT !== null) {
      const cell = cellAtT(headT);
      if (cell) {
        plot(cell[0], cell[1], palette.bone);
        plot(cell[0] + 1, cell[1], palette.bone);
        plot(cell[0], cell[1] + 1, palette.bone);
        plot(cell[0] + 1, cell[1] + 1, palette.bone);
      }
    }

    // Visitor end marker: hollow 3x3 square.
    const start = projection.cellXY(from.lon * DEG, from.lat * DEG);
    if (start) {
      plotRing(start[0], start[1], palette.bone);
    }
  };

  const drawHome = (
    projection: Projection,
    palette: Palette,
    input: GlobeInput,
    now: number,
  ) => {
    if (!input.home) return;
    const cell = projection.cellXY(input.home.lon * DEG, input.home.lat * DEG);
    if (!cell) return;
    const blinkOn = reducedMotion || Math.floor(now / BLINK_MS) % 2 === 0;
    plotCross(cell[0], cell[1], palette.accent);
    if (blinkOn) {
      plot(cell[0] - 2, cell[1] - 2, palette.accentSoft);
      plot(cell[0] + 2, cell[1] - 2, palette.accentSoft);
      plot(cell[0] - 2, cell[1] + 2, palette.accentSoft);
      plot(cell[0] + 2, cell[1] + 2, palette.accentSoft);
    }
  };

  const draw = (now = performance.now()) => {
    const input = getInput();
    const key = input.arcFrom
      ? `${input.arcFrom.lat},${input.arcFrom.lon}`
      : "";
    if (key !== state.arcKey) {
      state.arcKey = key;
      state.arcStart = now;
    }
    const palette = readPalette();
    const projection = createProjection(
      grid,
      state.view,
      sphereRadius,
      countryMap,
    );
    sampleCountries(projection);
    if (isDetailed) {
      dropIsolatedCells();
      markSea(projection);
    }
    forEachCell(grid, (col, row, index) => {
      pixels[index] = cellPixel(palette, index, col, row);
    });
    if (state.revealStep >= BAYER_LEVELS) {
      drawArc(projection, palette, input, now);
      drawHome(projection, palette, input, now);
    }
    present();
  };

  const snapView = () => {
    state.view = targetView(getInput());
  };
  snapView();
  draw();

  const teardown: Array<() => void> = [() => canvas.remove()];

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let dragLon = 0;
  let dragLat = 0;

  canvas.style.cursor = "grab";
  canvas.style.touchAction = "none";

  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.style.cursor = "grabbing";
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    dragLon = ((dragLon - dx * 0.45 + 540) % 360) - 180;
    dragLat = clamp(dragLat + dy * 0.45, -60, 60);
    const target = targetView(getInput());
    state.view = {
      lon: ((target.lon + dragLon + 540) % 360) - 180,
      lat: clamp(target.lat + dragLat, -75, 75),
    };
    draw();
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = "grab";
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {}
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  teardown.push(() => {
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
  });

  if (!reducedMotion) {
    teardown.push(
      playReveal((step) => {
        state.revealStep = step;
        draw();
      }),
    );
  }

  // Quantised to `fps`: the view eases toward its target in discrete steps.
  teardown.push(
    runWhileVisible(
      container,
      (now) => {
        if (dragging) return;
        dragLon *= 0.92;
        dragLat *= 0.92;
        if (Math.abs(dragLon) < 0.05) dragLon = 0;
        if (Math.abs(dragLat) < 0.05) dragLat = 0;
        const input = getInput();
        const target = targetView(input);
        const drift =
          options.isStatic || input.arcFrom || dragLon !== 0 || dragLat !== 0
            ? 0
            : DRIFT_DEG * Math.sin((now / DRIFT_PERIOD_MS) * 2 * Math.PI);
        state.view = {
          lon:
            state.view.lon +
            wrapDelta(target.lon + drift + dragLon, state.view.lon) * VIEW_EASE,
          lat:
            state.view.lat +
            (clamp(target.lat + dragLat, -75, 75) - state.view.lat) * VIEW_EASE,
        };
        draw(now);
      },
      1000 / options.fps,
    ),
  );

  return {
    dispose: () => teardown.forEach((dispose) => dispose()),
    redraw: () => {
      if (reducedMotion) snapView();
      draw();
    },
  };
}

const roundKm = (km: number) =>
  km >= 1000 ? Math.round(km / 100) * 100 : Math.round(km / 10) * 10;

const GlobeComponent = (props: Props) => {
  let mapContainer: HTMLDivElement | undefined;
  const [visitor, setVisitor] = createSignal<GeoPoint | null>(null);

  const input = (): GlobeInput => {
    const focus = props.focus ?? props.home ?? { lat: 20, lon: 0 };
    const arcFrom = props.arcFrom !== undefined ? props.arcFrom : visitor();
    return { focus, home: props.home, arcFrom };
  };

  onMount(() => {
    const container = mapContainer;
    if (!container) return;

    let handle: ReturnType<typeof renderGlobe> | undefined;
    let stopResizeWatch: (() => void) | undefined;
    let isDisposed = false;
    const abort = new AbortController();
    onCleanup(() => {
      isDisposed = true;
      abort.abort();
      handle?.dispose();
      stopResizeWatch?.();
    });

    createEffect(() => {
      input();
      props.isStatic;
      handle?.redraw();
    });

    if (props.fetchVisitor) {
      const root = container.parentElement ?? container;
      const announce = (detail: VisitorDetail) => {
        root.dataset.visitorStatus = detail.status;
        if (detail.km !== undefined) root.dataset.visitorKm = String(detail.km);
        root.dispatchEvent(
          new CustomEvent<VisitorDetail>("globe:visitor", {
            detail,
            bubbles: true,
          }),
        );
      };
      fetch("/api/visitor", { cache: "no-store", signal: abort.signal })
        .then((res): Promise<any> => (res.ok ? res.json() : Promise.resolve({})))
        .then((data) => {
          if (isDisposed) return;
          const point =
            typeof data?.lat === "number" && typeof data?.lon === "number"
              ? { lat: data.lat, lon: data.lon }
              : null;
          const km =
            point && props.home ? distanceKm(point, props.home) : undefined;
          const same =
            !!props.homeCountry &&
            data?.country?.code?.toUpperCase() ===
              props.homeCountry.toUpperCase();
          if (same) announce({ status: "same-country", km });
          else if (point && km !== undefined) {
            if (km < 100) announce({ status: "near", km });
            else {
              setVisitor(point);
              announce({ status: "far", km: roundKm(km) });
            }
          } else announce({ status: "unknown" });
        })
        .catch(() => {
          if (!isDisposed) announce({ status: "unknown" });
        });
    }

    void loadWorld().then((world) => {
      if (isDisposed) return;
      const mountGlobe = () => {
        handle?.dispose();
        handle = renderGlobe(container, world, input, {
          fps: props.fps ?? DEFAULT_FPS,
          scale: props.scale,
          isStatic: props.isStatic,
        });
      };
      mountGlobe();
      let lastSize = `${container.clientWidth}x${container.clientHeight}`;
      stopResizeWatch = observeResize(container, () => {
        const size = `${container.clientWidth}x${container.clientHeight}`;
        if (size === lastSize) return;
        lastSize = size;
        mountGlobe();
      });
    });
  });

  return (
    <div
      class={`flex flex-col justify-center items-center w-full h-full ${props.class ?? ""}`}
      aria-hidden="true"
    >
      <div
        class="w-full h-full flex justify-center items-center"
        ref={mapContainer}
      ></div>
    </div>
  );
};

export default GlobeComponent;
