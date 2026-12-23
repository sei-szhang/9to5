## SCR-1530: new names for the main elements

- Date / milestone: 2026-12-23
- Status: implemented-pending-spec
- Spec sections affected: all of docs/spec/, docs/schemas/, the manual and the content
- Change: Scenario is now **World**, Variant is **Scenario**, Coworker is **Colleague** (NPC is fine in
  design docs), Avatar is **Character** and the Premade filter is **Themed**. The first themed world,
  Launch Week, is **Topple & Co.** File formats follow: `<folder>.scnr` / `9to5-scenario` is
  `<folder>.world` / `9to5-world`; `cfg/variants.json` / `9to5-variants` is `cfg/scenarios.json` /
  `9to5-scenarios`; `cfg/avatars.json` / `9to5-avatars` is `cfg/characters.json` / `9to5-characters`;
  `coworkerPlacements` and `coworkerId` are `colleaguePlacements` and `colleagueId`. Links use
  `?scenario=` and `?character=`. Format versions are unchanged. The blueprint format is unchanged.
- Old files and saved progress no longer load: the human said nothing but a v2 blueprint exists.
- Reason: clearer to new players (human's feedback).
- Impact on other modules / phases: everything that reads or writes world files.
