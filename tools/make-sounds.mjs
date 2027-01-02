// Makes the built-in sound effects (SCR-821) from code, so they can be
// tuned and made again. Needs ffmpeg for the MP3s. Usage: node tools/make-sounds.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const RATE = 44100;
const OUT = new URL("../src/game/sound/builtin/", import.meta.url).pathname;

/** A repeatable noise source, -1 to 1. */
function noiseSource(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
}

const buffer = (seconds) => new Float64Array(Math.ceil(seconds * RATE));

/** Adds `fn(t)` from `at` seconds for `length` seconds. */
function add(out, at, length, fn) {
  const first = Math.floor(at * RATE);
  const n = Math.floor(length * RATE);
  for (let i = 0; i < n && first + i < out.length; i += 1) out[first + i] += fn(i / RATE);
}

/** A quick rise, then an exponential fall. */
const pluck = (t, attack, fall) => Math.min(1, t / attack) * Math.exp(-t / fall);
/** Rises and falls smoothly over `length`. */
const swell = (t, length) => Math.sin((Math.PI * t) / length) ** 2;
const sine = (f, t) => Math.sin(2 * Math.PI * f * t);

/** A mallet note: the pitch and two soft overtones. */
function note(out, at, freq, gain, fall = 0.18) {
  add(out, at, fall * 5, (t) => {
    const tone = sine(freq, t) + 0.25 * sine(freq * 2, t) + 0.08 * sine(freq * 3.98, t);
    return gain * tone * pluck(t, 0.006, fall);
  });
}

