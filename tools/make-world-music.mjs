// Makes the story worlds' songs from code (SCR-2140), after the whole-world prompts in
// docs/prompts/scenario-music.md. Each opens with the ten seconds human picked and goes on from
// there. The track wraps round, room echo and all, so a song repeats without a seam. Needs ffmpeg.
//
//   node tools/make-world-music.mjs [world …]
import { execFileSync } from "node:child_process";
import { loop, loudness, mix, raw, RATE } from "./music/synth.mjs";

const SONGS = [
  "topple-and-co",
  "millwheel-bakery",
  "little-museum",
  "two-names",
  "capeside",
  "bitmap-basement",
  "harbor-gazette",
  "skyport-nine",
];

/** Levels to -18 LUFS and rounds off anything near full scale. */
function level(samples) {
  const gain = 10 ** ((-18 - loudness(samples)) / 20);
  const knee = 0.6;
  return samples.map((v) => {
    const x = v * gain;
    const a = Math.abs(x);
    return a <= knee ? x : Math.sign(x) * (knee + 0.2 * Math.tanh((a - knee) / 0.2));
  });
}

for (const world of process.argv.length > 2 ? process.argv.slice(2) : SONGS) {
  const { default: song } = await import(`./music/songs/${world}.mjs`);
  const track = loop(song.bpm, (song.bars * song.meter) / 4, song.swing);
  song.render(track);
  const samples = level(mix(track));
  const file = new URL(`../content/story/${world}/lib/audio/${song.id}.mp3`, import.meta.url);
  execFileSync("mkdir", ["-p", new URL(".", file).pathname]);
  const output = ["-map_metadata", "-1", "-b:a", "80k", file.pathname];
  execFileSync("ffmpeg", ["-v", "error", "-y", ...raw, ...output], {
    input: Buffer.from(samples.buffer),
  });
  console.log(`${world}: ${song.title}, ${(samples.length / 2 / RATE).toFixed(1)} s`);
}
