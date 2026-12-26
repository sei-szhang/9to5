## D-1840: the sound list names only files that are there

"Make the sound list" wrote clips without files, which a world may no longer hold. It became "Add
found sounds to the list": the AI prompts are built from the full list without saving it, and the
button adds the clips whose files are in `lib/audio/`. The web build's songs, downloaded when
needed, count as there when a built-in world is loaded.
