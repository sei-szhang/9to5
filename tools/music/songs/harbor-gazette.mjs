// "Late Edition" (SCR-2140), made by tools/make-world-music.mjs.
import { bars, seq } from "../arrange.mjs";
import {
  TAU,
  bandpass,
  brushSweep,
  brushTap,
  deskBell,
  felt,
  hat,
  noiseSource,
  sing,
  tone,
  typeKey,
  upright,
  vibes,
} from "../synth.mjs";

/** The opening: the sample clip human picked, as it was. */
function opening(t) {
  const horn = [0.8, 1, 0.55, 0.8, 0.45, 0.2, 0.08];
  const trumpet = (b, m, n, o) =>
    tone(t, b, m, n, 0.075, horn, {
      attack: 0.06,
      vib: 0.22,
      breath: 0.08,
      echo: 0.4,
      pan: -0.15,
      ...o,
    });
  trumpet(0.5, 62, 0.6);
  trumpet(1.5, 65, 0.45);
  trumpet(2, 69, 0.9);
  trumpet(3, 72, 0.6);
  trumpet(3.5, 71, 2, { bend: (x) => -Math.min(1, Math.max(0, x - 0.25) * 2) });
  [
    [5.5, 81],
    [6, 77],
    [6.5, 74],
    [7, 73],
  ].forEach(([b, m]) => felt(t, b, m, 0.6, 0.2, { pan: 0.35, echo: 0.45 }));
  trumpet(8, 62, 0.5);
  trumpet(8.5, 65, 0.4);
  trumpet(9, 69, 0.9);
  trumpet(10, 72, 0.6);
  trumpet(10.5, 74, 2.6);
  const sax = (b, m, n) =>
    tone(t, b, m, n, 0.05, [1, 0.7, 0.6, 0.35, 0.25, 0.15, 0.08], {
      attack: 0.08,
      vib: 0.2,
      breath: 0.15,
      pan: 0.3,
    });
  sax(8, 57, 1.8);
  sax(10, 58, 1.8);
  sax(12, 57, 1.8);
  [38, 40, 41, 45, 43, 41, 40, 45, 46, 45, 43, 45, 38].forEach((m, b) =>
    upright(t, b, m, b === 12 ? 2 : 0.85, 0.24),
  );
  [
    [0, [53, 57, 60, 64]],
    [4, [50, 55, 58, 62]],
    [8, [53, 57, 60, 64]],
    [10, [50, 55, 58, 62]],
    [12, [54, 57, 61, 64]],
  ].forEach(([b, ch]) => ch.forEach((m, k) => felt(t, b + k * 0.05, m, 2.5, 0.07, { echo: 0.35 })));
  for (let b = 0; b < 12; b += 2) {
    brushSweep(t, b, 0.07);
    brushTap(t, b + 1, 0.14);
  }
  [62, 65, 69].forEach((m) => sing(t, 12, m, 1.8, 0.055, "mm", { attack: 0.25 }));
  // Typewriter keys and bell.
  [4, 4.5, 4.66, 5, 12.5, 12.75, 13, 13.33].forEach((b) => typeKey(t, b, 0.14));
  deskBell(t, 13.66, 0.06);
}

