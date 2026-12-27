// "Four Little Questions" (SCR-2140), made by tools/make-world-music.mjs.
import { bars, seq } from "../arrange.mjs";
import {
  bassoon,
  celesta,
  clarinet,
  glock,
  harpsi,
  pizz,
  recorder,
  sing,
  string,
  tick,
  upright,
  wood,
} from "../synth.mjs";

/** The opening: the sample clip human picked, as it was. */
function opening(t) {
  const ask = (at, notes, v) => notes.forEach((m, i) => v(at + i * 0.5, m, i === 3 ? 0.9 : 0.4));
  const answer = (at, a, b) => {
    glock(t, at, a, 0.13, { pan: 0.35, echo: 0.4 });
    glock(t, at + 0.75, b, 0.11, { pan: 0.35, echo: 0.4 });
  };
  ask(0, [72, 74, 77, 81], (b, m) => {
    harpsi(t, b, m, 0.22, { pan: 0.1 });
    celesta(t, b, m, 0.03);
  });
  answer(2.5, 91, 89);
  ask(4, [74, 76, 79, 82], (b, m) => harpsi(t, b, m, 0.22, { pan: 0.1 }));
  answer(6.5, 88, 84);
  for (let b = 0; b < 8; b += 1) {
    pizz(t, b, [41, 48, 45, 48, 43, 50, 36, 48][b], 0.3, { pan: -0.3 });
    if (b % 2) [57, 60].forEach((m) => pizz(t, b, m, 0.13, { pan: -0.4 }));
  }
  // The bassoon lumbers in under a small choir.
  ask(8, [48, 50, 53, 57], (b, m, n) => bassoon(t, b, m, n, 0.1, { pan: 0.2 }));
  [
    [8, 53],
    [9, 58],
  ].forEach(([b, m]) => sing(t, b, m, 0.35, 0.06, "oo", { attack: 0.02 }));
  [
    [8.5, 57],
    [9.5, 62],
  ].forEach(([b, m]) => sing(t, b, m, 0.35, 0.06, "ah", { attack: 0.02 }));
  answer(10.5, 91, 89);
  // Everything pauses on one held choir note, then tiptoes on.
  [65, 72, 77].forEach((m) => sing(t, 11.5, m, 2, 0.08, "oo", { attack: 0.3 }));
  for (let b = 0; b < 11; b += 1) tick(t, b, 0.07, b % 2);
  tick(t, 14, 0.07, 0);
  [
    [14, 72],
    [14.5, 74],
    [15, 77],
  ].forEach(([b, m]) => {
    pizz(t, b, m, 0.2);
    harpsi(t, b, m, 0.08);
  });
  answer(15.5, 81, 77);
  [53, 60, 69].forEach((m) => pizz(t, 16, m, 0.2));
  clarinet(t, 16, 65, 1, 0.05);
}

export default {
  id: "four-little-questions",
  title: "Four Little Questions",
  bpm: 96,
  meter: 4,
  swing: 0.5,
  bars: 37,
  render(t) {
    opening(t);
    const clock = (first, count, v = 0.06) => {
      for (let b = first * 4; b < (first + count) * 4; b += 1) tick(t, b, v, b % 2);
    };
    const pluck = (at, c) => {
      pizz(t, at, c.root, 0.55, { pan: -0.3 });
      pizz(t, at + 2, c.root + 7, 0.48, { pan: -0.3 });
      for (const b of [1, 3]) c.notes.forEach((m) => pizz(t, at + b, m, 0.2, { pan: -0.4 }));
    };
    const falling = (at, a, b) => {
      glock(t, at, a, 0.11, { pan: 0.35, echo: 0.4 });
      glock(t, at + 0.75, b, 0.09, { pan: 0.35, echo: 0.4 });
    };
    // The courtly theme: each answer a little different.
    const theme =
      "C5/.5 D5/.5 F5/.5 A5/1.5 - | Bb5 A5/.5 G5/.5 F5 - | D5/.5 E5/.5 G5/.5 Bb5/1.5 - | C6 Bb5/.5 A5/.5 G5 - | C5/.5 D5/.5 F5/.5 A5/1.5 - | D6 C6/.5 Bb5/.5 A5 - | G5/.5 A5/.5 Bb5 G5 E5 | F5/2 - -";
    const chords = "F Bb Gm C F Bb C F";
    clock(5, 16);
    bars(5, 4, chords, (at, c, i) => {
      pluck(at, c);
      if (i % 2) falling(at + 3, c.notes[2] + 24, c.notes[1] + 24);
    });
    seq(5, 4, theme, (b, m, n) => {
      harpsi(t, b, m, 0.42, { pan: 0.1 });
      celesta(t, b, m, n >= 1 ? 0.07 : 0.045);
    });
    // The second time round, a flute joins and the clarinet walks under it.
    bars(13, 4, chords, (at, c, i) => {
      pluck(at, c);
      if (i % 2) falling(at + 3, c.notes[2] + 24, c.notes[1] + 24);
      clarinet(t, at, c.notes[1], 1.8, 0.03, { pan: -0.2 });
      clarinet(t, at + 2, c.notes[0], 1.8, 0.03, { pan: -0.2 });
    });
    seq(13, 4, theme, (b, m, n) => {
      recorder(t, b, m, n * 0.9, 0.11, { pan: 0.25, breath: 0.06 });
      harpsi(t, b, m - 12, 0.25);
    });
    // The lumbering bassoon, with "hum-pa" under it.
    bars(21, 4, "F Dm Bb C F Dm Gm C", (at, c) => {
      upright(t, at, c.root, 0.8, 0.2);
      upright(t, at + 2, c.root + 7, 0.8, 0.16);
      for (const b of [1, 3]) {
        sing(t, at + b - 0.5, c.notes[0] - 12, 0.3, 0.032, "oo", { attack: 0.02 });
        sing(t, at + b, c.notes[1] - 12, 0.3, 0.032, "ah", { attack: 0.02 });
        wood(t, at + b, 0.04);
      }
    });
    seq(
      21,
      4,
      "C3 D3 F3 A3 | D4/2 A3/2 | Bb2 C3 D3 F3 | G3/1.5 E3/.5 C3/2 | C3 D3 F3 A3 | F4 E4 D4 A3 | Bb3 G3 D3 G3 | C3/2 - -",
      (b, m, n) => bassoon(t, b, m, n * 0.8, 0.055, { pan: 0.2 }),
    );
    // Hushed: harp and celesta, a choir for wonder.
    bars(29, 4, "Dm Am Bb F Gm Dm C C", (at, c, i) => {
      [0, 1, 2, 1, 2, 0, 1, 2].forEach((k, s) =>
        string(t, at + s / 2, c.notes[k] + (s > 3 ? 12 : 0), 0.13, {
          ring: 0.9,
          soft: 0.6,
          pan: -0.25,
          echo: 0.45,
        }),
      );
      if (i < 6) c.notes.forEach((m) => sing(t, at, m, 3.8, 0.028, "oo", { attack: 0.6 }));
      // Everything pauses on one held note, then tiptoes on.
      if (i === 6) [67, 72, 76].forEach((m) => sing(t, at, m, 4, 0.055, "oo", { attack: 0.3 }));
    });
    seq(
      29,
      4,
      "A5/2 F5 D5 | E5/3 - | F5/2 D5 Bb5 | A5/3 - | D5 G5 Bb5 D6 | A5/3 - | -/4 | -/2 E5/.5 G5/.5 C6",
      (b, m) => celesta(t, b, m, 0.09, { echo: 0.45 }),
    );
    clock(33, 2, 0.05);
  },
};
