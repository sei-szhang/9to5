// "Departure Chime" (SCR-2140), made by tools/make-world-music.mjs.
import { bars, seq } from "../arrange.mjs";
import {
  celesta,
  clap,
  hat,
  kick,
  pad,
  pulse,
  sing,
  string,
  synthBass,
  synthLead,
  tone,
} from "../synth.mjs";

/** The opening: the sample clip human picked, as it was. */
function opening(t) {
  const chime = (at, third, v = 0.14) =>
    [
      [0, 76],
      [0.5, 85],
      [1, third],
    ].forEach(([b, m]) => {
      celesta(t, at + b, m, v, { echo: 0.45 });
      synthLead(t, at + b, m - 12, 0.4, v * 0.2);
    });
  const chords = [
    [33, [57, 61, 64, 68]],
    [30, [57, 61, 64, 66]],
    [38, [57, 62, 66, 69]],
    [40, [59, 62, 64, 69]],
    [33, [57, 61, 64, 69]],
  ];
  chords.forEach(([root, ch], i) => {
    const at = i * 4;
    const len = i === 4 ? 2 : 4;
    pad(t, at, ch, len, i < 2 ? 0.014 : 0.022);
    for (let s = 0; s < len; s += 0.5)
      string(t, at + s, ch[[0, 1, 2, 3, 2, 1, 2, 3][s * 2]] + 12, 0.1 + i * 0.015, {
        ring: 0.25,
        soft: Math.max(0.1, 0.8 - i * 0.2),
        pan: s % 1 ? 0.45 : -0.45,
        echo: 0.35,
      });
    if (i > 0)
      for (let b = 0; b < len; b += 1) {
        kick(t, at + b, 0.26);
        synthBass(t, at + b + 0.5, root + 12, 0.35, 0.15);
        if (b % 2) clap(t, at + b, 0.13);
        hat(t, at + b + 0.5, 0.05);
      }
  });
  chime(0, 81);
  chime(4, 81);
  [
    [6, 83, 0.5],
    [6.5, 85, 0.5],
    [7, 81, 0.9],
  ].forEach(([b, m, n]) => synthLead(t, b, m - 12, n, 0.06));
  // The chime comes out slightly wrong once, then corrected.
  chime(8, 80);
  chime(10, 81, 0.16);
  chime(12, 81);
  synthLead(t, 14, 71, 0.9, 0.06);
  synthLead(t, 15, 73, 0.9, 0.065);
  [
    [12, 69],
    [13, 73],
    [14, 76],
    [15, 74],
  ].forEach(([b, m]) => sing(t, b, m, 0.7, 0.06, "oh", { pan: 0.2 }));
  chime(16, 81);
  synthBass(t, 16, 33, 1.6, 0.22);
  synthLead(t, 16.5, 76, 1.5, 0.05);
  sing(t, 16, 73, 2, 0.06, "ah");
}