export default {
  id: "late-edition",
  title: "Late Edition",
  bpm: 84,
  meter: 4,
  swing: 0.66,
  bars: 32,
  render(t) {
    // Rain on the window, all the way through: whole waves of swell, so it joins up.
    const rain = noiseSource(3);
    const drops = bandpass(3800, 0.5);
    const length = 32 * 4 * t.beat;
    t.play(0, length, (s) => (0.02 + 0.005 * Math.sin((TAU * 36 * s) / length)) * drops(rain()), {
      echo: 0,
      loose: 0,
    });
    opening(t);
    const horn = [0.8, 1, 0.55, 0.8, 0.45, 0.2, 0.08];
    const trumpet = (b, m, n, o) =>
      tone(t, b, m, n, 0.072, horn, {
        attack: 0.06,
        vib: 0.22,
        breath: 0.08,
        echo: 0.4,
        pan: -0.15,
        ...o,
      });
    const sax = (b, m, n, v = 0.045) =>
      tone(t, b, m, n, v, [1, 0.7, 0.6, 0.35, 0.25, 0.15, 0.08], {
        attack: 0.08,
        vib: 0.2,
        breath: 0.15,
        pan: 0.3,
      });
    const walk = (at, c, next, busy) => {
      if (busy)
        [c.root, c.notes[0] - 12, c.root + 7, next.root + 1].forEach((m, k) =>
          upright(t, at + k, m, 0.85, 0.23),
        );
      else {
        upright(t, at, c.root, 1.8, 0.23);
        upright(t, at + 2, c.root + 7, 1.7, 0.18);
      }
      brushSweep(t, at, 0.065);
      brushTap(t, at + 1, 0.12);
      brushSweep(t, at + 2, 0.065);
      brushTap(t, at + 3, 0.14);
    };
    const comp = (at, c, v = 0.065) =>
      c.notes.forEach((m, k) => felt(t, at + k * 0.05, m, 2.4, v, { echo: 0.35 }));
    // The trumpet's question, sung out; the piano answers in short clues.
    bars(4, 4, "Dm9 Gm7 Dm9 A7 Bbmaj7 Gm7 A7 Dm9", (at, c, i, next) => {
      walk(at, c, next, false);
      comp(at, c);
    });
    seq(
      4,
      4,
      "D4/.5 F4/.5 A4 C5 B4 | Bb4/3 - | D4/.5 F4/.5 A4 C5 D5 | C#5/3 - | D5/1.5 C5/.5 A4 F4 | G4 Bb4 D5/2 | E5/1.5 C#5/.5 Bb4 A4 | D4/3 -",
      (b, m, n) =>
        trumpet(b, m, n * 0.95, n >= 3 ? { bend: (x) => -Math.max(0, x - 0.7) * 1.5 } : {}),
    );
    for (const bar of [5, 7, 11])
      seq(bar, 4, "-/1.5 A5/.5 F5/.5 D5/.5 C#5", (b, m) =>
        felt(t, b, m, 0.6, 0.17, { pan: 0.35, echo: 0.45 }),
      );
    // Out on the beat: walking bass and saxophone, the typewriter going.
    bars(12, 4, "Dm7 Gm7 C7 Fmaj7 Bbmaj7 Em7 A7 Dm7", (at, c, i, next) => {
      walk(at, c, next, true);
      comp(at + 1.5, c, 0.055);
      hat(t, at + 1, 0.045);
      hat(t, at + 3, 0.045);
      for (const b of [0.5, 0.75, 1, 2.5, 3, 3.25]) if ((i + b * 4) % 3) typeKey(t, at + b, 0.06);
      if (i % 4 === 3) deskBell(t, at + 3.66, 0.04);
      if (i % 2)
        [2, 2.66, 3].forEach((b, k) =>
          sing(t, at + b, c.notes[k], 0.2, 0.05, "ah", { attack: 0.012, pan: -0.3 }),
        );
    });
    seq(
      12,
      4,
      "A3/.5 D4/.5 F4/.5 A4/.5 C5 A4 | Bb4/.5 A4/.5 G4/.5 F4/.5 D4/2 | E4/.5 G4/.5 Bb4/.5 D5/.5 C5 G4 | A4/2.5 F4/.5 E4 | D4/.5 F4/.5 A4/.5 D5/.5 C5 Bb4 | B4/1.5 G4/.5 E4/2 | C#4/.5 E4/.5 G4/.5 Bb4/.5 A4 G4 | F4/1.5 D4/.5 -/2",
      (b, m, n) => sax(b, m, n * 0.9, 0.06),
    );
    // Late night: the piano alone with the rain, vibraphone and a bowed bass.
    bars(20, 4, "Bbmaj7 A7 Dm9 D7 Gm7 C7 Fmaj7 A7", (at, c, i) => {
      comp(at, c, 0.075);
      tone(t, at, c.root, 3.8, 0.05, [1, 0.6, 0.4, 0.2, 0.1], { attack: 0.3, vib: 0.1 });
      if (i % 2) vibes(t, at + 2, c.notes[2] + 12, 0.06, { pan: 0.45, echo: 0.45 });
    });
    seq(
      20,
      4,
      "D5/1.5 F5/.5 A5/2 | G5 E5 C#5/2 | F5/1.5 E5/.5 D5 A4 | C5/3 - | Bb4 D5 G5/2 | A5 G5/.5 E5/.5 C5/2 | E5/1.5 C5/.5 A4/2 | C#5/2 -/2",
      (b, m, n) => felt(t, b, m, n, 0.2, { pan: 0.2, echo: 0.45 }),
    );
    // The full band, a warm hummed chorus, then an exhale into the rain.
    bars(28, 4, "Gm7 A7 Dmaj7 A7", (at, c, i, next) => {
      walk(at, c, next, i < 3);
      comp(at, c);
      c.notes.forEach((m) => sing(t, at, m, 3.5, 0.038, "mm", { attack: 0.35 }));
      for (let b = 0; b < 4; b += 1) if (i < 3) typeKey(t, at + b + 0.66, 0.05);
    });
    seq(28, 4, "Bb4/1.5 D5/.5 G5/2 | E5 C#5 A4/2 | F#5/2 D5 A4 | E5/2 -/2", (b, m, n) => {
      trumpet(b, m, n * 0.95);
      sax(b, m - 12, n * 0.95, 0.035);
    });
  },
};
