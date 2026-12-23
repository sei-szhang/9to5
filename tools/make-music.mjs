// Makes Claude's two main menu tracks from code (SCR-1170), after the brief in
// docs/prompts/main-menu-music.md, so they can be tuned and made again. Needs ffmpeg.
// Usage: node tools/make-music.mjs
//
// "Paper Trail" is all strings and wood (felt piano, pizzicato, muted guitar, upright bass,
// brushes). "Window Seat" is electric and metal (electric piano, vibraphone, marimba, synth bass,
// soft drum machine). Everything is written into a buffer that wraps at the end, and the room echo
// is run round the loop, so each track repeats without a seam.
import { execFileSync, spawnSync } from "node:child_process";

const RATE = 44100;
const OUT = new URL("../src/game/sound/builtin/", import.meta.url).pathname;
const TAU = 2 * Math.PI;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** A repeatable noise source, -1 to 1. */
function noiseSource(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
}

/** A band-pass filter (RBJ) at one frequency. */
function bandpass(freq, q) {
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
function loop(bpm, bars, swing) {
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
function felt(t, b, midi, beats, vel, opts) {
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
function string(t, b, midi, vel, { ring, soft, pick = 0.2, ...opts }) {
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

const pizz = (t, b, midi, vel, opts) =>
  string(t, b, midi, vel, { ring: 0.22, soft: 0.55, pick: 0.3, ...opts });
const guitar = (t, b, midi, vel, opts) =>
  string(t, b, midi, vel, { ring: 0.4, soft: 0.7, pick: 0.15, ...opts });

/** Upright bass: a plucked body with a finger thump. */
function upright(t, b, midi, beats, vel) {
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
function electric(t, b, midi, beats, vel, { pan = 0, ...opts } = {}) {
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
function vibes(t, b, midi, vel, opts) {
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
function marimba(t, b, midi, vel, opts) {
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
function synthBass(t, b, midi, beats, vel) {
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
function pad(t, b, notes, beats, vel) {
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
function hit(t, b, length, freq, q, vel, env, opts) {
  const noise = noiseSource(Math.round(b * 960 + freq));
  const filter = bandpass(freq, q);
  t.play(b, length, (s) => vel * env(s) * filter(noise()), opts);
}

const fade =
  (fall, attack = 0.001) =>
  (s) =>
    Math.min(1, s / attack) * Math.exp(-s / fall);

/** A brush dragged over the snare, and a tap of it. */
const brushSweep = (t, b, vel) =>
  hit(t, b, t.beat * 0.95, 2600, 0.7, vel, (s) => Math.sin((Math.PI * s) / (t.beat * 0.95)) ** 2, {
    pan: 0.15,
  });
const brushTap = (t, b, vel) => hit(t, b, 0.2, 1900, 0.8, vel, fade(0.05, 0.004), { pan: 0.15 });
const hat = (t, b, vel, fall = 0.025) =>
  hit(t, b, fall * 5, 7200, 1.2, vel, fade(fall), { pan: 0.3 });

function kick(t, b, vel) {
  t.play(
    b,
    0.25,
    (s) => vel * Math.sin(TAU * (52 * s + 1.4 * (1 - Math.exp(-s / 0.028)))) * fade(0.09, 0.004)(s),
    { echo: 0, loose: 0 },
  );
}

/** A wooden rim: the drum machine's backbeat. */
function rim(t, b, vel) {
  t.play(b, 0.08, (s) => vel * Math.sin(TAU * 820 * s) * fade(0.012)(s), { pan: -0.15 });
  hit(t, b, 0.06, 2300, 2, vel * 1.4, fade(0.01), { pan: -0.15 });
}

// The office, used as quiet percussion.
function penClick(t, b, vel) {
  hit(t, b, 0.03, 3600, 3, vel, fade(0.004), { pan: -0.5 });
  hit(t, b + 0.16, 0.03, 2900, 3, vel * 0.7, fade(0.004), { pan: -0.5 });
}
function stapler(t, b, vel) {
  hit(t, b, 0.05, 1500, 2, vel, fade(0.012), { pan: 0.5 });
  hit(t, b + 0.12, 0.09, 700, 2, vel * 1.3, fade(0.022), { pan: 0.5 });
}
function deskBell(t, b, vel) {
  const f = hz(96);
  t.play(
    b,
    1.4,
    (s) => vel * (Math.sin(TAU * f * s) + 0.3 * Math.sin(TAU * f * 2.71 * s)) * fade(0.35)(s),
    { pan: 0.45, echo: 0.3 },
  );
}
function typeKey(t, b, vel) {
  hit(t, b, 0.04, 1200, 1.5, vel, fade(0.008), { pan: -0.4 });
}

// ---- The tunes. A melody line is [beat in its bar, midi, beats]. ----

/** Plays eight bars of melody from `bar`, calling `voice(beat, midi, beats)`. */
const line = (bar, rows, voice) =>
  rows.forEach((row, i) =>
    row.forEach(([b, midi, beats]) => voice((bar + i) * 4 + b, midi, beats)),
  );

/** Paper Trail: D major, 94 BPM, a lazy swing. A, A with pizzicato, B (a new room), A again. */
function paperTrail() {
  const t = loop(94, 32, 0.62);
  // [bass root, piano chord] per bar.
  const A = [
    [38, [54, 57, 61, 64]], // Dmaj9
    [35, [54, 57, 59, 62]], // Bm7
    [40, [55, 59, 62, 66]], // Em9
    [33, [55, 59, 62, 64]], // A7sus
    [42, [57, 61, 64, 66]], // F#m7
    [35, [54, 57, 61, 62]], // Bm9
    [43, [54, 59, 62, 66]], // Gmaj7
    [33, [55, 61, 64, 66]], // A13
  ];
  const B = [
    [43, [59, 62, 66, 69]], // Gmaj9
    [42, [57, 61, 64, 68]], // F#m9
    [40, [55, 59, 62, 64]], // Em7
    [38, [54, 57, 61, 64]], // Dmaj9
    [34, [57, 60, 62, 65]], // Bbmaj7, the door into somewhere new
    [33, [55, 60, 64, 67]], // Am7
    [43, [54, 59, 62, 66]], // Gmaj7
    [33, [55, 59, 62, 64]], // A7sus
  ];
  const tuneA = [
    [
      [0, 69, 0.5],
      [0.5, 73, 0.5],
      [1, 76, 1],
      [2.5, 74, 0.5],
      [3, 73, 1],
    ],
    [
      [0, 74, 1.5],
      [1.5, 71, 0.5],
      [2, 69, 1.5],
    ],
    [
      [0, 67, 0.5],
      [0.5, 71, 0.5],
      [1, 74, 1],
      [2.5, 73, 0.5],
      [3, 71, 1],
    ],
    [
      [0, 69, 2.5],
      [3, 64, 0.5],
      [3.5, 66, 0.5],
    ],
    [
      [0, 69, 0.5],
      [0.5, 73, 0.5],
      [1, 76, 1],
      [2.5, 78, 0.5],
      [3, 76, 1],
    ],
    [
      [0, 74, 1.5],
      [1.5, 73, 0.5],
      [2, 71, 1.5],
    ],
    [
      [0, 71, 0.5],
      [0.5, 74, 0.5],
      [1, 78, 1],
      [2.5, 76, 0.5],
      [3, 74, 1],
    ],
    [
      [0, 73, 1.5],
      [2, 69, 0.5],
      [2.5, 71, 0.5],
      [3, 73, 0.75],
    ],
  ];
  const tuneB = [
    [
      [0, 78, 2],
      [2, 74, 1],
      [3, 71, 1],
    ],
    [
      [0, 76, 2.5],
      [2.5, 73, 0.5],
      [3, 69, 1],
    ],
    [
      [0, 74, 1],
      [1, 71, 0.5],
      [1.5, 67, 1.5],
      [3, 71, 1],
    ],
    [
      [0, 73, 3],
      [3.5, 74, 0.5],
    ],
    [
      [0, 77, 1.5],
      [1.5, 74, 0.5],
      [2, 69, 2],
    ],
    [
      [0, 76, 1.5],
      [1.5, 72, 0.5],
      [2, 67, 1],
      [3, 69, 1],
    ],
    [
      [0, 71, 0.5],
      [0.5, 74, 0.5],
      [1, 78, 1.5],
      [3, 74, 1],
    ],
    [
      [0, 76, 2],
      [2, 73, 1],
      [3, 69, 0.75],
    ],
  ];
  [A, A, B, A].forEach((chords, part) => {
    const first = part * 8;
    chords.forEach(([root, chord], i) => {
      const at = (first + i) * 4;
      // The left hand: a soft rolled chord, and a touch more before beat three.
      chord.forEach((m, k) => felt(t, at + k * 0.04, m, 2.2, 0.085, { pan: -0.15 + k * 0.08 }));
      chord.slice(1).forEach((m) => felt(t, at + 2.5, m, 1.1, 0.055, { pan: 0 }));
      upright(t, at, root, 1.4, 0.3);
      upright(t, at + 1.5, root + 12, 0.4, 0.13);
      upright(t, at + 2, root + 7, 1.3, 0.24);
      upright(t, at + 3.5, chords[(i + 1) % 8][0] + (i % 2 ? 1 : -1), 0.4, 0.16);
      brushSweep(t, at, 0.09);
      brushTap(t, at + 1, 0.2);
      brushSweep(t, at + 2, 0.09);
      brushTap(t, at + 3, 0.22);
      hat(t, at + 1, 0.05);
      hat(t, at + 3, 0.05);
      if (part !== 0 && i % 2 === 1) hat(t, at + 3.5, 0.035);
    });
    line(first, part === 2 ? tuneB : tuneA, (b, m, beats) =>
      felt(t, b, m, beats, 0.24, { pan: 0.1, echo: 0.28 }),
    );
    // Trying doors: pizzicato answers in the gaps, muted guitar picks under the new room.
    chords.forEach(([, chord], i) => {
      const at = (first + i) * 4;
      if (part === 2) {
        [0.5, 1.5, 2.5, 3.5].forEach((b, k) =>
          guitar(t, at + b, chord[[0, 2, 1, 3][k]], 0.16, { pan: -0.45, echo: 0.2 }),
        );
      } else if (part > 0 && i % 2 === 1) {
        [2.5, 3, 3.5].forEach((b, k) =>
          pizz(t, at + b, chord[k + 1] + 12, 0.2, { pan: 0.45, echo: 0.35 }),
        );
      } else if (part === 0 && i % 4 === 3) {
        pizz(t, at + 1.5, chord[1] + 12, 0.18, { pan: 0.45, echo: 0.35 });
        pizz(t, at + 2, chord[3] + 12, 0.18, { pan: 0.45, echo: 0.35 });
      }
      if (part === 3 && i % 2 === 0) guitar(t, at + 3.5, chord[2] + 12, 0.11, { pan: -0.45 });
    });
    penClick(t, first * 4 + 15.5, 0.12);
    stapler(t, first * 4 + 31.5, 0.09);
  });
  return t;
}

/** Window Seat: F major, 102 BPM, nearly straight. A, B (the view opens), A', A with everyone. */
function windowSeat() {
  const t = loop(102, 32, 0.54);
  const A = [
    [41, [57, 60, 64, 67]], // Fmaj9
    [45, [55, 60, 64, 67]], // Am7
    [46, [57, 60, 62, 65]], // Bbmaj9
    [36, [55, 58, 62, 65]], // C9sus
    [38, [57, 60, 64, 65]], // Dm9
    [45, [55, 60, 64, 67]], // Am7
    [46, [57, 60, 62, 65]], // Bbmaj9
    [36, [55, 58, 64, 69]], // C13
  ];
  const B = [
    [37, [56, 60, 63, 65]], // Dbmaj9
    [39, [55, 58, 60, 65]], // Eb6/9
    [41, [57, 60, 64, 67]], // Fmaj9
    [41, [57, 60, 62, 67]], // F6/9
    [37, [56, 60, 63, 65]], // Dbmaj9
    [39, [55, 58, 61, 65]], // Eb9
    [43, [58, 62, 65, 69]], // Gm9
    [36, [55, 58, 62, 65]], // C9sus
  ];
  const tuneA = [
    [
      [0.5, 72, 0.5],
      [1, 76, 0.5],
      [1.5, 79, 1],
      [3, 76, 0.5],
      [3.5, 74, 0.5],
    ],
    [
      [0, 72, 1.5],
      [2.5, 69, 0.5],
      [3, 72, 1],
    ],
    [
      [0.5, 74, 0.5],
      [1, 77, 0.5],
      [1.5, 81, 1],
      [3, 79, 0.5],
      [3.5, 77, 0.5],
    ],
    [[0, 79, 2.5]],
    [
      [0.5, 72, 0.5],
      [1, 76, 0.5],
      [1.5, 77, 1],
      [3, 76, 0.5],
      [3.5, 72, 0.5],
    ],
    [
      [0, 76, 1.5],
      [2, 72, 0.5],
      [2.5, 69, 1],
    ],
    [
      [0.5, 70, 0.5],
      [1, 74, 0.5],
      [1.5, 77, 1],
      [3, 81, 1],
    ],
    [
      [0, 79, 1.5],
      [1.5, 76, 0.5],
      [2, 72, 1],
    ],
  ];
  const tuneB = [
    [
      [0, 80, 3],
      [3, 77, 1],
    ],
    [
      [0, 79, 3],
      [3, 75, 1],
    ],
    [
      [0, 76, 1],
      [1, 79, 0.5],
      [1.5, 81, 2.5],
    ],
    [
      [0, 79, 2],
      [2.5, 76, 0.5],
      [3, 74, 1],
    ],
    [
      [0, 77, 1.5],
      [1.5, 75, 0.5],
      [2, 72, 2],
    ],
    [
      [0, 77, 1.5],
      [1.5, 73, 0.5],
      [2, 70, 2],
    ],
    [
      [0, 74, 1],
      [1, 77, 1],
      [2, 81, 2],
    ],
    [
      [0, 79, 2],
      [2, 77, 0.5],
      [2.5, 74, 0.5],
      [3, 70, 0.75],
    ],
  ];
  [A, B, A, A].forEach((chords, part) => {
    const first = part * 8;
    chords.forEach(([root, chord], i) => {
      const at = (first + i) * 4;
      // Marimba turning over in eighths, leaving holes for the melody.
      const steps = part === 1 ? [0, 1, 2, 3] : [0, 0.5, 1.5, 2, 2.5, 3.5];
      steps.forEach((b, k) =>
        marimba(t, at + b, chord[[0, 2, 1, 3, 2, 1][k]], b % 1 ? 0.09 : 0.12, { pan: -0.4 }),
      );
      synthBass(t, at, root, 0.9, 0.24);
      synthBass(t, at + 1.5, root, 0.4, 0.17);
      synthBass(t, at + 2.5, root + 12, 0.35, 0.12);
      synthBass(t, at + 3, root + 7, 0.8, 0.2);
      kick(t, at, 0.3);
      kick(t, at + 2.5, 0.2);
      rim(t, at + 1, 0.1);
      rim(t, at + 3, 0.11);
      for (let e = 0; e < 8; e += 1) hat(t, at + e / 2, e % 2 ? 0.075 : 0.035, 0.018);
      if (part === 1) pad(t, at, chord, 4, 0.016);
      // Vibraphone trades little phrases with the piano.
      if (part > 1 && i % 2 === 1)
        [2.5, 3, 3.5].forEach((b, k) =>
          vibes(t, at + b, chord[k + 1] + 12, 0.075, { pan: 0.5, echo: 0.4 }),
        );
      if (part === 0 && i % 4 === 3) {
        vibes(t, at + 2.5, chord[2] + 12, 0.08, { pan: 0.5, echo: 0.4 });
        vibes(t, at + 3, chord[3] + 12, 0.08, { pan: 0.5, echo: 0.4 });
      }
    });
    // In the second part the vibraphone takes the tune and the piano holds chords.
    if (part === 1) {
      line(first, tuneB, (b, m) => vibes(t, b, m, 0.17, { pan: 0.15, echo: 0.35 }));
      chords.forEach(([, chord], i) =>
        chord.forEach((m) => electric(t, (first + i) * 4, m, 3.2, 0.06, { echo: 0.2 })),
      );
    } else {
      line(first, tuneA, (b, m, beats) => electric(t, b, m, beats, 0.22, { pan: 0.1, echo: 0.25 }));
      if (part === 3)
        line(first, tuneA, (b, m) => {
          if (b % 4 === 1.5) marimba(t, b, m - 12, 0.08, { pan: 0.35 });
        });
    }
    deskBell(t, first * 4 + 31, 0.028);
    [13.5, 13.75, 14, 29.5, 29.75].forEach((b) => typeKey(t, first * 4 + b, 0.11));
  });
  return t;
}

// ---- The room, the level and the file. ----

/** A small warm room (comb and all-pass filters), run round the loop until it has settled. */
function room(input, combs, passes) {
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
function mix(t) {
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

const raw = ["-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", "pipe:0"];

/** Integrated loudness in LUFS. */
function loudness(samples) {
  const r = spawnSync("ffmpeg", ["-hide_banner", ...raw, "-af", "ebur128", "-f", "null", "-"], {
    input: Buffer.from(samples.buffer),
    maxBuffer: 1 << 26,
  });
  const found = [...String(r.stderr).matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop();
  if (!found) throw new Error("ffmpeg gave no loudness");
  return Number(found[1]);
}

for (const [name, make] of [
  ["paper-trail", paperTrail],
  ["window-seat", windowSeat],
]) {
  const samples = mix(make());
  const gain = 10 ** ((-17.9 - loudness(samples)) / 20);
  const level = samples.map((v) => v * gain);
  const peak = level.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (peak > 0.8) throw new Error(`${name} peaks at ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
  const output = ["-map_metadata", "-1", "-b:a", "96k", `${OUT}${name}.mp3`];
  execFileSync("ffmpeg", ["-v", "error", "-y", ...raw, ...output], {
    input: Buffer.from(level.buffer),
  });
  console.log(`Wrote ${name}.mp3, ${(samples.length / 2 / RATE).toFixed(1)} s`);
}
