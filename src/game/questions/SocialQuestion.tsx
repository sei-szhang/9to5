import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import {
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  SOCIAL_DELTA_MAX,
  questionSeconds,
  type SocialOdds,
  type WorkWeekRun,
} from "../../workweek";
import { HintButton } from "../HintButton";
import { SocialStrip, stopAt } from "../SocialStrip";
import { useRun } from "../ww-hooks";
import { signed } from "../words";
import { useRolled } from "./roll";
import { useAnswerSound } from "./answer-sound";
import { type ViewProps, Frame, WithWho, Continue } from "./Frame";
import { Asked } from "./Asked";

/** Rolls a social answer, and applies it when the slider stops. */
function useSocialRoll(run: WorkWeekRun, id: string) {
  const slide = useRolled();
  const [done, setDone] = useState(false);
  const answerSound = useAnswerSound();
  const roll = (answerId: string, index: number): void => {
    const award = run.rollSocialAnswer(id, index);
    // Where inside the color it stops follows the gain, so no other draw is needed.
    const stop =
      award?.odds && award.landed
        ? stopAt(award.odds, award.landed, spotOf(award.scores[award.landed]))
        : undefined;
    slide.roll(answerId, stop, () => {
      const counted = run.testSocial(id, index);
      // Right for a gain, wrong for a loss.
      if (counted?.landed) answerSound(counted.scores[counted.landed] >= 0);
      setDone(true);
    });
  };
  return { rolled: slide.rolled, done, roll, commit: slide.commit };
}

/** A gain or loss as a spot from 0 to 1 within its color. */
const spotOf = (stake: number): number => (stake + SOCIAL_DELTA_MAX) / (2 * SOCIAL_DELTA_MAX);

/** An answer's gain or loss: green "+n", red "-n". */
function Stake({ value }: { readonly value: number }): JSX.Element {
  const kind = value > 0 ? "gain" : value < 0 ? "loss" : "none";
  return (
    <b class={`ww-stake ww-stake--${kind}`} data-testid="social-stake">
      {signed(value)}
    </b>
  );
}

/** Which color is which capital, as on the map. */
function CapitalLegend(): JSX.Element {
  return (
    <ul class="ww-legend" data-testid="social-legend" aria-label="Social capital colors">
      {SOCIAL_AXES.map((a) => (
        <li key={a}>
          <span
            class="ww-legend__dot"
            style={{ background: SOCIAL_AXIS_INFO[a].color }}
            aria-hidden="true"
          />
          {SOCIAL_AXIS_INFO[a].label}
        </li>
      ))}
    </ul>
  );
}

/** What the roll gave, and what the person says back. */
function SocialResultLines({ run, id }: { readonly run: WorkWeekRun; readonly id: string }) {
  const award = run.socialAwards.findLast((a) => a.npcId === id && a.landed);
  const reply = run.socialReply(id);
  const landed = award?.landed;
  return (
    <>
      {landed === undefined ? null : (
        <p class="ww-line" role="status" data-testid="social-result">
          <Stake value={award?.scores[landed] ?? 0} /> {SOCIAL_AXIS_INFO[landed].label}
        </p>
      )}
      {reply === undefined ? null : (
        <p class="ww-social__reply" data-testid="social-reply">
          “{reply}”
        </p>
      )}
    </>
  );
}

/** Each answer's odds and stake, kept once rolled, when the next question's would replace them. */
function useShownStakes(run: WorkWeekRun, id: string, rolled: boolean) {
  const shown = useRef<{ odds: readonly SocialOdds[]; stakes: readonly number[] }>({
    odds: [],
    stakes: [],
  });
  if (!rolled)
    shown.current = {
      odds: run.socialAnswerOdds(id) ?? [],
      stakes: run.socialAnswerStakes(id) ?? [],
    };
  return shown.current;
}

/** A social question: each answer shows its odds and stake, and the one picked rolls a color. */
export function SocialQuestionView({ run, id, onClose }: ViewProps): JSX.Element | null {
  useRun(run);
  const [start] = useState(() => ({
    name: run.view(id)?.name ?? id,
    asked: run.socialQuestion(id),
    n: run.socialCount(id),
  }));
  const { rolled, done, roll, commit } = useSocialRoll(run, id);
  const shown = useShownStakes(run, id, rolled !== undefined);
  const question = start.asked?.question;
  if (!question) return null;
  const pick = (answerId: string): void => {
    roll(
      answerId,
      question.answers.findIndex((a) => a.id === answerId),
    );
  };
  return (
    <Frame
      title="Social interaction"
      label={`Social interaction: ${start.name}`}
      theme="person"
      onClose={done ? onClose : undefined}
      onAbandon={
        rolled
          ? undefined
          : () => {
              run.abandonSocial(id);
              onClose();
            }
      }
    >
      <WithWho run={run} id={id} />
      <div data-testid="social-question">
        <Asked
          question={question.question}
          seconds={questionSeconds({ ...question, answers: question.answers.map((a) => a.text) })}
          answered={rolled !== undefined}
          onPick={pick}
          onTimeUp={() => {
            const ids = question.answers.map((a) => a.id);
            pick(run.timeoutChoice(`social:${id}:${String(start.n)}`, ids) ?? "");
          }}
          choices={question.answers.map((a, i) => {
            const own = shown.odds[i];
            const chosen = rolled?.answerId === a.id;
            return {
              id: a.id,
              text: a.text,
              testId: `social-answer-${String(i)}`,
              mark: chosen ? "is-chosen" : "",
              extra: own ? (
                <span class="ww-stakes">
                  <SocialStrip odds={own} stop={chosen ? rolled.stop : undefined} onStop={commit} />
                  <Stake value={shown.stakes[i] ?? 0} />
                </span>
              ) : null,
            };
          })}
        >
          <CapitalLegend />
          {done ? <SocialResultLines run={run} id={id} /> : null}
          {done ? <Continue onClick={onClose} /> : null}
          {rolled ? null : (
            <HintButton
              run={run}
              active={run.canHelpSocial(id)}
              effect="Turns the biggest loss into a gain."
              onConfirm={() => run.helpSocial(id)}
            />
          )}
        </Asked>
      </div>
    </Frame>
  );
}
