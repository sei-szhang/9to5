# Rendering styles

The **Style** setting (Settings > Display) chooses how the world and the play screen look. It can be
changed in the middle of a run. This is the design as built (SCR-1840 to 1844, 2026-12-26). The
behavior is specified in [07 §10](../spec/07-world-rendering-camera.md).

## Decisions

| Question                | Decision (human, 2026-12-26)                                                  |
| ----------------------- | ----------------------------------------------------------------------------- |
| Default style           | Lifelike, which replaces the first look (Toybox)                              |
| Who picks the style     | The player, in Settings, at any time                                          |
| What world files know   | Nothing: no style field, and Create from AI is not told about styles          |
| Objects                 | One shared model per object, restyled by code. No per-style files in worlds   |
| What a style may change | Looks only: never words, meanings, floor plan, speeds, timers or scores       |
| World colors            | A style may soften, gray or darken them. It does not swap one hue for another |

## The styles

| Style      | People                     | Surfaces and light                           | Over heads and floor markers | Font                |
| ---------- | -------------------------- | -------------------------------------------- | ---------------------------- | ------------------- |
| Lifelike   | Adult proportions          | Planks, carpet, tiles, plaster; warm light   | Glass tags, fine rings       | Inter               |
| Comic      | Chunky heroes              | Cel shading, halftone, inked outlines        | Speech balloons, fat wedges  | Bangers, Comic Neue |
| Pixel      | Sprites                    | 300-line dithered picture, brick             | Pixel boxes, block arrows    | Press Start 2P      |
| Storybook  | Robes, hats, staffs        | Flagstones, timbered walls, door lanterns    | Parchment, rune circles      | Cinzel              |
| Sketch     | Doodles                    | Pencil wash, shaky second line, hatching     | Notes, scribbled loops       | Patrick Hand        |
| Noir       | Trench coats, one red item | Gray with true reds, hard contrast, vignette | Typed captions, spotlights   | Special Elite       |
| Papercraft | Flat cut-outs              | Card grain, cut edges, drop shadows          | Paper tags, folded arrows    | Fredoka             |
| Cyber      | Lit jackets and visors     | Night panels, neon seams, glow               | Neon frames, split hex rings | Orbitron, Rajdhani  |
| Toybox     | The first figure           | Flat color                                   | The first labels and arrows  | System              |

Each style also has its own doors (trim on the leaf, knob or lever and its color), room signs, stair
and elevator floor labels, marks, speech bubbles and play screen interface. Lock borders keep the
same colors in every style. The main menu and the World Editor keep one interface.

Toybox stays selectable until Lifelike has been checked on a phone, then it is removed.

## How it is built

Styles change drawing only; the simulation does not know which one is on. All of it is in
`src/render/styles/` and `src/ui/*.css`.

| Part                                      | Where                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| Labels, signs, marks, knobs, marker shape | `skin.ts`, one record per style                                              |
| Surface patterns and materials            | `surfaces.ts`, shader changes on top of the world's colors                   |
| Door trim                                 | `doors.ts`, drawn in each leaf's own coordinates                             |
| Sky, lights, tone mapping, redressing     | `scene.ts`                                                                   |
| Post-processing                           | `ink.ts` (outlines, pencil, noir, paper), `glow.ts` (bloom), `pass.ts` picks |
| People                                    | one `*-figure.ts` per style, shared parts in `rig.ts`                        |
| Fonts                                     | `fonts.ts`, open-license files built into the HTML (`NOTICE.md`)             |
| Play screen                               | a `data-style` attribute on the document while playing                       |

Surfaces are always dressed from the world's plain material, so switching styles never stacks one
style on another. Labels are drawn after any post-processing, so words stay sharp.

## Quality presets

| Style                           | Low                      | Medium               | High                             |
| ------------------------------- | ------------------------ | -------------------- | -------------------------------- |
| Lifelike                        | Plain surfaces           | Patterns, warm light | Gloss, reflections, soft shadows |
| Comic, Sketch, Noir, Papercraft | No post-processing       | Full look            | Adds shadows                     |
| Storybook                       | Plain surfaces, no bloom | Full look            | Adds shadows                     |
| Cyber                           | No bloom                 | Full look            | Adds shadows                     |
| Pixel                           | Same look                | Same look            | Same look, no shadows            |

Related: a frame rate limit (Off, 60, 30, Auto) and tiling of repeated built-in props, so that large
floors only draw what is near the view.

## Not built

The approved design also described these. They are left for later.

- Motion per style (stepped pixel walk, squash, floating cloaks). All styles share one walk; sprite
  and cut-out people bob.
- Extra effects: speed lines, sparkles, dust motes, flame flicker.
- Portraits redrawn per style. They are only tinted to match.
- A light and a dark interface for each style. Each has one.
- Screen-space ambient occlusion in Lifelike. It would ignore lowered and see-through walls, so the
  shade is painted on the walls.

## Not measured

No phone or desktop GPU was timed. Software rendering put Lifelike on Medium about level with
Toybox. A floor with hundreds of rooms has not been timed.
