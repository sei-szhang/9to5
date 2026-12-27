// "One More Coin" (SCR-2140), made by tools/make-world-music.mjs.
import { bars, seq } from "../arrange.mjs";
import { fade, hit, kick, pulse, shout, sing, square, triangle } from "../synth.mjs";

/** The opening: the sample clip human picked, as it was. */
function opening(t) {
  const coin = (at, root) => {
    [0, 4, 7, 12, 16].forEach((iv, i) =>
      square(t, at + i * 0.25, root + iv, 0.22, 0.1, { pan: -0.25 }),
    );
    [1.5, 2].forEach((b) => square(t, at + b, root + 16, 0.15, 0.1, { pan: -0.25 }));
  };
  const drum = (b) => {
    hit(t, b, 0.06, 6000, 0.8, b % 1 ? 0.07 : 0.11, fade(0.015), { echo: 0 });
    if (b % 2 === 0) kick(t, b, 0.3);
    if (b % 2 === 1) hit(t, b, 0.15, 1500, 0.5, 0.2, fade(0.04), { echo: 0 });
  };
  coin(0, 72);
  coin(4, 77);
  [
    [2.5, 79],
    [3, 81],
    [3.5, 83],
    [6.5, 81],
    [7, 79],
    [7.5, 74],
  ].forEach(([b, m]) => pulse(t, b, m, 0.4, 0.13, { pan: 0.25 }));
  [
    [8, 84, 1],
    [9, 83, 0.5],
    [9.5, 79, 0.5],
    [10, 81, 1.5],
    [11.5, 79, 0.5],
    [12, 77, 0.5],
    [12.5, 79, 0.5],
    [13, 81, 0.5],
    [13.5, 84, 0.5],
  ].forEach(([b, m, n]) => pulse(t, b, m, n * 0.9, 0.14, { pan: 0.2, vib: 0.1 }));
  const chords = [
    [36, [60, 64, 67]],
    [41, [60, 65, 69]],
    [33, [60, 64, 69]],
    [41, [60, 65, 69]],
    [43, [62, 67, 71]],
  ];
  chords.forEach(([root, ch], i) => {
    const at = i * 4;
    const until = i === 3 ? 2 : i === 4 ? 0 : 4;
    for (let e = 0; e < until; e += 0.5) {
      triangle(t, at + e, root + (e % 1 ? 12 : 0), 0.4, 0.24);
      drum(at + e);
    }
    if (i >= 2 && i < 4)
      for (let s = 0; s < until; s += 0.25)
        square(t, at + s, ch[(s * 4) % 3], 0.2, 0.025, { pan: 0.4 });
  });
  shout(t, 7.5, [55, 62], 0.14, "eh", 3);
  [60, 67, 72].forEach((m) => sing(t, 8, m, 3.5, 0.04, "ah"));
  // A brief glitch loop, then the fix and release.
  for (let i = 0; i < 8; i += 1) {
    square(t, 14 + i * 0.25, 78, 0.1, 0.1);
    hit(t, 14 + i * 0.25, 0.05, 2500, 1, 0.12, fade(0.02), { echo: 0, loose: 0 });
  }
  coin(16, 72);
  triangle(t, 16, 36, 1.5, 0.26);
  triangle(t, 18, 48, 1.5, 0.22);
  kick(t, 16, 0.32);
  [64, 67, 72].forEach((m) => {
    square(t, 18.5, m, 1.5, 0.045);
    sing(t, 18.5, m - 12, 1.5, 0.05, "oh");
  });
}

