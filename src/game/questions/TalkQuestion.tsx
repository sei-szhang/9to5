import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";
import { BelowMinimumLine } from "../BelowMinimumLine";
import { HintButton } from "../HintButton";
import { InsightHint, talkStakes } from "../prompt-parts";
import { useRun } from "../ww-hooks";
import { signed } from "../words";
import { Continue, type ViewProps, Frame, WithWho } from "./Frame";
import { useRolled, reputationStop, promptSeconds, reputationChoices } from "./roll";
import { Asked } from "./Asked";

type TalkReplyShown = NonNullable<ReturnType<WorkWeekRun["answerPrompt"]>>;

/** How a work talk went: the NPC's line, Reputation, EP and what it unlocked. */
function TalkResult(props: {
  readonly run: WorkWeekRun;
  readonly reply: TalkReplyShown;
  readonly ep: number;
  readonly onClose: () => void;
}): JSX.Element {
  const { reply: r } = props;
  return (
    <>
      <p class="ww-line">
        “{r.line?.text ?? "Thanks."}”{" "}
        <span class="ww-delta" data-testid="prompt-result">
          {r.won ? "Paid off" : "Backfired"}: Reputation {signed(r.delta)}
          {props.run.earnsEp ? "," : ""}
        </span>
        {props.run.earnsEp ? (
          <>
            {" "}
            <span class="ww-delta" data-testid="talk-ep">
              +{props.ep} EP
            </span>
          </>
        ) : null}
      </p>
      {r.access === undefined ? null : (
        <p class="ww-unlock" data-testid="unlock-result">
          {r.access}
        </p>
      )}
      <BelowMinimumLine run={props.run} action="Close this to see the day results." />
      <Continue onClick={props.onClose} />
    </>
  );
}

/** A work talk: each answer with both outcomes, and a hint. */
export function TalkQuestion({ run, id, onClose }: ViewProps): JSX.Element | null {
  useRun(run);
  const [start] = useState(() => run.view(id));
  const [reply, setReply] = useState<TalkReplyShown>();
  const slide = useRolled();
  const odds = useRef<Readonly<Record<string, number>>>({});
  const live = run.view(id);
  if (live?.prompt && !reply) odds.current = live.promptOdds;
  const prompt = start?.prompt;
  if (!start || !prompt) return null;
  const pick = (choiceId: string): void => {
    const rolled = run.rollPrompt(id, choiceId);
    if (!rolled) {
      onClose();
      return;
    }
    slide.roll(choiceId, reputationStop(rolled), () => {
      const r = run.answerPrompt(id, choiceId);
      if (r) setReply(r);
      else onClose();
    });
  };
  return (
    <Frame
      title="Work talk"
      label={`Work talk: ${start.name}`}
      kind="conversation"
      theme="person"
      onClose={reply ? onClose : undefined}
      onAbandon={
        slide.rolled
          ? undefined
          : () => {
              run.abandonPrompt(id);
              onClose();
            }
      }
    >
      <WithWho run={run} id={id} />
      <p class="ww-tasks__meta" data-testid="talk-reward">
        {talkStakes(prompt, run.earnsEp ? start.conversationEp : undefined)}
      </p>
      <Asked
        question={prompt.question}
        seconds={promptSeconds(prompt)}
        answered={slide.rolled !== undefined}
        onPick={pick}
        onTimeUp={() => {
          const ids = prompt.choices.map((c) => c.id);
          pick(run.timeoutChoice(`talk:${id}:${prompt.id}`, ids) ?? "");
        }}
        choices={reputationChoices(prompt, odds.current, slide, reply?.won)}
      >
        {reply ? (
          <TalkResult run={run} reply={reply} ep={start.conversationEp ?? 0} onClose={onClose} />
        ) : slide.rolled ? null : (
          <>
            <InsightHint prompt={prompt} />
            <HintButton
              run={run}
              active={run.canHelpPrompt(id)}
              effect="Raises every answer's odds."
              onConfirm={() => run.helpPrompt(id)}
            />
          </>
        )}
      </Asked>
    </Frame>
  );
}
