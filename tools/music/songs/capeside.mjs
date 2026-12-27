// "Heroic, Mostly" (SCR-2140), made by tools/make-world-music.mjs.
import { bars, seq } from "../arrange.mjs";
import {
  brass,
  guitar,
  hat,
  kick,
  knock,
  marimba,
  organ,
  recorder,
  shout,
  sing,
  snap,
  snare,
  surf,
  synthBass,
  tone,
  upright,
} from "../synth.mjs";

/** The opening: the sample clip human picked, as it was. */
function opening(t) {
  const fanfare = (at, v) => {
    [
      [0, 64, 0.4],
      [0.5, 69, 0.4],
      [1, 71, 0.9],
    ].forEach(([b, m, n]) => {
      brass(t, at + b, m, n, v, { pan: 0.25 });
      brass(t, at + b, m - 5, n, v * 0.6, { pan: -0.25 });
    });
    brass(t, at + 2, 75, 1.2, v * 0.8, {
      bend: (x) => -Math.min(1, Math.max(0, x - 0.35) * 2.5),
      attack: 0.06,
    });
  };
  const riff = [
    [0, 52],
    [0.5, 55],
    [1, 57],
    [1.5, 59],
    [2.5, 58],
    [3, 57],
    [3.5, 55],
  ];
  riff.forEach(([b, m]) => surf(t, b, m + 12, 0.24, { pan: -0.2 }));
  fanfare(4, 0.06);
  for (let b = 0; b < 8; b += 1) {
    guitar(t, b, [40, 40, 43, 45][b % 4], 0.35, { ring: 0.3 });
    synthBass(t, b + 0.5, [40, 43, 45, 46][b % 4], 0.3, 0.16);
    if (b % 2) snap(t, b, 0.3);
    kick(t, b - (b % 2 ? 0.5 : 0), 0.22);
    hat(t, b + 0.5, 0.05);
  }
  [4, 5.5].forEach((b) => [64, 68, 71].forEach((m) => organ(t, b, m, 0.4, 0.022)));
  shout(t, 7.5, [52, 59, 64], 0.14, "ah", -2);
  riff.forEach(([b, m]) => {
    surf(t, 8 + b, m + 12, 0.2, { pan: -0.3 });
    synthBass(t, 8 + b, m - 12, 0.35, 0.16);
  });
  for (let b = 8; b < 12; b += 1) {
    snare(t, b + (b % 2 ? 0 : 0.5), 0.14);
    snap(t, b, 0.2);
    hat(t, b + 0.5, 0.06);
  }
  // The machine powers down, then restarts at once.
  tone(t, 12, 76, 1.6, 0.09, [1, 0.5, 0.33, 0.25, 0.2], {
    bend: (x) => -36 * x * x,
    release: 0.02,
  });
  fanfare(14, 0.075);
  kick(t, 14, 0.3);
  snare(t, 14, 0.12);
  [52, 59].forEach((m) => surf(t, 14, m, 0.25));
  [
    [14, 71, "oo"],
    [15, 76, "oh"],
    [16, 75, "ah"],
  ].forEach(([b, m, v]) => sing(t, b, m, b === 16 ? 1.4 : 0.9, 0.07, v));
  synthBass(t, 16, 35, 1, 0.2);
  [0, 0.25, 0.5].forEach((d, i) => marimba(t, 17 + d, 76 - i * 2, 0.1));
}

