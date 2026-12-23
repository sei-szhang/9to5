# Voice clips made with ElevenLabs (elevenlabs.io)

**The MIT license of this repository does not cover the files in this folder.**
**Remove them before any commercial use.**

The eight `sfx-hello-*.mp3` greeting voices were made with [ElevenLabs](https://elevenlabs.io) on its
free plan. ElevenLabs' [terms](https://elevenlabs.io/terms-of-use) apply to them: the free plan allows
[non-commercial use only](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform)
and asks for credit to elevenlabs.io, which must stay with the clips.

## Removing them

Delete this folder and build again. The game keeps working: everyone who had one of these voices
greets with one of the three wordless voices made by `tools/make-sounds.mjs`.

## Where else the clips are

- A built game (`9to5.html`, including the live preview and CI artifacts) contains them. A build made
  with this folder is for non-commercial use only; for commercial use, delete the folder first.
- Scenarios and Create from AI packages only name these voices by id. They contain no copy.
