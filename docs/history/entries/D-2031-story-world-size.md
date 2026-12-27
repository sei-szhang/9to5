## D-2031: Eight story worlds need no speed or size work, and reuse built-in music

- Probe (2026-12-27): seven copies of Topple & Co. without their own music beside it, about 1.8 MB
  each.
- The single file grew from 29 MB to 45 MB, of a 100 MB budget. The page opened in 1.4 s, the Play
  list with eight story worlds in 0.5 s and the World Inspector list in 0.3 s, with no GPU.
- A floor of 50 × 36 m with six 32-sided rings builds in under 30 ms.
- Decision: nothing to speed up. A story world names built-in music (`game-…` clips) in its sound
  layout and ships no audio files: a world with its own two songs is 4 MB larger.
