// "Strictly Speaking" (SCR-2140), made by tools/make-world-music.mjs.
import { bars, seq } from "../arrange.mjs";
import {
  brushSweep,
  brushTap,
  electric,
  fade,
  hat,
  hit,
  recorder,
  sing,
  square,
  string,
  tick,
  tone,
  upright,
  vibes,
} from "../synth.mjs";

/** The opening: the sample clip human picked, as it was. */
function opening(t) {
  const sw = 0.68;
  /** A beat that lands exactly, whatever the swing. */
  const exact = (b) => Math.floor(b) + (b % 1 === 0.5 ? 0.25 / sw : b % 1);
  const phrase = [
    [0, 70],
    [0.5, 75],
    [1.5, 79],
    [2, 77],
    [2.5, 74],
    [3, 75],
  ];
  const clav = (b, m, v) => {
    string(t, b, m, v, { ring: 0.18, soft: 0.15, pick: 0.07, pan: 0.45, loose: 0 });
    square(t, b, m, 0.2, v * 0.07, { pan: 0.45, decay: 0.12 });
  };
  phrase.forEach(([b, m]) => vibes(t, b, m, 0.17, { pan: -0.4, loose: 0.015 }));
  phrase.forEach(([b, m]) => clav(exact(4 + b), m, 0.3));
  phrase.forEach(([b, m]) => {
    vibes(t, exact(8 + b), m, 0.14, { pan: -0.3, loose: 0 });
    clav(exact(8 + b), m, 0.27);
  });
  [
    [0, 39, [55, 58, 62]],
    [4, 36, [55, 58, 63]],
    [8, 41, [56, 60, 63]],
    [12, 34, [56, 58, 62]],
  ].forEach(([at, root, ch]) => {
    ch.forEach((m) => electric(t, at, m, 2.6, 0.05));
    [0, 1, 2, 3].forEach((k) => upright(t, at + k, root + [0, 4, 7, 9][k], 0.8, 0.2));
    brushSweep(t, at, 0.07);
    brushTap(t, at + 1, 0.16);
    brushSweep(t, at + 2, 0.07);
    brushTap(t, at + 3, 0.18);
  });
  for (let b = 4; b < 8; b += 1) {
    hit(t, b, 0.1, 3100, 6, 0.1, fade(0.02), { pan: 0.55 });
    tick(t, exact(b + 0.5), 0.08, 1);
  }
  [
    [2, 58],
    [2.5, 62],
  ].forEach(([b, m]) => sing(t, b, m, 0.4, 0.07, "ah", { pan: -0.4 }));
  [6, 6.5, 7].forEach((b) => sing(t, exact(b), 63, 0.12, 0.07, "eh", { pan: 0.4, attack: 0.008 }));
  // Both together, then a shared "ahh".
  [63, 67, 70].forEach((m) => sing(t, 12, m, 2.8, 0.075, "ah", { attack: 0.15 }));
  [
    [12, 75],
    [12.5, 77],
    [13, 79],
  ].forEach(([b, m]) => {
    vibes(t, exact(b), m, 0.14, { loose: 0 });
    clav(exact(b), m, 0.25);
  });
  tone(t, 14, 74, 1.4, 0.04, [1, 0.6, 0.25, 0.1], { attack: 0.08, vib: 0.2 });
  [63, 70, 74, 79].forEach((m, i) => vibes(t, 15 + i * 0.12, m, 0.09));
}