/** A band-pass filter (RBJ), one sample at a time; `freq` may change between samples. */
function bandpass(q) {
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x, freq) => {
    const w = (2 * Math.PI * freq) / RATE;
    const alpha = Math.sin(w) / (2 * q);
    const y = (alpha * x - alpha * x2 + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / (1 + alpha);
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** Filtered noise: a click, knock, scuff or whoosh. */
function hiss(out, at, length, { from, to = from, q = 2, gain, env, seed }) {
  const noise = noiseSource(seed);
  const filter = bandpass(q);
  add(out, at, length, (t) => gain * env(t) * filter(noise(), from + ((to - from) * t) / length));
}

function knock(out, at, freq, gain, seed) {
  add(out, at, 0.12, (t) => gain * sine(freq * (1 - t), t) * pluck(t, 0.002, 0.025));
  hiss(out, at, 0.05, {
    from: freq * 8,
    gain: gain * 1.5,
    env: (t) => pluck(t, 0.001, 0.008),
    seed,
  });
}

/** A latch clicks, then the door swings with a little air. */
function door(pitch, seed) {
  const out = buffer(0.65);
  knock(out, 0.01, 190 * pitch, 0.7, seed);
  knock(out, 0.075, 260 * pitch, 0.4, seed + 1);
  const air = { from: 320 * pitch, to: 900 * pitch, q: 1.2, gain: 0.5, seed: seed + 2 };
  hiss(out, 0.1, 0.5, { ...air, env: (t) => swell(t, 0.5) });
  return out;
}

function locked() {
  const out = buffer(0.55);
  for (const [at, f] of [
    [0.01, 170],
    [0.09, 150],
    [0.24, 165],
    [0.31, 130],
  ])
    knock(out, at, f, 0.7, 11 + Math.round(at * 100));
  return out;
}

/** Four light steps, each a little higher: going up. */
function stairs() {
  const out = buffer(1.25);
  [0, 1, 2, 3].forEach((i) => {
    knock(out, 0.02 + i * 0.27, 110 + i * 22, 0.6 - i * 0.05, 21 + i);
    note(out, 0.02 + i * 0.27, 262 * 2 ** ([0, 2, 4, 7][i] / 12), 0.12, 0.08);
  });
  return out;
}

/** Doors slide, a short hum, then the arrival ding. */
function elevator() {
  const out = buffer(2.7);
  const slide = { from: 700, to: 300, q: 1.5, gain: 0.45, seed: 31, env: (t) => swell(t, 0.5) };
  hiss(out, 0, 0.5, slide);
  add(out, 0.35, 1.3, (t) => {
    const hum = sine(78 + 14 * swell(t, 1.3), t) + 0.4 * sine(157, t);
    return 0.22 * hum * swell(t, 1.3);
  });
  note(out, 1.65, 1046.5, 0.4, 0.22);
  note(out, 1.65, 1318.5, 0.18, 0.2);
  return out;
}

/** Notes as [seconds, hertz, gain, fall]. */
function tune(seconds, notes) {
  const out = buffer(seconds);
  for (const [at, f, gain, fall] of notes) note(out, at, f, gain, fall);
  return out;
}

/** A mouse button going down and coming back, twice: a double click. */
function doubleClick() {
  const out = buffer(0.3);
  [
    [0.005, 1, 41],
    [0.06, 0.55, 42],
    [0.135, 1, 43],
    [0.19, 0.55, 44],
  ].forEach(([at, gain, seed]) => {
    const click = { from: 3400, q: 2.5, gain, seed, env: (t) => pluck(t, 0.0005, 0.004) };
    hiss(out, at, 0.03, click);
    add(out, at, 0.03, (t) => 0.25 * gain * sine(1250, t) * pluck(t, 0.0005, 0.005));
  });
  return out;
}

/** A creamy keyboard key: a low, rounded thock with little click to it. */
function keyClick() {
  const out = buffer(0.14);
  add(out, 0.004, 0.12, (t) => sine(210 - 500 * t, t) * pluck(t, 0.003, 0.022));
  hiss(out, 0.004, 0.06, {
    from: 950,
    q: 1.1,
    gain: 1.1,
    seed: 51,
    env: (t) => pluck(t, 0.002, 0.011),
  });
  return out;
}

const C5 = 523.25;
const up = (semitones) => C5 * 2 ** (semitones / 12);

// What the hands do in a minigame (SCR-1120): short, soft and low, since they repeat.

/** A rounded tap: a falling low tone with a breath of noise. */
function tap(freq, fall, noiseAt, seed) {
  const out = buffer(0.12);
  add(out, 0.003, 0.1, (t) => sine(freq * (1 - 2 * t), t) * pluck(t, 0.002, fall));
  hiss(out, 0.003, 0.04, {
    from: noiseAt,
    q: 1.2,
    gain: 0.8,
    seed,
    env: (t) => pluck(t, 0.001, 0.007),
  });
  return out;
}

/** Air or paper moving: noise that sweeps from one pitch to another. */
function sweep(length, from, to, seed, q = 1.2) {
  const out = buffer(length + 0.02);
  hiss(out, 0.005, length, { from, to, q, gain: 1, seed, env: (t) => swell(t, length) });
  return out;
}

/** Two quick pencil strokes. */
function scribble() {
  const out = buffer(0.2);
  [
    [0.005, 2600, 3400, 61],
    [0.08, 3200, 2200, 62],
  ].forEach(([at, from, to, seed]) => {
    hiss(out, at, 0.07, { from, to, q: 1.8, gain: 1, seed, env: (t) => swell(t, 0.07) });
  });
  return out;
}

/** A block dropping into its slot: a tap, then a small bright note. */
function snap() {
  const out = buffer(0.25);
  knock(out, 0.005, 240, 0.8, 63);
  note(out, 0.045, up(7), 0.25, 0.05);
  return out;
}

/** A plug seating: two clicks, then a rising pair of notes. */
function plug() {
  const out = buffer(0.45);
  knock(out, 0.005, 300, 0.6, 64);
  knock(out, 0.05, 420, 0.5, 65);
  note(out, 0.08, up(4), 0.35, 0.07);
  note(out, 0.14, up(9), 0.35, 0.08);
  return out;
}

/** A stapler: the press, the crunch and the spring back. */
function staple() {
  const out = buffer(0.25);
  knock(out, 0.005, 180, 1, 66);
  hiss(out, 0.02, 0.05, {
    from: 2400,
    q: 1.5,
    gain: 1.6,
    seed: 67,
    env: (t) => pluck(t, 0.001, 0.012),
  });
  knock(out, 0.085, 330, 0.35, 68);
  return out;
}

/** Something lifted off a shelf and tucked under the arm. */
function pickup() {
  const out = buffer(0.55);
  hiss(out, 0.005, 0.12, {
    from: 800,
    to: 2000,
    q: 1.2,
    gain: 0.9,
    seed: 70,
    env: (t) => swell(t, 0.12),
  });
  knock(out, 0.1, 210, 0.5, 71);
  note(out, 0.13, up(0), 0.4, 0.07);
  note(out, 0.21, up(7), 0.4, 0.11);
  return out;
}

/** A dull, low bump: that did not go. */
function thud() {
  const out = buffer(0.18);
  add(out, 0.003, 0.16, (t) => sine(120 - 250 * t, t) * pluck(t, 0.004, 0.035));
  return out;
}

/** A small splash: a plop, then drops. */
function splash() {
  const out = buffer(0.45);
  add(out, 0.005, 0.1, (t) => 0.6 * sine(260 + 3000 * t, t) * pluck(t, 0.004, 0.025));
  hiss(out, 0.03, 0.3, {
    from: 1900,
    to: 700,
    q: 1,
    gain: 1.2,
    seed: 69,
    env: (t) => pluck(t, 0.01, 0.07),
  });
  for (const [at, f] of [
    [0.19, 900],
    [0.27, 1150],
  ])
    add(out, at, 0.05, (t) => 0.2 * sine(f + 4000 * t, t) * pluck(t, 0.003, 0.012));
  return out;
}

// A perk in the Perks window (SCR-2610): enabled and disabled are notes, up and down; equipped and
// unequipped are a buckle, on and off.

/** A bright run upwards that ends on a ringing chord. */
function perkEnable() {
  return tune(0.9, [
    [0, up(2), 0.45, 0.07],
    [0.07, up(9), 0.45, 0.07],
    [0.14, up(14), 0.55, 0.2],
    [0.14, up(18), 0.3, 0.2],
  ]);
}

/** Two muted notes downwards over a low bump: it is put away. */
function perkDisable() {
  const out = tune(0.6, [
    [0, up(2), 0.5, 0.07],
    [0.12, up(-5), 0.5, 0.11],
  ]);
  add(out, 0.12, 0.2, (t) => 0.5 * sine(110 - 150 * t, t) * pluck(t, 0.004, 0.05));
  return out;
}

/** A buckle closing: a rising rustle, a hard click and one high ping. */
function perkEquip() {
  const out = buffer(0.5);
  const rise = { from: 700, to: 2600, q: 1.4, gain: 0.5, seed: 81, env: (t) => swell(t, 0.09) };
  hiss(out, 0.005, 0.09, rise);
  knock(out, 0.095, 380, 0.9, 82);
  note(out, 0.12, up(19), 0.35, 0.09);
  return out;
}

/** The buckle opening: a softer, lower click, then the rustle falls away. */
function perkUnequip() {
  const out = buffer(0.4);
  knock(out, 0.005, 250, 0.9, 83);
  const fall = { from: 2000, to: 500, q: 1.4, gain: 0.7, seed: 84, env: (t) => swell(t, 0.16) };
  hiss(out, 0.05, 0.16, fall);
  return out;
}

/** Name to [sound, peak]. */
const SOUNDS = {
  "app-open": [doubleClick(), 0.35],
  "ui-key": [keyClick(), 0.25],
  // A first find is a rising sparkle; one found before is a short pocketing pop.
  "collect-new": [
    tune(
      1.4,
      [0, 4, 7, 11, 12, 16]
        .map((s, i) => [i * 0.075, up(s + 12), 0.35, 0.12 + i * 0.02])
        .concat([[0, up(0), 0.4, 0.3]]),
    ),
    0.4,
  ],
  "collect-again": [
    tune(0.45, [
      [0, up(12), 0.4, 0.05],
      [0.07, up(19), 0.35, 0.08],
    ]),
    0.3,
  ],
  // A task item taken in hand: a rustle, then two warm notes.
  pickup: [pickup(), 0.4],
  start: [
    tune(0.45, [
      [0, up(-5), 0.5, 0.06],
      [0.08, up(2), 0.5, 0.09],
    ]),
    0.25,
  ],
  tap: [tap(230, 0.02, 1100, 52), 0.25],
  tick: [tap(520, 0.008, 2200, 53), 0.14],
  flip: [sweep(0.09, 1200, 3200, 54), 0.2],
  swish: [sweep(0.2, 600, 2100, 55), 0.22],
  scribble: [scribble(), 0.16],
  snap: [snap(), 0.35],
  plug: [plug(), 0.35],
  staple: [staple(), 0.45],
  thud: [thud(), 0.3],
  good: [
    tune(0.5, [
      [0, up(7), 0.5, 0.06],
      [0.08, up(14), 0.5, 0.1],
    ]),
    0.28,
  ],
  bad: [
    tune(0.55, [
      [0, up(-12), 0.5, 0.07],
      [0.11, up(-13), 0.5, 0.1],
    ]),
    0.28,
  ],
  splash: [splash(), 0.3],
  "perk-enable": [perkEnable(), 0.35],
  "perk-disable": [perkDisable(), 0.3],
  "perk-equip": [perkEquip(), 0.4],
  "perk-unequip": [perkUnequip(), 0.35],
  door: [door(1, 1), 0.5],
  "door-2": [door(1.18, 5), 0.45],
  "door-locked": [locked(), 0.5],
  stairs: [stairs(), 0.45],
  elevator: [elevator(), 0.45],
  mail: [
    tune(0.8, [
      [0, up(7), 0.5, 0.13],
      [0.13, up(12), 0.5, 0.16],
    ]),
    0.4,
  ],
  "task-done": [
    tune(0.85, [
      [0, up(0), 0.5, 0.1],
      [0.11, up(7), 0.6, 0.18],
    ]),
    0.45,
  ],
  points: [
    tune(
      0.6,
      [0, 4, 7, 12].map((s, i) => [i * 0.055, up(s + 12), 0.4, 0.07]),
    ),
    0.3,
  ],
  "minigame-win": [
    tune(1.3, [
      [0, up(0), 0.5, 0.1],
      [0.12, up(4), 0.5, 0.1],
      [0.24, up(7), 0.5, 0.1],
      [0.36, up(12), 0.6, 0.22],
      [0.36, up(4), 0.3, 0.22],
    ]),
    0.45,
  ],
  "minigame-miss": [
    tune(0.9, [
      [0, up(-5), 0.5, 0.14],
      [0.2, up(-9), 0.5, 0.18],
    ]),
    0.35,
  ],
  // The day's results (SCR-1782): a rising fanfare for a day passed, a sagging line for one not.
  "day-pass": [
    tune(1.6, [
      [0, up(0), 0.45, 0.16],
      [0.14, up(4), 0.45, 0.16],
      [0.28, up(7), 0.45, 0.16],
      [0.46, up(12), 0.55, 0.3],
      [0.46, up(7), 0.3, 0.3],
    ]),
    0.45,
  ],
  "day-fail": [
    tune(1.7, [
      [0, up(-2), 0.5, 0.2],
      [0.26, up(-3), 0.5, 0.2],
      [0.52, up(-4), 0.5, 0.2],
      [0.8, up(-11), 0.6, 0.42],
    ]),
    0.45,
  ],
  "meeting-start": [
    tune(1.35, [
      [0, up(9), 0.5, 0.14],
      [0.18, up(5), 0.5, 0.14],
      [0.5, up(9), 0.4, 0.14],
      [0.68, up(5), 0.4, 0.18],
    ]),
    0.45,
  ],
};

/** 16-bit PCM scaled to `peak`, with the last 10 ms faded out. */
function pcm(samples, peak) {
  const top = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const tail = RATE / 100;
  const out = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => {
    const fade = Math.min(1, (samples.length - i) / tail);
    out.writeInt16LE(Math.round((v / top) * peak * fade * 32767), i * 2);
  });
  return out;
}

mkdirSync(OUT, { recursive: true });
for (const [name, [samples, peak]] of Object.entries(SOUNDS)) {
  const input = ["-f", "s16le", "-ar", String(RATE), "-ac", "1", "-i", "pipe:0"];
  const output = ["-map_metadata", "-1", "-b:a", "96k", `${OUT}sfx-${name}.mp3`];
  execFileSync("ffmpeg", ["-v", "error", "-y", ...input, ...output], { input: pcm(samples, peak) });
}
console.log(`Wrote ${Object.keys(SOUNDS).length} sounds to ${OUT}`);
