## D-1770: The largest files are split by feature and unused code is removed

- So that a change to one feature needs less of the code read, the week rules, the play session,
  the play screen, the world viewer, the content checks and the renderer are each a folder of
  files by feature. The [module map](../../architecture/modules.md) says which file owns what.
- `WorkWeekRun`, `GameSession` and `ThreeRenderer` keep their public members. Each is now a chain
  of classes, one per file, so that no caller or test had to change how it uses them.
- Removed: the info popup for clicked objects (nothing had opened it since issue #2), helpers that
  only their own tests used, unused styles, unused test fakes and the `pngjs` dependency. The game
  plays as before.