export default {
  id: "one-more-coin",
  title: "One More Coin",
  bpm: 128,
  meter: 4,
  swing: 0.5,
  bars: 45,
  render(t) {
    opening(t);
    const drum = (at, { snareOn = true } = {}) => {
      for (let b = 0; b < 4; b += 0.5)
        hit(t, at + b, 0.06, 6000, 0.8, b % 1 ? 0.06 : 0.09, fade(0.015), { echo: 0 });
      kick(t, at, 0.28);
      kick(t, at + 2, 0.26);
      if (snareOn)
        for (const b of [1, 3]) hit(t, at + b, 0.15, 1500, 0.5, 0.17, fade(0.04), { echo: 0 });
    };
    const bass = (at, c) => {
      for (let e = 0; e < 4; e += 0.5)
        triangle(t, at + e, c.root - (c.root > 47 ? 12 : 0) + (e % 1 ? 12 : 0), 0.4, 0.22);
    };
    const arp = (at, c, v = 0.022) => {
      for (let s = 0; s < 4; s += 0.25)
        square(t, at + s, c.notes[(s * 4) % 3] + 12, 0.18, v, { pan: 0.4 });
    };
    const coin = (at, root) => {
      [0, 4, 7, 12, 16].forEach((iv, i) =>
        square(t, at + i * 0.25, root + iv, 0.22, 0.08, { pan: -0.25 }),
      );
      [1.5, 2].forEach((b) => square(t, at + b, root + 16, 0.15, 0.08, { pan: -0.25 }));
    };
    // The overworld, one phrase looping back before it escapes.
    const world =
      "-/2 G5/.5 A5/.5 B5 | C6 B5/.5 G5/.5 A5/1.5 G5/.5 | F5/.5 G5/.5 A5/.5 C6/.5 F5/.5 G5/.5 A5/.5 C6/.5 | D6/2 B5 G5 | E6 D6/.5 C6/.5 B5 G5 | A5/.5 B5/.5 C6 E6/2 | F6 E6/.5 D6/.5 C6 A5 | G5/2 -/2";
    const chords = "C Am F G C Am F G";
    bars(5, 4, chords, (at, c, i) => {
      drum(at, { snareOn: i > 1 });
      bass(at, c);
      if (i === 0) coin(at, 72);
      if (i > 3) arp(at, c, 0.018);
    });
    seq(5, 4, world, (b, m, n) =>
      pulse(t, b, m, n * 0.9, 0.115, { pan: 0.2, vib: n >= 1 ? 0.1 : 0 }),
    );
    // Bouncier, three voices.
    bars(13, 4, "F G Em Am F G C G", (at, c, i) => {
      drum(at);
      [0, 1.5, 2, 3.5].forEach((b) => triangle(t, at + b, c.root, 0.4, 0.24));
      for (let b = 0.5; b < 4; b += 1) square(t, at + b, c.notes[2], 0.25, 0.04, { pan: -0.35 });
      if (i % 4 === 3) shout(t, at + 3, [c.notes[0], c.notes[2]], 0.11, "eh", 3);
    });
    seq(
      13,
      4,
      "A5/.5 -/.5 C6/.5 A5/.5 F5 A5 | B5/.5 -/.5 D6/.5 B5/.5 G5/2 | G5/.5 -/.5 B5/.5 G5/.5 E5 G5 | C6 B5/.5 A5/.5 E5/2 | A5/.5 -/.5 C6/.5 A5/.5 F6 E6 | D6/.5 -/.5 B5/.5 G5/.5 D6/2 | E6/.5 C6/.5 G5/.5 C6/.5 E6 G6 | D6/2 -/2",
      (b, m, n) => {
        square(t, b, m, n * 0.85, 0.075, { pan: 0.25 });
        pulse(t, b + 0.5, m - 12, 0.2, 0.05, { pan: -0.25 });
      },
    );
    // Underground: sparse bass, dripping notes, ghostly "ooo".
    bars(21, 4, "Am Am F E Am Am Dm E", (at, c, i) => {
      triangle(t, at, c.root - (c.root > 47 ? 12 : 0), 0.9, 0.24);
      triangle(t, at + 2.5, c.root, 0.4, 0.16);
      [1, 1.75, 3.5].forEach((b, k) =>
        square(t, at + b, c.notes[k] + 24, 0.1, 0.028, { pan: k - 1, echo: 0.45 }),
      );
      if (i % 2) sing(t, at, c.notes[2], 3, 0.045, "oo", { attack: 0.5 });
      if (i > 3)
        for (let b = 0; b < 4; b += 1)
          hit(t, at + b, 0.05, 7000, 1, 0.045, fade(0.01), { echo: 0.2 });
    });
    seq(
      21,
      4,
      "E5/1.5 A5/.5 C6/2 | B5/.5 C6/.5 B5/3 | A5/1.5 F5/.5 C5/2 | E5/3 - | E5/1.5 A5/.5 E6/2 | D6/.5 E6/.5 C6/3 | F5 A5 D6 F6 | E6/2 -/2",
      (b, m, n) => pulse(t, b, m - 12, n * 0.9, 0.09, { vib: 0.2, echo: 0.35 }),
    );
    // The overworld again, with a counter-melody and the chip choir.
    bars(29, 4, chords, (at, c) => {
      drum(at);
      bass(at, c);
      arp(at, c);
      c.notes.forEach((m) => sing(t, at, m, 3.6, 0.018, "ah", { attack: 0.2 }));
    });
    seq(29, 4, world, (b, m, n) =>
      pulse(t, b, m, n * 0.9, 0.11, { pan: 0.2, vib: n >= 1 ? 0.1 : 0 }),
    );
    seq(29, 4, "E5/4 | A5/4 | C6/2 A5/2 | B5/4 | G5/4 | E5/2 A5/2 | A5/4 | B5/2 D5/2", (b, m, n) =>
      square(t, b, m, n * 0.95, 0.035, { pan: -0.3 }),
    );
    // A last level up, then back to two channels.
    bars(37, 4, "F G Am Am F G C C", (at, c, i) => {
      if (i < 6) {
        drum(at);
        arp(at, c, 0.026);
      } else drum(at, { snareOn: false });
      bass(at, c);
      if (i === 1 || i === 5) shout(t, at + 3, [67, 71], 0.11, "eh", 3);
    });
    seq(
      37,
      4,
      "F5 A5 C6 F6 | G5 B5 D6 G6 | A6/1.5 E6/.5 C6/2 | -/4 | F5 A5 C6 F6 | D6 G6 F6 D6 | E6/.5 G6/.5 C7 G6/2 | -/4",
      (b, m, n) => pulse(t, b, m, n * 0.85, 0.09, { pan: 0.2 }),
    );
    coin(160, 72);
    coin(176, 67);
  },
};