export default {
  id: "departure-chime",
  title: "Departure Chime",
  bpm: 112,
  meter: 4,
  swing: 0.5,
  bars: 41,
  render(t) {
    opening(t);
    /** Low, high, middle. */
    const chime = (at, c, v = 0.11) =>
      [c.notes[0] + 12, c.notes[2] + 24, c.notes[1] + 12].forEach((m, k) => {
        celesta(t, at + k / 2, m, v, { echo: 0.45 });
      });
    const pads = (at, c, v = 0.018) => pad(t, at, c.notes, 4, v);
    const arp = (at, c, soft = 0.4, v = 0.09) =>
      [0, 1, 2, 0, 2, 1, 0, 2].forEach((k, s) =>
        string(t, at + s / 2, c.notes[k] + 12, v, {
          ring: 0.25,
          soft,
          pan: s % 2 ? 0.45 : -0.45,
          echo: 0.35,
        }),
      );
    const groove = (at, c, { claps = true } = {}) => {
      for (let b = 0; b < 4; b += 1) {
        kick(t, at + b, 0.24);
        hat(t, at + b + 0.5, 0.045);
      }
      for (const b of [0.5, 1.5, 2.5, 3.25, 3.5]) synthBass(t, at + b, c.root, 0.3, 0.15);
      if (claps) for (const b of [1, 3]) clap(t, at + b, 0.12);
    };
    const lead = (b, m, n, v = 0.06) => synthLead(t, b, m, n * 0.85, v);
    const chords = "Amaj7 F#m7 Dmaj7 E Amaj7 C#m7 Dmaj7 E";
    // The busy groove: each phrase opens with the chime, calls and answers overlap.
    const calls =
      "-/1.5 E5/.5 A5 G#5 | F#5/1.5 E5/.5 C#5/2 | -/1.5 F#5/.5 A5 C#6 | B5/3 - | -/1.5 E5/.5 A5 B5 | C#6/1.5 B5/.5 G#5/2 | F#5 A5 C#6 A5 | B5/2 -/2";
    bars(5, 4, chords, (at, c, i) => {
      pads(at, c);
      arp(at, c, 0.45);
      groove(at, c, { claps: i > 1 });
      if (i % 2 === 0) chime(at, c);
    });
    seq(5, 4, calls, (b, m, n) => lead(b, m - 12, n));
    bars(13, 4, chords, (at, c, i) => {
      pads(at, c);
      arp(at, c, 0.25);
      groove(at, c);
      if (i % 2 === 0) chime(at, c, 0.08);
    });
    seq(13, 4, calls, (b, m, n) => lead(b, m - 12, n));
    // The radio traffic answering, two beats late.
    seq(
      14,
      4,
      "-/2 A5/.5 B5/.5 C#6 | -/4 | -/2 C#6/.5 B5/.5 A5 | -/4 | -/2 G#5/.5 A5/.5 B5",
      (b, m, n) => pulse(t, b, m - 12, n * 0.8, 0.05, { pan: 0.45, echo: 0.4 }),
    );
    // Night: floating pads and a solo cello, a hushed "mm".
    bars(21, 4, "F#m7 Dmaj7 A E F#m7 Dmaj7 Bm7 E", (at, c, i) => {
      pads(at, c, 0.024);
      c.notes.forEach((m) => sing(t, at, m, 3.8, 0.018, "mm", { attack: 0.8 }));
      if (i % 2) chime(at + 2, c, 0.05);
    });
    seq(
      21,
      4,
      "C#4/2 E4 A4 | F#4/3 E4 | E4/2 C#4 A3 | B3/4 | C#4/2 E4 C#5 | A4/2 F#4 D4 | D4 F#4 B4 D5 | B4/4",
      (b, m, n) =>
        tone(t, b, m - 12, n * 0.95, 0.09, [1, 0.8, 0.5, 0.35, 0.25, 0.15, 0.1], {
          attack: 0.18,
          release: 0.2,
          vib: 0.22,
          breath: 0.08,
          echo: 0.4,
        }),
    );
    // Take-off: the plucks open up and the groove lifts.
    bars(29, 4, chords, (at, c, i) => {
      pads(at, c, 0.02 + i * 0.0012);
      arp(at, c, Math.max(0.1, 0.85 - i * 0.11), 0.07 + i * 0.006);
      groove(at, c, { claps: i > 1 });
      if (i % 2 === 0) chime(at, c, 0.1);
      if (i >= 4)
        [0, 1, 2].forEach((b) =>
          sing(t, at + b, c.notes[2 - (b % 2)] + 12, 0.7, 0.045, "oh", { pan: 0.2 }),
        );
    });
    seq(29, 4, calls, (b, m, n) => {
      lead(b, m - 12, n, 0.055);
      if (b >= 33 * 4) lead(b, m, n, 0.022);
    });
    // Gliding back to the pulse.
    bars(37, 4, "Dmaj7 C#m7 Bm7 E", (at, c, i) => {
      pads(at, c);
      arp(at, c, 0.4 + i * 0.12, 0.08);
      if (i < 2) groove(at, c, { claps: false });
      chime(at, c, 0.09 - i * 0.012);
    });
  },
};