export default {
  id: "strictly-speaking",
  title: "Strictly Speaking",
  bpm: 96,
  meter: 4,
  swing: 0.68,
  bars: 36,
  render(t) {
    opening(t);
    const sw = 0.68;
    /** A beat that lands exactly, whatever the swing. */
    const exact = (b) => Math.floor(b) + (b % 1 === 0.5 ? 0.25 / sw : b % 1);
    /** The loose side: lazy vibraphone, a touch behind. */
    const loose = (b, m) => vibes(t, b, m, 0.15, { pan: -0.35, loose: 0.015 });
    /** The strict side: clavinet on the grid. */
    const clav = (b, m, v = 0.27, pan = 0.4) => {
      string(t, exact(b), m, v, { ring: 0.18, soft: 0.15, pick: 0.07, pan, loose: 0 });
      square(t, exact(b), m, 0.2, v * 0.07, { pan, decay: 0.12 });
    };
    const band = (at, c, next, { brush = true, keys = true, v = 1 } = {}) => {
      if (keys) c.notes.forEach((m) => electric(t, at, m, 2.6, 0.045 * v));
      [c.root, c.root + 7, c.root + 12, next.root + 1].forEach((m, k) =>
        upright(t, at + k, m, 0.8, 0.19),
      );
      if (brush) {
        brushSweep(t, at, 0.06);
        brushTap(t, at + 1, 0.14);
        brushSweep(t, at + 2, 0.06);
        brushTap(t, at + 3, 0.16);
        hat(t, at + 1, 0.035);
        hat(t, at + 3, 0.035);
      }
    };
    const chords = "Ebmaj7 Cm7 Fm7 Bb7 Ebmaj7 Abmaj7 Fm7 Bb7";
    const tune =
      "Bb4/.5 Eb5 G5/.5 F5/.5 D5/.5 Eb5 | -/2 C5/.5 D5/.5 Eb5 | Ab4/.5 C5 F5/.5 Eb5/.5 C5/.5 Ab4 | Bb4/2 -/2 | Bb4/.5 Eb5 G5/.5 Bb5/.5 G5/.5 F5 | Eb5/.5 G5 C6/.5 Bb5/2 | Ab5 F5/.5 Eb5/.5 C5 F5 | D5/2 -/2";
    // One side states the tune …
    bars(4, 4, chords, (at, c, i, next) => band(at, c, next));
    seq(4, 4, tune, (b, m) => loose(b, m));
    // … the other restates it its own way, straight and clipped.
    bars(12, 4, chords, (at, c, i, next) => {
      band(at, c, next, { keys: false });
      for (const b of [1, 2.5]) c.notes.forEach((m) => clav(at + b, m, 0.12, -0.3));
      for (let b = 0; b < 4; b += 1) tick(t, at + exact(b + 0.5), 0.05, 1);
      if (i % 4 === 3)
        [2, 2.5, 3].forEach((b) =>
          sing(t, at + exact(b), c.notes[1], 0.12, 0.06, "eh", { pan: 0.4, attack: 0.008 }),
        );
    });
    seq(12, 4, tune, (b, m) => clav(b, m));
    // Apart: a minor, thinner passage, each alone with a voice of its own.
    bars(20, 4, "Cm7 Fm7 Cm7 G7 Abmaj7 Fm7 Bb7 Bb7", (at, c, i) => {
      upright(t, at, c.root, 3.2, 0.2);
      if (i < 4) {
        c.notes.forEach((m) => electric(t, at, m, 3.5, 0.04));
        brushSweep(t, at, 0.05);
        brushSweep(t, at + 2, 0.05);
      } else
        for (let b = 0; b < 4; b += 1) {
          hit(t, at + b, 0.1, 3100, 6, 0.07, fade(0.02), { pan: 0.55 });
          if (i > 5) brushTap(t, at + b, 0.1);
        }
      if (i % 2) sing(t, at + 2, c.notes[2], 1.4, 0.04, "ah", { pan: -0.4, attack: 0.2 });
    });
    seq(20, 4, "G5/2.5 Eb5/.5 C5 | Ab5/2 G5 F5 | Eb5/1.5 D5/.5 C5/2 | D5/3 -", (b, m, n) =>
      tone(t, b, m, n * 0.9, 0.05, [1, 0.6, 0.25, 0.1], { attack: 0.08, vib: 0.2, echo: 0.35 }),
    );
    seq(
      24,
      4,
      "C5/.5 C5/.5 Eb5 G5 Eb5 | F5/.5 F5/.5 Ab5 C6 Ab5 | D5/.5 D5/.5 F5 Bb5 F5 | D5 F5 Ab5 -",
      (b, m) => clav(b, m, 0.24),
    );
    // The shared chorus: both lines together, locked.
    bars(28, 4, chords, (at, c, i, next) => {
      band(at, c, next, { v: 1.1 });
      c.notes.forEach((m) => sing(t, at, m + 12, 3.4, 0.03, "ah", { attack: 0.3 }));
      if (i === 6)
        for (let b = 0; b < 8; b += 1) {
          clav(at + b / 2, c.notes[b % 3] + 12, 0.14);
          vibes(t, at + exact(b / 2), c.notes[b % 3] + 12, 0.07, { loose: 0 });
        }
    });
    seq(28, 4, tune, (b, m) => {
      vibes(t, exact(b), m, 0.13, { pan: -0.3, loose: 0 });
      clav(b, m, 0.22, 0.3);
      recorder(t, exact(b), m, 0.4, 0.025);
    });
  },
};
