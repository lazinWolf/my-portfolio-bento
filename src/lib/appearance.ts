/** Accent "moods" + candle ritual. Classes go on <body>; "bone" is the default. */
export const MOODS = [
  { id: "bone", label: "Bone", swatch: "#ecebe6" },
  { id: "blood", label: "Blood", swatch: "#b3262e" },
  { id: "moon", label: "Moon", swatch: "#a9bfd6" },
  { id: "ember", label: "Ember", swatch: "#c98a3a" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

export const MOOD_KEY = "mood";
export const MOOD_EVENT = "moodchange";
export const CANDLE_KEY = "candleLit";
export const CANDLE_EVENT = "candlechange";

const MOOD_CLASSES = MOODS.map((m) => `mood-${m.id}`);

export function getMood(): MoodId {
  const stored = localStorage.getItem(MOOD_KEY);
  return MOODS.some((m) => m.id === stored) ? (stored as MoodId) : "bone";
}

export function setMood(id: MoodId) {
  localStorage.setItem(MOOD_KEY, id);
  applyAppearance();
  document.dispatchEvent(new CustomEvent(MOOD_EVENT, { detail: { mood: id } }));
}

export function isCandleLit(): boolean {
  try {
    return localStorage.getItem(CANDLE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setCandleLit(lit: boolean) {
  try {
    localStorage.setItem(CANDLE_KEY, String(lit));
  } catch {}
  applyAppearance();
  document.dispatchEvent(new CustomEvent(CANDLE_EVENT, { detail: { lit } }));
}

export function toggleCandle(): boolean {
  const next = !isCandleLit();
  setCandleLit(next);
  return next;
}

export function applyAppearance(body: HTMLElement = document.body) {
  let mood: MoodId = "bone";
  try {
    mood = getMood();
  } catch {}
  body.classList.remove(...MOOD_CLASSES);
  if (mood !== "bone") body.classList.add(`mood-${mood}`);
  body.classList.toggle("candle-lit", isCandleLit());
}
