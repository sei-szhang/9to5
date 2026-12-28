/** The parts of a reputation question's answers. */
import type { JSX } from "preact";
import type { DialoguePrompt } from "../workweek";
import { SlideMarker } from "./SocialStrip";
import { signed } from "./words";

/** What a work talk shows before it is answered: its stakes, or where none its EP, if it pays. */
export function talkStakes(prompt: DialoguePrompt, ep: number | undefined): string {
  const risky = prompt.choices.some((c) => c.reward.reputation !== 0 || c.penalty.reputation !== 0);
  if (risky) return "Your reputation is on the line!";
  return ep === undefined ? "" : `${String(ep)} EP`;
}

/** Marks an answer the player found out by looking around (SCR-1063). */
export function NoticedNote(props: {
  readonly choice: DialoguePrompt["choices"][number];
}): JSX.Element | null {
  if (props.choice.pictureId === undefined) return null;
  return (
    <span class="ww-noticed" data-testid="noticed">
      👁 You noticed this
    </span>
  );
}

/** Says that looking around would give another answer, until it has (SCR-1063). */
export function InsightHint({ prompt }: { readonly prompt: DialoguePrompt }): JSX.Element | null {
  const { insight, choices } = prompt;
  if (!insight || choices.some((c) => c.id === insight.id)) return null;
  return (
    <p class="ww-gatehint" data-testid="insight-hint">
      👁 A look around the building could give you a better answer.
    </p>
  );
}

/** One answer's stakes at a glance: what it can gain and lose, the chance of each as its width. */
export function OddsBar(props: {
  readonly gain: number;
  readonly loss: number;
  readonly win: number;
  /** Where the slider stops; only the picked answer has one. */
  readonly stop?: number | undefined;
  readonly onStop?: (() => void) | undefined;
}): JSX.Element {
  const { gain, loss, win } = props;
  const lose = 100 - win;
  return (
    <span class="ww-odds">
      <span class="visually-hidden">
        Reputation {signed(gain)} ({win}% chance) or {signed(loss)} ({lose}% chance)
      </span>
      <b class="ww-stake ww-stake--gain" aria-hidden="true">
        {signed(gain)}
      </b>
      <span class="ww-odds__track" aria-hidden="true">
        <span class="ww-strip__bar">
          <span class="ww-strip__part ww-odds__chance--win" style={{ width: `${String(win)}%` }} />
          <span
            class="ww-strip__part ww-odds__chance--lose"
            style={{ width: `${String(lose)}%` }}
          />
        </span>
        <SlideMarker stop={props.stop} onStop={props.onStop} testId="reputation-slider" />
      </span>
      <b class="ww-stake ww-stake--loss" aria-hidden="true">
        {signed(loss)}
      </b>
    </span>
  );
}
