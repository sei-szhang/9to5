// Writing songs for tools/make-world-music.mjs: note names, and bars of melody and chords.

const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "C4" is 60, "Bb3" 58, "F#5" 78. */
export function midi(name) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  return 12 * (Number(octave) + 1) + STEPS[letter] + { "": 0, "#": 1, b: -1 }[accidental];
}

/**
 * Plays bars of melody, "E5 D5/.5 -/.5 G5/2 | …": a note or `-` for a rest, then its beats (one
 * if not said). Calls `voice(beat, midi, beats)`. Every bar must be `meter` beats long.
 */
export function seq(bar, meter, text, voice) {
  text.split("|").forEach((notes, i) => {
    let b = 0;
    for (const token of notes.trim().split(/\s+/)) {
      const [name, length = "1"] = token.split("/");
      if (name !== "-") voice((bar + i) * meter + b, midi(name), Number(length));
      b += Number(length);
    }
    if (Math.abs(b - meter) > 0.01) throw new Error(`bar "${notes.trim()}" has ${b} beats`);
  });
}

const SHAPES = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  7: [0, 4, 10],
  m7: [0, 3, 10],
  maj7: [0, 4, 11],
  maj9: [4, 11, 14],
  m9: [3, 10, 14],
  9: [4, 10, 14],
  6: [0, 4, 9],
  sus: [0, 5, 7],
  dim: [0, 3, 6],
};

/** A chord's low root (from E2 up) and its notes around middle C. */
function chord(name) {
  const [, root, kind] = /^([A-G][#b]?)(.*)$/.exec(name);
  const low = ((midi(`${root}2`) - 40 + 12) % 12) + 40;
  const notes = SHAPES[kind].map((iv) => ((low + iv - 55 + 24) % 12) + 55).sort((a, b) => a - b);
  return { root: low, notes };
}

/** One chord a bar, "C Am F G": calls `play(beat, chord, bar index, next chord)` for each. */
export function bars(bar, meter, text, play) {
  const list = text.trim().split(/\s+/).map(chord);
  list.forEach((c, i) => play((bar + i) * meter, c, i, list[(i + 1) % list.length]));
}
