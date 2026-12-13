type Tone = {
  freq: number;
  to?: number;
  type?: OscillatorType;
  at?: number;
  peak?: number;
  attack?: number;
  decay: number;
};

/* Shared: browsers cap how many contexts a document may open. */
let ctx: AudioContext | null = null;

function audio(): AudioContext {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function voice({
  freq,
  to,
  type = "sine",
  at = 0,
  peak = 0.1,
  attack,
  decay,
}: Tone) {
  const c = audio();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = type;

  const t = c.currentTime + at;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + decay);
  gain.gain.setValueAtTime(attack ? 0 : peak, t);
  if (attack) gain.gain.linearRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
  osc.start(t);
  osc.stop(t + decay);
}

export function play(tones: Tone[]) {
  if (localStorage.getItem("soundEnabled") !== "true") return;
  try {
    tones.forEach(voice);
  } catch {}
}

export const CHIME: Tone[] = [440, 554, 659].map((freq, i) => ({
  freq,
  type: "triangle",
  at: i * 0.055,
  peak: 0.09,
  attack: 0.01,
  decay: 0.18,
}));

export const HEARTBEAT: Tone[] = [0, 0.18].map((at) => ({
  freq: 80,
  at,
  peak: 0.18,
  decay: 0.12,
}));

export const CARD_HOVER: Tone[] = [
  { freq: 1100, to: 500, peak: 0.12, decay: 0.018 },
];

/* Opt-in lo-fi cassette arpeggio loop (D minor 9 pentatonic). */
const TAPE_NOTES = [293.66, 349.23, 440, 523.25, 659.25, 523.25, 440, 329.63];
let tapeTimer: number | null = null;
let tapeStep = 0;

export function isCassettePlaying(): boolean {
  return tapeTimer !== null;
}

export function startCassetteLoop() {
  if (tapeTimer !== null) return;
  const tick = () => {
    const freq = TAPE_NOTES[tapeStep % TAPE_NOTES.length];
    const bass = TAPE_NOTES[0] / 2;
    try {
      voice({ freq, type: "triangle", peak: 0.045, attack: 0.02, decay: 0.42 });
      if (tapeStep % 4 === 0) {
        voice({ freq: bass, type: "sine", peak: 0.055, attack: 0.03, decay: 0.9 });
      }
    } catch {}
    tapeStep++;
  };
  tick();
  tapeTimer = window.setInterval(tick, 420);
}

export function stopCassetteLoop() {
  if (tapeTimer === null) return;
  window.clearInterval(tapeTimer);
  tapeTimer = null;
}
