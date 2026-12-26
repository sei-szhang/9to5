## SCR-1790: World Editor feedback (batch 7)

- Date / milestone: 2026-12-26
- Status: implemented-pending-spec (spec docs updated in the same PR)
- Spec sections affected: docs/spec/06 §4 and §5, docs/spec/04 (music and sound), world-map.md,
  audio bank schema
- Change: View, Test, Play and Create from AI are off while anything is unsaved; Discard changes is
  held. The room test button reads "Play from (room id)" and is green like Play, and leaving a run
  started from the editor returns to the Blueprint Test tab. Refresh shows only for a folder on
  disk, at the top right. The Assets tab is named Objects and its GLB view is Preview. The editor
  no longer adds model, picture or sound files. A listed sound whose file is missing is an error.
  The editor's Help has searchable sections. The minigame preview has one level dropdown. The
  computer's AI Chat answers more vaguely and in the world's voice.
- Reason: human feedback.
- Impact on other modules / phases: a world that lists a sound without its file no longer saves or
  loads. Create from AI for sounds now ends with "Add found sounds to the list".
