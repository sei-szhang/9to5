## D-2420: What was done without reproducing the iPhone crash

- Date: 2026-12-28
- Context: there is no iPhone or WebKit to test on. The error page means that the page's process
  ended; why is not known. Memory is the likely reason, not a proven one.
- Measured, on a phone emulated in Chromium: textures and buffers fall from 51 to 19 MB (Culinary 1)
  and from 83 to 55 MB (The Little Museum) at their peak on High. The page's own process, at about
  400 to 600 MB, did not change noticeably.
- Decision: Low, not Medium, after a crash: a phone browser reloads a page once and gives up after the
  second crash. The setting itself changes, so Settings shows what is in force and the player can
  change it back.
- Decision: a page that was hidden or closed when it ended does not count as crashed.
