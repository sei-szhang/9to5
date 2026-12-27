## D-2180: World songs are written as code

- `tools/music/songs/<world>.mjs` holds each song: the picked sample clip as its opening, then more
  sections after the shape in the world's music prompt, about 90 seconds, wrapping round as a loop.
  The instruments moved from `tools/make-music.mjs` to `tools/music/synth.mjs`, shared with it.
- `node tools/make-world-music.mjs` writes 80 kbps MP3s at -18 LUFS into each world's `lib/audio/`.
- They are world clips, not built-in ones, so the main menu's track list does not change.
