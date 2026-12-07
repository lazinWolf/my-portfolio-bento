/** Accent "moods". The class goes on <body>; "bone" is the default (no class). */
export const MOODS = [
  { id: "bone", label: "Bone", swatch: "#ecebe6" },
  { id: "blood", label: "Blood", swatch: "#b3262e" },
  { id: "moon", label: "Moon", swatch: "#a9bfd6" },
  { id: "ember", label: "Ember", swatch: "#c98a3a" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

export const MOOD_KEY = "mood";
export const MOOD_EVENT = "moodchange";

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

export function applyAppearance(body: HTMLElement = document.body) {
  let mood: MoodId = "bone";
  try {
    mood = getMood();
  } catch {}
  body.classList.remove(...MOOD_CLASSES);
  if (mood !== "bone") body.classList.add(`mood-${mood}`);
}