export default {
  id: "heroic-mostly",
  title: "Heroic, Mostly",
  bpm: 112,
  meter: 4,
  swing: 0.5,
  bars: 41,
  render(t) {
    opening(t);
    const drums = (at, i, { full = true } = {}) => {
      kick(t, at, 0.22);
      kick(t, at + 2.5, 0.16);
      for (const b of [1, 3]) {
        if (full) snare(t, at + b, 0.11);
        snap(t, at + b, 0.18);
      }
      for (let e = 0; e < 8; e += 1) hat(t, at + e / 2, e % 2 ? 0.055 : 0.03, 0.018);
      if (i % 8 === 7)
        for (let k = 0; k < 4; k += 1) knock(t, at + 3 + k * 0.25, 0.12, 190 + k * 45, 0.3);
    };
    const bass = (at, c) =>
      [0, 1, 1.5, 2.5, 3, 3.5].forEach((b, k) =>
        synthBass(t, at + b, c.root + [0, 12, 7, 0, 10, 7][k], 0.35, 0.15),
      );
    const fanfare = (b, m, n) => {
      brass(t, b, m, n * 0.9, 0.05, {
        pan: 0.25,
        bend: n >= 1.9 ? (x) => -Math.max(0, x - 0.7) * 2 : null,
      });
      brass(t, b, m - 5, n * 0.9, 0.03, { pan: -0.25 });
    };
    // The surf-guitar tune, the brass answering at the end of each phrase and falling short.
    const chords = "Em Em Am B7 Em G Am B7";
    const tune =
      "E4/.5 G4/.5 A4/.5 B4 Bb4/.5 A4/.5 G4/.5 | E4/.5 G4/.5 B4/.5 E5/2.5 | A4/.5 C5/.5 D5/.5 E5 Eb5/.5 D5/.5 C5/.5 | B4/3 - | E4/.5 G4/.5 A4/.5 B4 Bb4/.5 A4/.5 G4/.5 | G4/.5 B4/.5 D5/.5 G5/2.5 | A5 G5/.5 E5/.5 C5 E5 | F#5/2 -/2";
    bars(5, 4, chords, (at, c, i) => {
      drums(at, i);
      bass(at, c);
      if (i % 4 === 3)
        [2, 3.5].forEach((b) => c.notes.forEach((m) => organ(t, at + b, m, 0.3, 0.02)));
    });
    seq(5, 4, tune, (b, m) => surf(t, b, m + 12, 0.2, { pan: -0.2 }));
    seq(8, 4, "B4/.5 E5/.5 F#5 A#4/2", fanfare);
    seq(12, 4, "B4/.5 E5/.5 F#5 D#5/2", fanfare);
    // The brass parade.
    bars(13, 4, "G D Em C G D B7 B7", (at, c, i) => {
      drums(at, i);
      upright(t, at, c.root, 0.9, 0.2);
      upright(t, at + 2, c.root + 7, 0.9, 0.18);
      for (let b = 0.5; b < 4; b += 1) c.notes.forEach((m) => organ(t, at + b, m, 0.25, 0.016));
      if (i % 4 === 3) shout(t, at + 3, c.notes, 0.11, "ah", -2);
    });
    seq(
      13,
      4,
      "D5 G5/.5 G5/.5 B5 A5 | F#5/1.5 D5/.5 A5/2 | G5 B5/.5 B5/.5 E5 G5 | C5/3 - | D5 G5/.5 G5/.5 B5 D6 | C6/.5 B5/.5 A5 F#5 D5 | B4/.5 D#5/.5 F#5 A5 B5 | A5/2 -/2",
      fanfare,
    );
    // Tiptoeing: walking bass, a flute, a sneaky "doo-ba".
    bars(21, 4, "Am Em Am Em F Em F B7", (at, c, i, next) => {
      [c.root, c.notes[1] - 12, c.root + 7, next.root - 1].forEach((m, k) =>
        upright(t, at + k, m, 0.5, 0.22),
      );
      snap(t, at + 1, 0.16);
      snap(t, at + 3, 0.16);
      hat(t, at + 1.5, 0.04);
      if (i % 2) {
        sing(t, at + 2, c.notes[0], 0.3, 0.05, "oo");
        sing(t, at + 2.5, c.notes[1], 0.5, 0.05, "ah");
      }
      [0.5, 2.5].forEach((b) => marimba(t, at + b, c.notes[0] + 12, 0.07, { pan: 0.4 }));
    });
    seq(
      21,
      4,
      "A5/.5 - /.5 C6/.5 -/.5 E6 -| -/.5 B5/.5 G5 E5/2 | A5/.5 -/.5 C6/.5 -/.5 E6 F6 | E6/3 - | F5 A5 C6 E6 | B5/1.5 G5/.5 E5/2 | F5/.5 G5/.5 A5/.5 B5/.5 C6 D6 | D#6/2 -/2".replace(
        "- /.5",
        "-/.5",
      ),
      (b, m, n) => recorder(t, b, m - 12, n * 0.8, 0.075, { pan: 0.25 }),
    );
    // The fanfare in full, "whoa-oh" at the peak.
    bars(29, 4, chords, (at, c, i) => {
      drums(at, i);
      bass(at, c);
      c.notes.forEach((m) => {
        organ(t, at, m, 3.5, 0.012);
      });
      sing(t, at, c.notes[2] + 12, 1.4, 0.05, "oh");
      sing(t, at + 2, c.notes[1] + 12, 1.4, 0.05, "ah");
      if (i % 4 === 3) shout(t, at + 3.5, [52, 59, 64], 0.12, "ah", -2);
    });
    seq(29, 4, tune, (b, m, n) => {
      surf(t, b, m + 12, 0.17, { pan: -0.3 });
      if (n >= 1) brass(t, b, m, n * 0.8, 0.028, { pan: 0.3 });
    });
    seq(32, 4, "B4/.5 E5/.5 F#5 A#4/2", fanfare);
    // One last trip over the step: power down, straight back to the top.
    bars(37, 4, "Em C Am B7", (at, c, i) => {
      if (i < 3) {
        drums(at, i, { full: false });
        bass(at, c);
      }
    });
    seq(37, 4, "E5/.5 B4/.5 G5/3 | C5/.5 G5/.5 E5/3 | A4/.5 C5/.5 E5 A5/2", (b, m) =>
      surf(t, b, m, 0.2, { pan: -0.2 }),
    );
    tone(t, 160, 71, 2, 0.08, [1, 0.5, 0.33, 0.25, 0.2], {
      bend: (x) => -36 * x * x,
      release: 0.02,
    });
    [0, 0.5, 1].forEach((d, k) => knock(t, 162.5 + d, 0.14, 170 + k * 80, 0));
  },
};
