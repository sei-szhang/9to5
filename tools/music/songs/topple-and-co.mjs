// "Tiptoe Toy Parade" (SCR-2140), made by tools/make-world-music.mjs.
import { bars, seq } from "../arrange.mjs";
import {
  bassoon,
  brushTap,
  celesta,
  clarinet,
  glock,
  kick,
  marimba,
  pizz,
  shout,
  sing,
  tick,
  tone,
  toy,
  upright,
  wood,
} from "../synth.mjs";

/** The opening: the sample clip human picked, as it was. */
function opening(t) {
  const motif = (at, up) =>
    [
      [0, 76],
      [1, 74],
      [2, 72],
    ].forEach(([b, m]) => {
      toy(t, at + b, m + up, 0.28, { echo: 0.25 });
      celesta(t, at + b, m + up + 12, 0.07, { pan: 0.3 });
    });
  motif(0, 0);
  toy(t, 4, 79, 0.3);
  toy(t, 4.5, 77, 0.2);
  toy(t, 5, 76, 0.26);
  toy(t, 6, 74, 0.2);
  toy(t, 7, 79, 0.2);
  motif(8, 0);
  toy(t, 12, 79, 0.3);
  toy(t, 12.5, 81, 0.24);
  [
    [0, 76],
    [1, 74],
    [2, 72],
    [4, 79],
    [5, 76],
    [6, 74],
    [8, 76],
    [9, 74],
    [10, 72],
    [12, 79],
    [12.5, 81],
  ].forEach(([b, m]) => clarinet(t, b, m - 12, 0.7, b < 8 ? 0.04 : 0.08, { pan: -0.3 }));
  [8, 9, 10, 12].forEach((b, i) => sing(t, b, [64, 62, 60, 67][i], 0.8, 0.07, "mm"));
  for (let b = 0; b < 12; b += 2) {
    bassoon(t, b, b >= 4 && b < 8 ? 41 : 48, 0.45, 0.07, { pan: 0.2 });
    bassoon(t, b + 1, 43, 0.45, 0.055, { pan: 0.2 });
  }
  for (let b = 0.5; b < 12; b += 1)
    [
      [64, 67],
      [65, 69],
    ][b >= 4 && b < 8 ? 1 : 0].forEach((m) => pizz(t, b, m, 0.14, { pan: -0.45 }));
  [
    [3, 67],
    [3.5, 72],
    [7, 69],
    [7.5, 71],
    [11, 72],
    [11.5, 76],
  ].forEach(([b, m]) => marimba(t, b, m, 0.14, { pan: 0.4 }));
  for (let b = 0; b < 12; b += 1) {
    brushTap(t, b + 0.5, 0.12);
    wood(t, b + 1.5, b % 2 ? 0 : 0.07);
    tick(t, b, 0.12, b % 2);
  }
  // The band tips over, the key winds, everyone hops back in.
  [55, 67, 72].forEach((m) =>
    tone(t, 13, m, 0.9, 0.05, [1, 0.3, 0.2], { bend: (x) => -5 * x * x }),
  );
  for (let i = 0; i < 10; i += 1) tick(t, 14 + i * 0.09, 0.12 + i * 0.02, i % 2);
  shout(t, 15, [64, 72], 0.13, "oo", 4);
  [60, 72, 76, 79, 84].forEach((m, i) => toy(t, 15 + i * 0.02, m, 0.13));
  bassoon(t, 15, 48, 0.6, 0.09);
  glock(t, 15, 96, 0.08);
  kick(t, 15, 0.3);
}

