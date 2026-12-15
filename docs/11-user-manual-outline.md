# 11 — User Manual Outline

The user manual is a required deliverable (tasking item 7). It lives in the repo as `docs/manual/` (Markdown) and is also reachable in the app (About → User Manual, rendered from the bundled Markdown). Screenshots MUST come from the **bundled presets only** (synthetic, doc 03 §9), never from real floor plans.

## Required structure

| # | Chapter | Phase | Contents |
|---|---|---|---|
| 1 | Introduction | 1 | What 9to5 is, what you need (Chrome), what it does with your data (stays on your machine) |
| 2 | Quick start | 1 | Open `9to5.html` → Play → a preset (e.g. "Demo office (2 floors)") → walk around (5 steps, with screenshots). Mention the hosted preview of `main` (GitHub Pages) for trying it without a download |
| 3 | Getting your floor plans | 1 | How to take good screenshots in Zoom Workplace (one floor per image, consistent zoom, hide panels), which formats work |
| 4 | Importing a building | 1 | Starting from your blueprint folder or from a copy of a preset; one section per wizard step (Floors, Legend, Scale, Extract, Review & Label, Align & Link, Preview & Save), each with: purpose, what's automatic, what you do, tips, common problems |
| 5 | Editing tools reference | 1 | Table of every tool, shortcut and behavior; undo/redo; the room list workflow |
| 6 | Playing | 1 / 2 | The Play lobby (presets and your buildings); controls; camera (right-drag to turn, Home to reset); clicking objects and the object menu; minimap and the floor/room name; world scale (why the building looks roomier than the plan); floors, stairs and elevators. Phase 2: the work week and a typical day; time (when it stops, slows, runs); the four needs and where to refill them; EP vs PP; the Inbox; NPC types; dialogue and typed answers (how grading works, why feedback appears); coding challenges; trainings and deadlines; skills, vendors and items; talking points; the Wednesday status review and the Friday presentation; daily recap and run result |
| 6a | Saving and loading | 2 | Autosave, manual slots, save policy setting, why saves are tied to a building and pack version |
| 6b | Strategy tips | 2 | Planning around needs, choosing EP vs PP, exclusive branches, preparing for Friday |
| 7 | Settings | 1 / 2 | Graphics presets, low walls, units, Files (the remembered blueprint folder; what is and isn't stored), LLM connection (endpoint, model, key, test, record/replay), day length, decision time scale, presenter tools, save policy |
| 7a | Content packs | 1 / 2 | What a pack is; importing a pack; validation report; creating your own (link to the authoring guide) |
| 8 | Managing buildings | 1 | Save, rename, delete, export/import `.9to5.json`, image inclusion, backups |
| 9 | Troubleshooting | 1 | Low FPS; OCR unavailable; LLM connection fails; scale looks wrong; walls missing under icons; rooms merged; outside leaking into the building; storage cleared; using `npm run serve` mode |
| 10 | Diagnostics | 1 | Exporting the diagnostic overlay and report; what each color means; how to report an import problem **without sharing the floor plan** (doc 12) |
| 11 | Privacy and data handling | 1 | Where data is stored, what export includes, API key handling, no network use besides the LLM |
| 12 | Glossary | 1 / 2 | Badge, overlay, bookable area, restricted area, connector, nav grid, POI, start desk, EP, PP, talking point, delayer, quest chain, etc. |
| A | Appendix: notation reference | 1 | Short user-facing version of doc 04 |
| B | Appendix: keyboard shortcuts | 1 | One-page reference |

## Style rules

- Task-oriented ("To link floors…"), second person, short sentences.
- Every procedure is a numbered list with one action per step.
- Every chapter starts with a one-paragraph summary.
- Screenshots: annotated, 1280 px wide, synthetic data only.
- Term consistency: use the glossary terms exactly as defined.
