// Makes Claude's two main menu tracks from code (SCR-1170), after the brief in
// docs/prompts/main-menu-music.md, so they can be tuned and made again. Needs ffmpeg.
// Usage: node tools/make-music.mjs
//
// "Paper Trail" is all strings and wood (felt piano, pizzicato, muted guitar, upright bass,
// brushes). "Window Seat" is electric and metal (electric piano, vibraphone, marimba, synth bass,
// soft drum machine). Everything is written into a buffer that wraps at the end, and the room echo
// is run round the loop, so each track repeats without a seam.
import { execFileSync } from "node:child_process";
import {
  RATE,
  brushSweep,
  brushTap,
  deskBell,
  electric,
  felt,
  guitar,
  hat,
  kick,
  loop,
  loudness,
  marimba,
  mix,
  pad,
  penClick,
  pizz,
  raw,
  rim,
  stapler,
  synthBass,
  typeKey,
  upright,
  vibes,
} from "./music/synth.mjs";

const OUT = new URL("../src/game/sound/builtin/", import.meta.url).pathname;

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

for (const [name, make] of [
  ["paper-trail", paperTrail],
  ["window-seat", windowSeat],
]) {
  const samples = mix(make());
  const gain = 10 ** ((-17.9 - loudness(samples)) / 20);
  const level = samples.map((v) => v * gain);
  const peak = level.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (peak > 0.8) throw new Error(`${name} peaks at ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
  const output = ["-map_metadata", "-1", "-b:a", "80k", `${OUT}${name}.mp3`];
  execFileSync("ffmpeg", ["-v", "error", "-y", ...raw, ...output], {
    input: Buffer.from(level.buffer),
  });
  console.log(`Wrote ${name}.mp3, ${(samples.length / 2 / RATE).toFixed(1)} s`);
}