export default {
  id: "tiptoe-toy-parade",
  title: "Tiptoe Toy Parade",
  bpm: 104,
  meter: 4,
  swing: 0.6,
  bars: 40,
  render(t) {
    opening(t);
    /** The waddle: bassoon or round bass in steps, plucked off-beats, brushes. */
    const waddle = (at, c, i, { round = false, pluck = true, drums = true } = {}) => {
      for (const b of [0, 2]) {
        const low = b ? c.root + 7 : c.root;
        if (round) upright(t, at + b, low, 0.8, 0.22);
        else bassoon(t, at + b, low + (low < 45 ? 12 : 0), 0.45, 0.065, { pan: 0.2 });
      }
      if (pluck)
        for (let b = 0.5; b < 4; b += 1)
          c.notes.forEach((m) => pizz(t, at + b, m, 0.09, { pan: -0.45 }));
      if (drums)
        for (let b = 0; b < 4; b += 1) {
          brushTap(t, at + b + 0.5, 0.11);
          if (b % 2) wood(t, at + b + 0.5, 0.05);
          tick(t, at + b, 0.08, b % 2);
        }
      if (i === 7) for (let k = 0; k < 6; k += 1) tick(t, at + 3 + k * 0.12, 0.1 + k * 0.02, k % 2);
    };
    // The march on toy piano: leans, stumbles down, rests and hops back.
    const march =
      "E5 D5 C5 - | G5 F5/.5 E5/.5 D5 G5 | E5 D5 C5 - | A5/.5 G5/.5 F5 E5/2 | F5 E5 D5 - | G5/.5 A5/.5 B5 C6 G5 | A5 F5 D5 G5/.5 F5/.5 | E5 - C5 -";
    const chords = "C G C F Dm C G C";
    bars(4, 4, chords, (at, c, i) => waddle(at, c, i));
    seq(4, 4, march, (b, m) => {
      toy(t, b, m, 0.24, { echo: 0.25 });
      celesta(t, b, m + 12, 0.035, { pan: 0.3 });
    });
    // The gentler answering tune: clarinet, marimba answering.
    bars(12, 4, "Am F C G Am F Dm G", (at, c, i) => {
      waddle(at, c, i, { round: true });
      if (i % 2)
        [2, 2.5, 3].forEach((b, k) => marimba(t, at + b, c.notes[k] + 12, 0.11, { pan: 0.4 }));
    });
    seq(
      12,
      4,
      "C5/1.5 E5/.5 A5/2 | A5 G5 F5/2 | E5/1.5 G5/.5 C5/2 | D5/3 - | C5/1.5 E5/.5 A5/2 | C6 A5 F5/2 | F5 E5 D5 C5 | D5/2 G4 B4",
      (b, m, n) => clarinet(t, b, m, n * 0.9, 0.085, { pan: -0.2 }),
    );
    // The tender passage: music box over a soft hum.
    bars(20, 4, "F C F C Dm Am F G", (at, c, i) => {
      c.notes.forEach((m) => sing(t, at, m, 3.6, 0.028, "mm", { attack: 0.4 }));
      upright(t, at, c.root, 3, 0.16);
      for (let b = 0; b < 4; b += 1)
        celesta(t, at + b + 0.5, c.notes[[0, 1, 2, 1][b]] + 12, 0.035, { pan: -0.3, echo: 0.45 });
      if (i === 7)
        for (let k = 0; k < 8; k += 1) tick(t, at + 2 + k * 0.22, 0.07 + k * 0.015, k % 2);
    });
    seq(
      20,
      4,
      "A5 G5 F5 - | G5 E5 C6/2 | A5 G5 F5 - | E5/3 G5 | F5 E5 D5 - | E5 C5 A5/2 | A5 G5 F5 A5 | G5/2 - -",
      (b, m) => glock(t, b, m, 0.11, { echo: 0.45 }),
    );
    // The whole band: a proud little parade that winds down.
    bars(28, 4, chords, (at, c, i) => {
      waddle(at, c, i);
      kick(t, at, 0.22);
      kick(t, at + 2, 0.16);
      c.notes.forEach((m) =>
        sing(t, at, m + (i > 3 ? 12 : 0), 3.5, i > 3 ? 0.035 : 0.022, i > 3 ? "ah" : "oh", {
          attack: 0.25,
        }),
      );
      if (i % 2) marimba(t, at + 3.5, c.notes[2] + 12, 0.13, { pan: 0.4 });
      if (i === 3) shout(t, at + 3, [64, 72], 0.11, "oo", 4);
    });
    seq(28, 4, march, (b, m, n) => {
      toy(t, b, m, 0.26, { echo: 0.25 });
      glock(t, b, m + 12, 0.04);
      clarinet(t, b, m - 12, n * 0.8, 0.06, { pan: -0.3 });
    });
    // Winding down, ready to start again.
    bars(36, 4, "F C Dm G", (at, c, i) => waddle(at, c, i, { pluck: i < 3, drums: i < 2 }));
    seq(36, 4, "A5 G5 F5 - | G5 E5 C5 - | F5 E5 D5 - | - - - G5", (b, m) =>
      toy(t, b, m, 0.2, { echo: 0.3 }),
    );
  },
};
