// "Six Turns of the Sail" (SCR-2140), made by tools/make-world-music.mjs.
import { bars, seq } from "../arrange.mjs";
import {
  accordion,
  glock,
  guitar,
  kick,
  knock,
  recorder,
  shout,
  sing,
  tambourine,
  tone,
  upright,
} from "../synth.mjs";

/** The opening: the sample clip human picked, as it was. */
function opening(t) {
  const circle = (at, notes, low, v) => {
    notes.forEach((m, i) => v(at + i * 0.5, m, 0.45));
    v(at + 3, low, 2.6);
  };
  circle(0, [71, 72, 74, 71, 67, 69], 62, (b, m, n) =>
    recorder(t, b, m + 12, n, 0.13, { pan: 0.15 }),
  );
  circle(6, [76, 78, 79, 76, 72, 74], 69, (b, m, n) => {
    recorder(t, b, m + 12, n, 0.1, { pan: 0.25 });
    accordion(t, b, m, n, 0.06, { pan: -0.25 });
  });
  [71, 72, 74, 71, 67, 69].forEach((m, i) => {
    recorder(t, 12 + i * 0.5, m + 12, 0.45, 0.11);
    accordion(t, 12 + i * 0.5, m, 0.45, 0.06);
  });
  recorder(t, 15, 79, 2, 0.12);
  accordion(t, 15, 67, 2, 0.07);
  const chords = [
    [43, [59, 62]],
    [38, [57, 62]],
    [36, [60, 64]],
    [38, [57, 60]],
    [43, [59, 62]],
    [43, [59, 62]],
  ];
  chords.forEach(([root, ch], i) => {
    const at = i * 3;
    guitar(t, at, root + 12, 0.3, { pan: -0.4 });
    for (const b of [1, 2])
      ch.forEach((m, k) => guitar(t, at + b + k * 0.03, m, 0.15, { pan: -0.4 }));
    if (i >= 2) {
      upright(t, at, root, 1.2, 0.22);
      ch.forEach((m) => {
        accordion(t, at + 1, m, 0.5, 0.025);
        accordion(t, at + 2, m, 0.5, 0.025);
      });
    }
    // The table rhythm, then the drum picks it up.
    if (i < 2) [0, 1, 1.5, 2].forEach((b) => knock(t, at + b, 0.12));
    else {
      [0, 1, 1.5, 2].forEach((b, k) => kick(t, at + b, k ? 0.1 : 0.25));
      tambourine(t, at + 1, 0.06);
      tambourine(t, at + 2, 0.08);
    }
  });
  [9, 10, 11].forEach((b, i) => sing(t, b, [72, 74, 67][i], 0.7, 0.07, "ah", { attack: 0.02 }));
  shout(t, 12, [59, 67, 71], 0.15, "eh", 3);
  kick(t, 15, 0.3);
  tambourine(t, 15, 0.12);
  glock(t, 15, 91, 0.07);
  upright(t, 15, 43, 2, 0.25);
}

