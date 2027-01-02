/**
 * The dialog of a timed question: a quiz question, a work talk, a social question or a meeting's
 * question. A clock runs while it is unanswered, and an answer is picked by chance when it ends.
 * Until then it cannot be closed, only abandoned.
 */
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";
import { onQuestion, type Question } from "../ask";
import { TalkQuestion } from "./TalkQuestion";
import { SocialQuestionView } from "./SocialQuestion";
import { TriviaQuestionView } from "./QuizQuestion";
import { MeetingQuestion } from "./MeetingQuestion";

/** Shows the question asked last, on top of every window. */
export function QuestionHost({ run }: { readonly run: WorkWeekRun }): JSX.Element | null {
  const [asked, setAsked] = useState<{ readonly q: Question; readonly n: number }>();
  useEffect(
    () =>
      onQuestion((q) => {
        setAsked((last) => ({ q, n: (last?.n ?? 0) + 1 }));
      }),
    [],
  );
  if (!asked) return null;
  const close = (): void => {
    setAsked(undefined);
  };
  const { q, n } = asked;
  if (q.kind === "talk") return <TalkQuestion key={n} run={run} id={q.npcId} onClose={close} />;
  if (q.kind === "social")
    return <SocialQuestionView key={n} run={run} id={q.npcId} onClose={close} />;
  if (q.kind === "trivia")
    return <TriviaQuestionView key={n} run={run} id={q.attemptId} onClose={close} />;
  return <MeetingQuestion key={n} run={run} id={q.meetingId} onClose={close} />;
}
