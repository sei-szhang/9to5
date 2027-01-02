import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { HintButton } from "../HintButton";
import { InsightHint } from "../prompt-parts";
import { useRun } from "../ww-hooks";
import { signed } from "../words";
import { type ViewProps, Frame, Continue } from "./Frame";
import { useRolled, reputationStop, promptSeconds, reputationChoices } from "./roll";
import { Asked } from "./Asked";

/** The question a meeting asks. */
export function MeetingQuestion({ run, id, onClose }: ViewProps): JSX.Element | null {
  useRun(run);
  const [start] = useState(() => run.meetingView(id));
  const live = run.meetingView(id);
  const slide = useRolled();
  if (start?.step.kind !== "prompt" || live?.step.kind !== "prompt") return null;
  const { prompt } = start.step;
  const { odds, result } = live.step;
  const pick = (choiceId: string): void => {
    const rolled = run.rollMeetingPrompt(id, choiceId);
    if (!rolled) {
      onClose();
      return;
    }
    slide.roll(choiceId, reputationStop(rolled), () => {
      if (!run.answerMeetingPrompt(id, choiceId)) onClose();
    });
  };
  return (
    <Frame
      title={start.meeting.title}
      theme="task"
      onClose={result ? onClose : undefined}
      onAbandon={
        slide.rolled
          ? undefined
          : () => {
              run.abandonMeetingPrompt(id);
              onClose();
            }
      }
    >
      <Asked
        question={prompt.question}
        seconds={promptSeconds(prompt)}
        answered={slide.rolled !== undefined}
        onPick={pick}
        onTimeUp={() => {
          const ids = prompt.choices.map((c) => c.id);
          pick(run.timeoutChoice(`meeting:${id}:${prompt.id}`, ids) ?? "");
        }}
        choices={reputationChoices(prompt, odds, slide, result?.won)}
      >
        {result ? (
          <>
            <p class="ww-line" data-testid="prompt-result">
              {result.won ? "Paid off" : "Backfired"}: Reputation {signed(result.delta)}
            </p>
            <Continue onClick={onClose} />
          </>
        ) : slide.rolled ? null : (
          <>
            <InsightHint prompt={prompt} />
            <HintButton
              run={run}
              active={run.canHelpMeeting(id)}
              effect="Raises every answer's odds."
              onConfirm={() => run.helpMeetingPrompt(id)}
            />
          </>
        )}
      </Asked>
    </Frame>
  );
}
