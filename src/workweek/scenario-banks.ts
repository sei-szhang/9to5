import type { WorldFiles, WorldProblem } from "./types";

/** An entry of a bank that may be kept to some of a world's scenarios (SCR-1520). */
interface Scoped {
  readonly id: string;
  readonly scenarios?: readonly string[];
}

const usedBy =
  (scenarioId: string) =>
  (entry: Scoped): boolean =>
    entry.scenarios?.includes(scenarioId) ?? true;

/**
 * The files as one scenario plays them: without the lines and questions of the other scenarios.
 * With no scenario to play, as they are.
 */
export function forScenario(
  files: WorldFiles,
  scenario: { readonly id: string } | undefined,
): WorldFiles {
  if (!scenario) return files;
  const keep = usedBy(scenario.id);
  const { dialogueBank, socialQuestionBank } = files;
  return {
    ...files,
    dialogueBank: {
      ...dialogueBank,
      linePools: dialogueBank.linePools.filter(keep),
      prompts: dialogueBank.prompts.filter(keep),
    },
    socialQuestionBank: socialQuestionBank && {
      ...socialQuestionBank,
      questions: socialQuestionBank.questions.filter(keep),
    },
  };
}

/** Lines and questions that name a scenario the world does not have. */
export function checkScenarioNames(
  files: WorldFiles,
  scenarios: readonly { readonly id: string }[],
): WorldProblem[] {
  const known = new Set(scenarios.map((s) => s.id));
  const banks: readonly (readonly [string | undefined, readonly Scoped[]])[] = [
    [
      files.setup.files.dialogueBank,
      [...files.dialogueBank.linePools, ...files.dialogueBank.prompts],
    ],
    [files.setup.files.socialQuestionBank, files.socialQuestionBank?.questions ?? []],
  ];
  return banks.flatMap(([file, entries]) =>
    entries.flatMap((e) =>
      (e.scenarios ?? [])
        .filter((id) => !known.has(id))
        .map((id) => ({ file: file ?? "", id: e.id, message: `Unknown scenario "${id}".` })),
    ),
  );
}
