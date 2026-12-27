// The synthesizer behind the music made in code: instruments, the room and the loudness
// measure. Used by tools/make-music.mjs (menu tracks) and tools/make-world-music.mjs (worlds).
import { spawnSync } from "node:child_process";

export const RATE = 44100;
export const TAU = 2 * Math.PI;
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** A repeatable noise source, -1 to 1. */
export function noiseSource(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
}

/** A band-pass filter (RBJ) at one frequency. */
export function bandpass(freq, q) {
  const w = (TAU * freq) / RATE;
  const alpha = Math.sin(w) / (2 * q);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = (alpha * x - alpha * x2 + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / (1 + alpha);
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** A stereo loop of `bars` bars of four beats, with a dry and an echo send. */
export function loop(bpm, bars, swing) {
  const beat = 60 / bpm;
  const n = Math.round(bars * 4 * beat * RATE);
  const pair = () => [new Float64Array(n), new Float64Array(n)];
  const dry = pair();
  const send = pair();
  const jitter = noiseSource(7);

  /** Seconds of a beat; off-beat eighths come late by the swing. */
  const time = (b) => {
    const whole = Math.floor(b);
    const part = b - whole;
    const swung = part < 0.5 ? (part / 0.5) * swing : swing + ((part - 0.5) / 0.5) * (1 - swing);
    return (whole + swung) * beat;
  };

  /**
   * Adds `fn(t)` for `length` seconds from beat `b`, `pan` from -1 (left) to 1, with `echo` of it
   * sent to the room. A few milliseconds either way keep it from sounding like a machine.
   */
  const play = (b, length, fn, { pan = 0, echo = 0.2, loose = 0.004 } = {}) => {
    const first = Math.round((time(b) + jitter() * loose) * RATE);
    const count = Math.floor(length * RATE);
    const left = Math.cos(((pan + 1) * Math.PI) / 4);
    const right = Math.sin(((pan + 1) * Math.PI) / 4);
    const release = 0.012 * RATE;
    for (let i = 0; i < count; i += 1) {
      const v = fn(i / RATE) * Math.min(1, (count - i) / release);
      const at = (((first + i) % n) + n) % n;
      dry[0][at] += v * left;
      dry[1][at] += v * right;
      send[0][at] += v * left * echo;
      send[1][at] += v * right * echo;
    }
  };
  return { n, beat, play, dry, send };
}

// ---- Instruments. Each takes (track, beat, midi, beats held, loudness, options). ----

/** Felt piano: slightly stretched overtones, two strings a hair apart, a soft hammer. */
export function felt(t, b, midi, beats, vel, opts) {
  const f = hz(midi);
  const held = beats * t.beat;
  const ring = 1.7 * 2 ** ((60 - midi) / 30);
  const hammer = noiseSource(midi * 31 + 1);
  const thud = bandpass(Math.min(2500, f * 3), 1);
  const partials = [1, 2, 3, 4, 5, 6].map((k) => ({
    w: TAU * f * k * Math.sqrt(1 + 0.0004 * k * k),
    a: (1 / k ** 1.9) * (k === 1 ? 1 : 0.9),
    d: ring / (1 + 0.6 * (k - 1)),
  }));
  t.play(
    b,
    held + 0.35,
    (s) => {
      let v = 0;
      for (const p of partials)
        v +=
          p.a * Math.exp(-s / p.d) * (Math.sin(p.w * s) + Math.sin(p.w * 1.0017 * s + 0.6)) * 0.5;
      v += 0.5 * thud(hammer()) * Math.exp(-s / 0.012);
      const damp = s > held ? Math.exp(-(s - held) / 0.09) : 1;
      return vel * v * damp * Math.min(1, s / 0.008);
    },
    opts,
  );
}

/** A plucked string (Karplus-Strong): `soft` rounds the attack, `ring` is how long it sounds. */
export function string(t, b, midi, vel, { ring, soft, pick = 0.2, ...opts }) {
  const period = RATE / hz(midi) - 0.5;
  const size = Math.ceil(period) + 2;
  const line = new Float64Array(size);
  const noise = noiseSource(midi * 97 + Math.round(b * 16));
  let low = 0;
  const burst = Math.floor(period);
  const shape = new Float64Array(burst);
  for (let i = 0; i < burst; i += 1) {
    low += (1 - soft) * (noise() - low);
    shape[i] = low;
  }
  const notch = Math.max(1, Math.floor(burst * pick));
  const mean = shape.reduce((a, v) => a + v, 0) / burst;
  const seed = shape.map((v, i) => v - mean - (shape[(i + burst - notch) % burst] - mean));
  const top = seed.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const loss = Math.exp(-1 / (ring * hz(midi)));
  let w = 0;
  let previous = 0;
  let i = 0;
  t.play(
    b,
    ring * 3,
    (s) => {
      let read = w - period;
      if (read < 0) read += size;
      const a = Math.floor(read);
      const frac = read - a;
      const out = line[a] * (1 - frac) + line[(a + 1) % size] * frac;
      const excite = i < burst ? seed[i] / top : 0;
      line[w] = excite + loss * 0.5 * (out + previous);
      previous = out;
      w = (w + 1) % size;
      i += 1;
      return vel * out * Math.min(1, s / 0.002);
    },
    opts,
  );
}

export const pizz = (t, b, midi, vel, opts) =>
  string(t, b, midi, vel, { ring: 0.22, soft: 0.55, pick: 0.3, ...opts });
export const guitar = (t, b, midi, vel, opts) =>
  string(t, b, midi, vel, { ring: 0.4, soft: 0.7, pick: 0.15, ...opts });

/** Upright bass: a plucked body with a finger thump. */
export function upright(t, b, midi, beats, vel) {
  const f = hz(midi);
  const held = beats * t.beat;
  const finger = noiseSource(midi + Math.round(b * 8));
  const thump = bandpass(420, 1.2);
  t.play(
    b,
    held + 0.1,
    (s) => {
      const p = TAU * f * s;
      const tone =
        Math.sin(p) * Math.exp(-s / 0.9) +
        0.5 * Math.sin(2 * p) * Math.exp(-s / 0.35) +
        0.22 * Math.sin(3 * p) * Math.exp(-s / 0.18);
      const damp = s > held ? Math.exp(-(s - held) / 0.03) : 1;
      return (
        vel * (tone * Math.min(1, s / 0.012) + 0.6 * thump(finger()) * Math.exp(-s / 0.02)) * damp
      );
    },
    { echo: 0.05 },
  );
}

/** Electric piano: two-operator FM with a little tine on the attack and a slow sway left and right. */
export function electric(t, b, midi, beats, vel, { pan = 0, ...opts } = {}) {
  const f = hz(midi);
  const held = beats * t.beat;
  const ring = 2.2 * 2 ** ((60 - midi) / 36);
  for (const [side, detune, rate] of [
    [-0.35, 0.9988, 0],
    [0.35, 1.0012, Math.PI],
  ]) {
    t.play(
      b,
      held + 0.3,
      (s) => {
        const p = TAU * f * detune * s;
        const index = 0.35 + 1.4 * vel * Math.exp(-s / 0.3);
        const bark = Math.sin(p + index * Math.sin(p));
        const tine = 0.12 * Math.sin(p * 7.02) * Math.exp(-s / 0.05);
        const sway = 1 + 0.18 * Math.sin(TAU * 3.4 * s + rate);
        const damp = s > held ? Math.exp(-(s - held) / 0.08) : 1;
        return (
          0.6 * vel * (bark + tine) * sway * Math.exp(-s / ring) * damp * Math.min(1, s / 0.006)
        );
      },
      { pan: Math.max(-1, Math.min(1, pan + side)), ...opts, loose: 0 },
    );
  }
}

/** Vibraphone: a pure bar with a high fourth harmonic and the motor's slow tremble. */
export function vibes(t, b, midi, vel, opts) {
  const f = hz(midi);
  t.play(
    b,
    2.4,
    (s) => {
      const p = TAU * f * s;
      const bar = Math.sin(p) + 0.18 * Math.sin(4 * p) * Math.exp(-s / 0.18);
      const tremble = 1 - 0.28 * (0.5 + 0.5 * Math.sin(TAU * 5.2 * s));
      return vel * bar * tremble * Math.exp(-s / 0.75) * Math.min(1, s / 0.004);
    },
    opts,
  );
}

/** Marimba: a short wooden note. */
export function marimba(t, b, midi, vel, opts) {
  const f = hz(midi);
  const fall = 0.28 * 2 ** ((60 - midi) / 24);
  t.play(
    b,
    fall * 6,
    (s) => {
      const p = TAU * f * s;
      const v =
        Math.sin(p) * Math.exp(-s / fall) + 0.22 * Math.sin(3.93 * p) * Math.exp(-s / (fall / 5));
      return vel * v * Math.min(1, s / 0.003);
    },
    opts,
  );
}

/** Round synth bass: a sine with a little warmth that closes up. */
export function synthBass(t, b, midi, beats, vel) {
  const f = hz(midi);
  const held = beats * t.beat;
  t.play(
    b,
    held + 0.08,
    (s) => {
      const p = TAU * f * s;
      const warm = Math.exp(-s / 0.16);
      const v = Math.sin(p) + warm * (0.45 * Math.sin(2 * p) + 0.2 * Math.sin(3 * p));
      const damp = s > held ? Math.exp(-(s - held) / 0.025) : 1;
      return vel * v * damp * Math.min(1, s / 0.01) * (0.75 + 0.25 * Math.exp(-s / 0.5));
    },
    { echo: 0, loose: 0 },
  );
}

/** A soft wide chord that swells, under the second part of Window Seat. */
export function pad(t, b, notes, beats, vel) {
  const length = beats * t.beat;
  notes.forEach((midi, i) => {
    const f = hz(midi);
    for (const [pan, detune] of [
      [-0.7, 0.997],
      [0.7, 1.003],
    ]) {
      t.play(
        b,
        length + 0.5,
        (s) => {
          const p = TAU * f * detune * s + i;
          const env = Math.min(1, s / 0.7) * Math.min(1, Math.max(0, (length + 0.5 - s) / 0.7));
          return vel * env * (Math.sin(p) + 0.18 * Math.sin(2 * p));
        },
        { pan, echo: 0.3, loose: 0 },
      );
    }
  });
}

/** Filtered noise with a shape: the drums and the office. */
export function hit(t, b, length, freq, q, vel, env, opts) {
  const noise = noiseSource(Math.round(b * 960 + freq));
  const filter = bandpass(freq, q);
  t.play(b, length, (s) => vel * env(s) * filter(noise()), opts);
}

export const fade =
  (fall, attack = 0.001) =>
  (s) =>
    Math.min(1, s / attack) * Math.exp(-s / fall);

/** A brush dragged over the snare, and a tap of it. */
export const brushSweep = (t, b, vel) =>
  hit(t, b, t.beat * 0.95, 2600, 0.7, vel, (s) => Math.sin((Math.PI * s) / (t.beat * 0.95)) ** 2, {
    pan: 0.15,
  });
export const brushTap = (t, b, vel) =>
  hit(t, b, 0.2, 1900, 0.8, vel, fade(0.05, 0.004), { pan: 0.15 });
export const hat = (t, b, vel, fall = 0.025) =>
  hit(t, b, fall * 5, 7200, 1.2, vel, fade(fall), { pan: 0.3 });

export function kick(t, b, vel) {
  t.play(
    b,
    0.25,
    (s) => vel * Math.sin(TAU * (52 * s + 1.4 * (1 - Math.exp(-s / 0.028)))) * fade(0.09, 0.004)(s),
    { echo: 0, loose: 0 },
  );
}

/** A wooden rim: the drum machine's backbeat. */
export function rim(t, b, vel) {
  t.play(b, 0.08, (s) => vel * Math.sin(TAU * 820 * s) * fade(0.012)(s), { pan: -0.15 });
  hit(t, b, 0.06, 2300, 2, vel * 1.4, fade(0.01), { pan: -0.15 });
}

// The office, used as quiet percussion.
export function penClick(t, b, vel) {
  hit(t, b, 0.03, 3600, 3, vel, fade(0.004), { pan: -0.5 });
  hit(t, b + 0.16, 0.03, 2900, 3, vel * 0.7, fade(0.004), { pan: -0.5 });
}
export function stapler(t, b, vel) {
  hit(t, b, 0.05, 1500, 2, vel, fade(0.012), { pan: 0.5 });
  hit(t, b + 0.12, 0.09, 700, 2, vel * 1.3, fade(0.022), { pan: 0.5 });
}
export function deskBell(t, b, vel) {
  const f = hz(96);
  t.play(
    b,
    1.4,
    (s) => vel * (Math.sin(TAU * f * s) + 0.3 * Math.sin(TAU * f * 2.71 * s)) * fade(0.35)(s),
    { pan: 0.45, echo: 0.3 },
  );
}
export function typeKey(t, b, vel) {
  hit(t, b, 0.04, 1200, 1.5, vel, fade(0.008), { pan: -0.4 });
}

// ---- New instruments. ----

/** Additive note with harmonics [amp...], vibrato, attack/release, optional pitch bend (semitones). */
export function tone(
  t,
  b,
  midi,
  beats,
  vel,
  harm,
  {
    attack = 0.02,
    release = 0.06,
    vib = 0,
    rate = 5.2,
    decay = 0,
    bend = null,
    breath = 0,
    detune = [1],
    ...opts
  } = {},
) {
  const f = hz(midi);
  const held = beats * t.beat;
  const air = noiseSource(midi * 13 + Math.round(b * 8));
  const hiss = bandpass(Math.min(6000, f * 2), 1.5);
  const phase = detune.map((_, i) => i * 1.7);
  t.play(
    b,
    held + release * 3,
    (s) => {
      const semis =
        (bend ? bend(s / held) : 0) + vib * Math.sin(TAU * rate * s) * Math.min(1, s / 0.3);
      const step = (TAU * f * 2 ** (semis / 12)) / RATE;
      let v = 0;
      detune.forEach((d, j) => {
        phase[j] += step * d;
        for (let k = 0; k < harm.length; k += 1)
          if (f * (k + 1) < 9000) v += harm[k] * Math.sin(phase[j] * (k + 1));
      });
      v /= detune.length;
      if (breath) v += breath * hiss(air());
      const env =
        Math.min(1, s / attack) *
        (s > held ? Math.exp(-(s - held) / release) : 1) *
        (decay ? Math.exp(-s / decay) : 1);
      return vel * v * env;
    },
    opts,
  );
}
export const clarinet = (t, b, m, n, v, o) =>
  tone(t, b, m, n, v, [1, 0.03, 0.5, 0.03, 0.25, 0.02, 0.1], { attack: 0.035, vib: 0.08, ...o });
export const recorder = (t, b, m, n, v, o) =>
  tone(t, b, m, n, v, [1, 0.12, 0.16, 0.03], { attack: 0.03, vib: 0.14, breath: 0.12, ...o });
export const bassoon = (t, b, m, n, v, o) =>
  tone(t, b, m, n, v, [0.6, 1, 0.8, 0.45, 0.25, 0.2, 0.1, 0.07], {
    attack: 0.025,
    release: 0.04,
    ...o,
  });
export const brass = (t, b, m, n, v, o) =>
  tone(t, b, m, n, v, [0.35, 0.55, 0.8, 1, 0.75, 0.5, 0.3, 0.18, 0.1], {
    attack: 0.04,
    vib: 0.15,
    ...o,
  });
export const accordion = (t, b, m, n, v, o) =>
  tone(t, b, m, n, v, [1, 0.6, 0.45, 0.3, 0.22, 0.15, 0.1, 0.06], {
    attack: 0.05,
    detune: [0.996, 1.004],
    ...o,
  });
export const organ = (t, b, m, n, v, o) =>
  tone(t, b, m, n, v, [1, 0.6, 0.35, 0.3, 0, 0.15, 0, 0.1], {
    attack: 0.01,
    vib: 0.1,
    rate: 6.4,
    ...o,
  });
export const square = (t, b, m, n, v, o = {}) =>
  tone(t, b, m, n, v, [1, 0, 0.33, 0, 0.2, 0, 0.14, 0, 0.11, 0, 0.09], {
    attack: 0.002,
    release: 0.008,
    loose: 0,
    echo: 0.08,
    ...o,
  });
export const pulse = (t, b, m, n, v, o = {}) =>
  tone(
    t,
    b,
    m,
    n,
    v,
    Array.from({ length: 12 }, (_, k) => Math.sin(Math.PI * (k + 1) * 0.25) / (k + 1)),
    { attack: 0.002, release: 0.008, loose: 0, echo: 0.1, ...o },
  );
export const triangle = (t, b, m, n, v) =>
  tone(t, b, m, n, v, [1, 0, -0.11, 0, 0.04, 0, -0.02], {
    attack: 0.002,
    release: 0.008,
    loose: 0,
    echo: 0,
  });
export const synthLead = (t, b, m, n, v, o) =>
  tone(t, b, m, n, v, [1, 0.5, 0.33, 0.22, 0.15, 0.1], {
    attack: 0.015,
    release: 0.12,
    detune: [0.997, 1, 1.003],
    echo: 0.3,
    ...o,
  });

/** A struck bar or bell: partials [ratio, amp], falling away. */
export function bell(t, b, midi, vel, partials, fall, opts) {
  const f = hz(midi);
  t.play(
    b,
    fall * 4,
    (s) => {
      let v = 0;
      for (const [r, a] of partials)
        if (f * r < 12000)
          v += a * Math.sin(TAU * f * r * s) * Math.exp((-s * Math.sqrt(r)) / fall);
      return vel * v * Math.min(1, s / 0.002);
    },
    opts,
  );
}
export const glock = (t, b, m, v, o) =>
  bell(
    t,
    b,
    m,
    v,
    [
      [1, 1],
      [2.76, 0.25],
      [5.4, 0.08],
    ],
    0.5,
    o,
  );
export const celesta = (t, b, m, v, o) =>
  bell(
    t,
    b,
    m,
    v,
    [
      [1, 1],
      [2, 0.25],
      [4, 0.12],
    ],
    0.5,
    o,
  );
export const toy = (t, b, m, v, o) =>
  bell(
    t,
    b,
    m,
    v,
    [
      [1, 1],
      [3.01, 0.35],
      [6.2, 0.15],
    ],
    0.3,
    o,
  );

export const harpsi = (t, b, m, v, o) =>
  string(t, b, m, v, { ring: 0.35, soft: 0.1, pick: 0.08, ...o });
export const surf = (t, b, m, v, o) => {
  string(t, b, m, v, { ring: 0.5, soft: 0.25, pick: 0.12, echo: 0.45, ...o });
  string(t, b + 0.02, m + 0.06, v * 0.5, { ring: 0.4, soft: 0.3, pick: 0.2, echo: 0.45, ...o });
};

/** Wordless singers: harmonics shaped by two or three vowel formants, a few detuned voices. */
export const VOWELS = {
  oo: [
    [320, 1],
    [800, 0.25],
  ],
  oh: [
    [480, 1],
    [850, 0.5],
    [2600, 0.05],
  ],
  ah: [
    [750, 1],
    [1150, 0.6],
    [2700, 0.12],
  ],
  mm: [
    [270, 1],
    [1100, 0.06],
  ],
  eh: [
    [500, 0.8],
    [1800, 0.55],
    [2500, 0.15],
  ],
};
export function sing(t, b, midi, beats, vel, vowel, { pan = 0, attack = 0.07, ...opts } = {}) {
  const f = hz(midi);
  const harm = [];
  for (let k = 1; k * f < 4000; k += 1) {
    const shape = VOWELS[vowel].reduce(
      (a, [c, g]) => a + g / (1 + ((k * f - c) / (60 + c * 0.08)) ** 2),
      0.015,
    );
    harm.push(shape / k ** 0.5);
  }
  const top = harm.reduce((a, v) => a + v, 0);
  const norm = harm.map((v) => v / top);
  [
    [-0.5, 0.996, 4.8],
    [0, 1, 5.5],
    [0.5, 1.004, 5.1],
  ].forEach(([side, d, rate]) =>
    tone(t, b, midi, beats, vel * 0.8, norm, {
      attack,
      release: 0.09,
      vib: 0.18,
      rate,
      detune: [d],
      breath: 0.03,
      pan: Math.max(-1, Math.min(1, pan + side)),
      echo: 0.35,
      loose: 0.012,
      ...opts,
    }),
  );
}
/** A short shout: "hup", "hey", "ha". */
export const shout = (t, b, notes, vel, vowel, rise = 1) =>
  notes.forEach((m) =>
    sing(t, b, m, 0.28, vel, vowel, {
      attack: 0.012,
      bend: (x) => rise * Math.min(1, x * 2) - rise,
    }),
  );

export const knock = (t, b, vel, f = 210, pan = -0.2) => {
  t.play(b, 0.12, (s) => vel * Math.sin(TAU * f * s) * fade(0.025)(s), { pan });
  hit(t, b, 0.04, f * 4, 2, vel, fade(0.007), { pan });
};
export const wood = (t, b, vel) => knock(t, b, vel, 950, 0.4);
export const snap = (t, b, vel) => hit(t, b, 0.08, 2100, 1.6, vel, fade(0.018), { pan: 0.35 });
export const clap = (t, b, vel) =>
  [0, 0.025, 0.05].forEach((d) => hit(t, b + d, 0.1, 1400, 1, vel, fade(0.02), { pan: -0.1 }));
export const snare = (t, b, vel) => {
  hit(t, b, 0.18, 1800, 0.6, vel, fade(0.05));
  knock(t, b, vel * 0.25, 190, 0);
};
export const tambourine = (t, b, vel) =>
  hit(t, b, 0.12, 8000, 2, vel, fade(0.03, 0.008), { pan: 0.45 });
export const tick = (t, b, vel, high) =>
  hit(t, b, 0.03, high ? 4200 : 3000, 5, vel, fade(0.005), { pan: -0.5 });

// ---- The room, the level and the file. ----

/** A small warm room (comb and all-pass filters), run round the loop until it has settled. */
export function room(input, combs, passes) {
  const n = input.length;
  const out = new Float64Array(n);
  const lines = combs.map((size) => ({ buf: new Float64Array(size), i: 0, low: 0 }));
  const all = passes.map((size) => ({ buf: new Float64Array(size), i: 0 }));
  for (let turn = 0; turn < 2; turn += 1) {
    for (let at = 0; at < n; at += 1) {
      let v = 0;
      for (const c of lines) {
        const y = c.buf[c.i];
        c.low = y * 0.6 + c.low * 0.4;
        c.buf[c.i] = input[at] + c.low * 0.78;
        c.i = (c.i + 1) % c.buf.length;
        v += y;
      }
      v /= lines.length;
      for (const a of all) {
        const y = a.buf[a.i];
        const x = v + y * 0.5;
        a.buf[a.i] = x;
        a.i = (a.i + 1) % a.buf.length;
        v = y - x * 0.5;
      }
      out[at] = v;
    }
  }
  return out;
}

/** Interleaved float stereo: dry plus room, with the rumble below 30 Hz taken off. */
export function mix(t) {
  const wet = [
    room(t.send[0], [1557, 1617, 1491, 1422], [225, 556]),
    room(t.send[1], [1580, 1640, 1514, 1445], [248, 579]),
  ];
  const out = new Float32Array(t.n * 2);
  const keep = Math.exp((-TAU * 30) / RATE);
  for (let ch = 0; ch < 2; ch += 1) {
    let x1 = 0;
    let y = 0;
    for (let turn = 0; turn < 2; turn += 1) {
      for (let i = 0; i < t.n; i += 1) {
        const x = t.dry[ch][i] + wet[ch][i] * 1.1;
        y = x - x1 + keep * y;
        x1 = x;
        out[i * 2 + ch] = y;
      }
    }
  }
  return out;
}

export const raw = ["-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", "pipe:0"];

/** Integrated loudness in LUFS. */
export function loudness(samples) {
  const r = spawnSync("ffmpeg", ["-hide_banner", ...raw, "-af", "ebur128", "-f", "null", "-"], {
    input: Buffer.from(samples.buffer),
    maxBuffer: 1 << 26,
  });
  const found = [...String(r.stderr).matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  if (!found) throw new Error("ffmpeg gave no loudness");
  return Number(found[1]);
}
