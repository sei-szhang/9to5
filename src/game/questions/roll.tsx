import { useEffect, useRef, useState } from "preact/hooks";
import { questionSeconds, type DialoguePrompt, type PromptRoll } from "../../workweek";
import { stopWithin } from "../SocialStrip";
import { NoticedNote, OddsBar } from "../prompt-parts";
import type { Choice } from "./Asked";

/** The time to answer a work talk or meeting question. */
export const promptSeconds = (p: DialoguePrompt): number =>
  questionSeconds({ ...p, answers: p.choices.map((c) => c.text) });

/** The answer picked and its roll, which counts once the slider has stopped on it. */
interface Rolled {
  readonly answerId: string;
  readonly stop: number | undefined;
}

/**
 * Holds a picked answer back until its slider stops (or the window goes first), so no bar or
 * notice gives the outcome away while it moves. `apply` makes it count.
 */
export function useRolled() {
  const [rolled, setRolled] = useState<Rolled>();
  const owed = useRef<(() => void) | undefined>(undefined);
  const commit = (): void => {
    const apply = owed.current;
    owed.current = undefined;
    apply?.();
  };
  useEffect(() => commit, []);
  /** With no `stop` there is nothing to show, and it counts at once. */
  const roll = (answerId: string, stop: number | undefined, apply: () => void): void => {
    owed.current = apply;
    setRolled({ answerId, stop });
    if (stop === undefined) commit();
  };
  return { rolled, roll, commit };
}

/** Where the slider stops on a reputation bar: in the part rolled, as far in as the roll was. */
export const reputationStop = ({ roll, percent, won }: PromptRoll): number =>
  won
    ? stopWithin(0, percent, roll / percent)
    : stopWithin(percent, 100 - percent, (roll - percent) / (100 - percent));

/** The answers of a reputation question: each with what it can gain and lose. */
export function reputationChoices(
  prompt: DialoguePrompt,
  odds: Readonly<Record<string, number>>,
  { rolled, commit }: Pick<ReturnType<typeof useRolled>, "rolled" | "commit">,
  /** Whether the picked answer paid off, once it counts. */
  won: boolean | undefined,
): Choice[] {
  return prompt.choices.map((c) => {
    const chosen = rolled?.answerId === c.id;
    const landed = won === undefined ? "is-chosen" : won ? "is-right" : "is-wrong";
    return {
      id: c.id,
      text: c.text,
      testId: `prompt-choice-${c.id}`,
      mark: chosen ? landed : "",
      extra: (
        <>
          <NoticedNote choice={c} />
          <OddsBar
            gain={c.reward.reputation}
            loss={c.penalty.reputation}
            win={odds[c.id] ?? c.reward.percent}
            stop={chosen ? rolled.stop : undefined}
            onStop={commit}
          />
        </>
      ),
    };
  });
}
