/*
 * Real lunar phase calculation from a Date (no API, no fake data).
 * Reference new moon: 2000-01-06 18:14 UTC (JD 2451550.1).
 */
const SYNODIC_MONTH = 29.53058867;
const REF_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14, 0);

export interface MoonInfo {
  /** 0..1 through the lunation (0 = new, 0.5 = full). */
  cycle: number;
  /** 0..1 fraction of the disc illuminated. */
  illumination: number;
  /** 0..7 octant index. */
  octant: number;
  name: string;
  ageDays: number;
}

const NAMES = [
  "new moon",
  "waxing crescent",
  "first quarter",
  "waxing gibbous",
  "full moon",
  "waning gibbous",
  "third quarter",
  "waning crescent",
] as const;

export function getMoonInfo(date: Date = new Date()): MoonInfo {
  const days = (date.getTime() - REF_NEW_MOON_MS) / 86_400_000;
  const ageDays = ((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const cycle = ageDays / SYNODIC_MONTH;
  const illumination = (1 - Math.cos(cycle * Math.PI * 2)) / 2;
  const octant = Math.floor(((cycle + 1 / 16) % 1) * 8);
  return {
    cycle,
    illumination,
    octant,
    name: NAMES[octant],
    ageDays: Math.round(ageDays * 10) / 10,
  };
}

/** Pixel coordinates [dx, dy, ...] inside a disc of radius R matching the phase. */
export function moonPixels(R = 5, date: Date = new Date()): number[] {
  const { cycle } = getMoonInfo(date);
  const k = Math.cos(cycle * Math.PI * 2); // 1 new, 0 quarter, -1 full
  const waxing = cycle < 0.5;
  const px: number[] = [];

  for (let dy = -R; dy <= R; dy++) {
    const half = Math.sqrt(Math.max(0, R * R - dy * dy));
    for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R + 0.8) continue;
      // Terminator x at this row:
      const term = k * half;
      const lit = waxing ? dx >= term : dx <= -term;
      if (lit) px.push(dx + R, dy + R);
    }
  }
  return px;
}
