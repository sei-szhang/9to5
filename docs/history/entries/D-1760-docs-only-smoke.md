## D-1760: CI skips the browser tests when only documents change

- So that a documents change cannot send a failure email over the game, a pull request or push that
  changes documents alone no longer runs the browser smoke tests. The build, the other checks and the
  required "Lint, test, build" check still run.
- "Documents" are the files under `docs/` and the Markdown files at the root, except the ones built
  into the game (`tools/docs-only.mjs`; a test fails when the game imports one that is not listed).
- A change that cannot be compared with its base runs the browser tests.