export default {
  id: "six-turns-of-the-sail",
  title: "Six Turns of the Sail",
  bpm: 120,
  meter: 3,
  swing: 0.54,
  bars: 62,
  render(t) {
    opening(t);
    /** Oom-pah-pah: plucked guitar, bass and, when the band is in, drum and accordion. */
    const turn = (at, c, { bass = true, drum = true, squeeze = false } = {}) => {
      guitar(t, at, c.root + 12, 0.26, { pan: -0.4 });
      for (const b of [1, 2])
        c.notes.forEach((m, k) => guitar(t, at + b + k * 0.03, m, 0.11, { pan: -0.4 }));
      if (bass) upright(t, at, c.root, 1.2, 0.2);
      if (squeeze)
        for (const b of [1, 2]) c.notes.forEach((m) => accordion(t, at + b, m, 0.5, 0.022));
      if (drum) {
        kick(t, at, 0.2);
        [1, 1.5].forEach((b) => knock(t, at + b, 0.06));
        tambourine(t, at + 2, 0.06);
      }
    };
    // The circling tune on recorder over guitar.
    const circle =
      "B5/.5 C6/.5 D6/.5 B5/.5 G5/.5 A5/.5 | D5/3 | E6/.5 F#6/.5 G6/.5 E6/.5 C6/.5 D6/.5 | A5/3 | B5/.5 C6/.5 D6/.5 B5/.5 G5/.5 B5/.5 | C6 E6 C6 | B5/.5 A5/.5 G5 F#5 | G5/3";
    bars(6, 3, "G D C D G C D G", (at, c, i) => turn(at, c, { drum: i > 3, bass: i > 1 }));
    seq(6, 3, circle, (b, m, n) => recorder(t, b, m, n * 0.9, 0.105, { pan: 0.15 }));
    // The full band: accordion takes it, then the fiddle passes it on.
    const second = "D5 G5 B5 | A5/2 F#5 | G5 E5 C5 | D5/3 | D5 G5 B5 | C6/2 A5 | F#5 A5 D5 | G5/3";
    bars(14, 3, "G D C D G C D G G D Em C G C D G", (at, c, i) => {
      turn(at, c, { squeeze: i < 8 });
      if (i === 7 || i === 15) shout(t, at + 2, c.notes, 0.1, "eh", 3);
    });
    seq(14, 3, second, (b, m, n) => accordion(t, b, m, n * 0.85, 0.065, { pan: -0.15 }));
    seq(22, 3, circle, (b, m, n) => {
      tone(t, b, m - 12, n * 0.9, 0.055, [1, 0.7, 0.5, 0.4, 0.25, 0.18, 0.1], {
        attack: 0.04,
        vib: 0.2,
        pan: 0.3,
        breath: 0.08,
      });
      recorder(t, b, m, n * 0.85, 0.035);
    });
    // Night: a low recorder, a contented hum, the sails still turning.
    bars(30, 3, "Em C G D Em C D D", (at, c, i) => {
      upright(t, at, c.root, 2.4, 0.16);
      [0, 1, 2].forEach((b) => guitar(t, at + b, c.notes[b], 0.11, { pan: -0.35 }));
      c.notes.forEach((m) => sing(t, at, m - 12, 2.7, 0.028, "mm", { attack: 0.35 }));
      if (i === 7) [0, 1, 1.5, 2].forEach((b) => knock(t, at + b, 0.12));
    });
    seq(
      30,
      3,
      "E5 G5 B4 | C5/2 E5 | D5 B4 G4 | A4/3 | E5 G5 B5 | G5/2 E5 | D5 E5 F#5 | A5/2 -",
      (b, m, n) => recorder(t, b, m, n * 0.95, 0.12, { echo: 0.4 }),
    );
    // The village dance.
    bars(38, 3, "G D C D G C D G G D C D G C D G", (at, c, i) => {
      turn(at, c, { squeeze: true });
      for (let b = 0; b < 3; b += 0.5) tambourine(t, at + b, b % 1 ? 0.025 : 0.05);
      if (i % 4 === 3) shout(t, at + 2, c.notes, 0.11, "eh", 3);
      if (i >= 8)
        c.notes.forEach((m, k) => sing(t, at + k, m + 12, 0.6, 0.045, "ah", { attack: 0.02 }));
    });
    seq(38, 3, circle, (b, m, n) => {
      recorder(t, b, m, n * 0.9, 0.1, { pan: 0.2 });
      accordion(t, b, m - 12, n * 0.9, 0.045, { pan: -0.2 });
    });
    seq(46, 3, second, (b, m, n) => {
      accordion(t, b, m, n * 0.85, 0.055);
      recorder(t, b, m + 12, n * 0.85, 0.06, { pan: 0.2 });
      glock(t, b, m + 12, 0.02);
    });
    // Settling softly.
    bars(54, 3, "G D C D Em C D D", (at, c, i) => turn(at, c, { drum: i < 2, bass: i < 6 }));
    seq(
      54,
      3,
      "B5 D6 G5 | A5/3 | G5 E5 C6 | A5/3 | G5 B5 E5 | E5/2 G5 | F#5/3 | - - A5",
      (b, m, n) => recorder(t, b, m, n * 0.9, 0.08),
    );
  },
};
