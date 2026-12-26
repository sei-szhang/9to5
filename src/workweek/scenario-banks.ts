import type { WorldFiles, WorldProblem } from "./types";

/** An entry of a bank or an element that may be kept to some of a world's scenarios (SCR-1520). */
interface Scoped {
  readonly scenarios?: readonly string[];
}

const usedBy =
  (scenarioId: string) =>
  (entry: Scoped): boolean =>
    entry.scenarios?.includes(scenarioId) ?? true;

/**
 * The files as one scenario plays them: without the lines, questions, offers, wall pictures and
 * ending texts of the other scenarios. With no scenario to play, as they are.
 */
export function forScenario(
  files: WorldFiles,
  scenario: { readonly id: string } | undefined,
): WorldFiles {
  if (!scenario) return files;
  const keep = usedBy(scenario.id);
  const { dialogueBank, questionBank, setup, pictures, endings } = files;
  const ownDays = <T extends { readonly days: readonly Scoped[] }>(x: T): T => ({
    ...x,
    days: x.days.filter(keep),
  });
  return {
    ...files,
    dialogueBank: {
      ...dialogueBank,
      linePools: dialogueBank.linePools.filter(keep),
    },
    questionBank: {
      ...questionBank,
      reputation: questionBank.reputation.filter(keep),
      social: questionBank.social.filter(keep),
    },
    setup: {
      ...setup,
      npcPlacements: setup.npcPlacements.map(ownDays),
      ...(setup.objectTasks ? { objectTasks: setup.objectTasks.map(ownDays) } : {}),
      ...(setup.minigameText ? { minigameText: setup.minigameText.filter(keep) } : {}),
      ...(setup.keptItems ? { keptItems: setup.keptItems.filter(keep) } : {}),
    },
    pictures: pictures && { ...pictures, pictures: pictures.pictures.filter(keep) },
    endings: endings && {
      ...endings,
      headlines: endings.headlines.filter(keep),
      lines: endings.lines.filter(keep),
    },
  };
}

/** An entry that names scenarios, with the file and id a problem with it is reported under. */
type Named = readonly [file: string | undefined, id: string, entry: Scoped];

function namedEntries(files: WorldFiles): Named[] {
  const { setup, pictures, endings, dialogueBank, questionBank } = files;
  const paths = setup.files;
  const of = (file: string | undefined, list: readonly (Scoped & { readonly id: string })[]) =>
    list.map((e): Named => [file, e.id, e]);
  return [
    ...of(paths.dialogueBank, dialogueBank.linePools),
    ...of(paths.questionBank, [...questionBank.reputation, ...questionBank.social]),
    ...of(paths.pictures, pictures?.pictures ?? []),
    ...of(paths.endings, [...(endings?.headlines ?? []), ...(endings?.lines ?? [])]),
    ...setup.npcPlacements.flatMap((c) => c.days.map((d): Named => [paths.setup, c.id, d])),
    ...(setup.objectTasks ?? []).flatMap((t) =>
      t.days.map((d): Named => [paths.setup, t.placementId, d]),
    ),
    ...(setup.minigameText ?? []).map((t): Named => [paths.setup, t.gameType, t]),
    ...of(paths.setup, setup.keptItems ?? []),
    ...ownParts(paths.access, files.access),
    ...ownParts(paths.playerSchedule, files.playerSchedule),
  ];
}

/** The scenario ids an element holds parts for. */
const ownParts = (file: string | undefined, doc: object | undefined): Named[] =>
  Object.keys((doc as { scenarios?: object } | undefined)?.scenarios ?? {}).map((name): Named => [
    file,
    name,
    { scenarios: [name] },
  ]);

/** Entries that name a scenario the world does not have. */
export function checkScenarioNames(
  files: WorldFiles,
  scenarios: readonly { readonly id: string }[],
): WorldProblem[] {
  const known = new Set(scenarios.map((s) => s.id));
  return namedEntries(files).flatMap(([file, id, entry]) =>
    (entry.scenarios ?? [])
      .filter((name) => !known.has(name))
      .map((name) => ({ file: file ?? "", id, message: `Unknown scenario "${name}".` })),
  );
}
