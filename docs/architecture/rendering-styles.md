# Rendering styles

The **Style** setting (Settings > Display) chooses how the world and the play screen look. It can be
changed in the middle of a run. A world may name its own default. This is the design as built (SCR-1840 to 1844, 1890 and 1891, 2026-12-26). The
behavior is specified in [07 §10](../spec/07-world-rendering-camera.md).

**Contents:** [Decisions](#decisions) · [The styles](#the-styles) ·
[How it is built](#how-it-is-built) · [Quality presets](#quality-presets) ·
[Motion, effects and portraits](#motion-effects-and-portraits) · [Not built](#not-built) ·
[Not measured](#not-measured)

## Decisions

| Question                | Decision (human, 2026-12-26)                                                  |
| ----------------------- | ----------------------------------------------------------------------------- |
| Default style           | The world's `style`, else Lifelike (SCR-1950)                                 |
| Who picks the style     | The player, in Settings, at any time; a pick wins over every world's          |
| What world files know   | Only their default: the optional `style` field of the `.world`                |
| Objects                 | One shared model per object, restyled by code. No per-style files in worlds   |
| What a style may change | Looks only: never words, meanings, floor plan, speeds, timers or scores       |
| World colors            | A style may soften, gray or darken them. It does not swap one hue for another |

## The styles

| Style      | People                     | Surfaces and light                           | Over heads and floor markers | Label font          |
| ---------- | -------------------------- | -------------------------------------------- | ---------------------------- | ------------------- |
| Lifelike   | Adult proportions          | Planks, carpet, tiles, plaster; warm light   | Glass tags, fine rings       | Inter               |
| Comic      | Chunky heroes              | Cel shading, halftone, inked outlines        | Speech balloons, fat wedges  | Bangers, Comic Neue |
| Pixel      | Sprites                    | 300-line dithered picture, brick             | Pixel boxes, block arrows    | Press Start 2P      |
| Storybook  | Robes, hats, staffs        | Flagstones, timbered walls, door lanterns    | Parchment, rune circles      | Cinzel              |
| Sketch     | Doodles                    | Pencil wash, shaky second line, hatching     | Notes, scribbled loops       | Patrick Hand        |
| Noir       | Trench coats, one red item | Gray with true reds, hard contrast, vignette | Typed captions, spotlights   | Special Elite       |
| Papercraft | Flat cut-outs              | Card grain, cut edges, drop shadows          | Paper tags, folded arrows    | Fredoka             |
| Cyber      | Lit jackets and visors     | Night panels, neon seams, glow               | Neon frames, split hex rings | Orbitron, Rajdhani  |

Each style also has its own ceiling in first person (`ceilings.ts`,
[07 §10](../spec/07-world-rendering-camera.md)), doors (trim on the leaf, knob or lever and its color), room signs, stair
and elevator floor labels, marks, speech bubbles and play screen interface. Lock borders keep the
same colors in every style. The main menu and the World Editor keep one interface.

## How it is built

Styles change drawing only; the simulation does not know which one is on. All of it is in
`src/render/styles/` and `src/ui/*.css`.

| Part                                      | Where                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| Labels, signs, marks, knobs, marker shape | `skin.ts`, one record per style                                              |
| Surface patterns and materials            | `surfaces.ts`, shader changes on top of the world's colors                   |
| Ceilings: pattern, lamps and odd pieces   | `ceilings.ts`, over the room's own shade                                     |
| Door trim                                 | `doors.ts`, drawn in each leaf's own coordinates                             |
| Sky, lights, tone mapping, redressing     | `scene.ts`                                                                   |
| The hour's light (07 §11)                 | `daylight.ts`                                                                |
| Post-processing                           | `ink.ts` (outlines, pencil, noir, paper), `glow.ts` (bloom), `pass.ts` picks |
| People                                    | one `*-figure.ts` per style, shared parts in `rig.ts`                        |
| Walk and particles                        | `gait.ts`, `effects.ts`                                                      |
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

## Motion, effects and portraits

| Style      | Walk                                       | In the air                        | Portrait                          |
| ---------- | ------------------------------------------ | --------------------------------- | --------------------------------- |
| Lifelike   | Short swings with bending knees and elbows | Dust motes                        | Large head, soft light, fine line |
| Comic      | Big bouncy swings with squash              | Dust puffs                        | Thick ink, hard shade, dots       |
| Pixel      | Two hops in four frames                    | Square dust                       | The sprite's head and shoulders   |
| Storybook  | A floating glide                           | Sparks around and behind; flicker | Pointed hat and robe              |
| Sketch     | Redrawn eight times a second               | Scribbled loops                   | Pencil, hatching, a second line   |
| Noir       | Long slow strides, head down               | Falling dust and smoke            | Fedora, blind light, red tie      |
| Papercraft | The card rocks from corner to corner       | Falling scraps                    | Cut paper sheets                  |
| Cyber      | A leaning skate                            | Rising bits and a neon trail      | Neon rim and visor                |

The walk is `gait.ts` (the same walk phase, played differently; nobody moves faster), particles are
a fixed pool of 48 sprites in `effects.ts`, and portraits are `game/StyledPortrait.tsx`. Particles
are off on Low; they and the lantern flicker are off when the device asks for reduced motion.

## Not built

- Screen-space ambient occlusion in Lifelike. It would ignore lowered and see-through walls, so the
  shade is painted on the walls.

## Not measured

No phone or desktop GPU was timed. Software rendering put Lifelike on Medium about level with the
plain look it replaced. A floor with hundreds of rooms has not been timed.
