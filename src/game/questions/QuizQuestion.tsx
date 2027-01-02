import type { JSX } from "preact";
import { useState } from "preact/hooks";
import {
  questionSeconds,
  type TaskAttempt,
  type TriviaQuestion,
  type WorkWeekRun,
} from "../../workweek";
import { BelowMinimumLine } from "../BelowMinimumLine";
import { HintButton } from "../HintButton";
import { runPay } from "../minigames/Minigame";
import { GameResult } from "../minigames/Result";
import { useRun } from "../ww-hooks";
import { type Choice, Asked } from "./Asked";
import { useAnswerSound } from "./answer-sound";
import { Frame, Continue, type ViewProps } from "./Frame";

/** A quiz question's answers; once one is picked, the right one and a wrong pick are marked. */
function quizChoices(
  q: TriviaQuestion,
  given: string | undefined,
  out: readonly string[],
): Choice[] {
  const mark = (id: string): string => {
    if (given === undefined) return "";
    if (id === q.correctChoiceId) return "is-right";
    return id === given ? "is-wrong" : "";
  };
  // Help leaves a wrong answer in place, grayed out (SCR-1003).
  return q.choices.map((c) => ({
    id: c.id,
    text: c.text,
    out: out.includes(c.id),
    mark: mark(c.id),
  }));
}

/** A Challenge gives every question the same time; elsewhere the words decide. */
const quizSeconds = (run: WorkWeekRun, q: TriviaQuestion): number =>
  run.challenge?.seconds ?? questionSeconds({ ...q, answers: q.choices.map((c) => c.text) });

/** Records a quiz answer, with the sound of right or wrong; a refused one closes the window. */
function useQuizAnswer(run: WorkWeekRun, id: string, onClose: () => void) {
  const answerSound = useAnswerSound();
  return (questionId: string, choiceId: string): void => {
    const right = run.answer(id, questionId, choiceId);
    if (right === undefined) onClose();
    else answerSound(right);
  };
}

const QUIZ_HEADINGS = { win: "All correct!", lose: "Not correct.", part: "Partly correct." };

/** A finished quiz's result screen, the same as a minigame's (SCR-1963). */
function QuizSummary(props: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
  readonly onClose: () => void;
}): JSX.Element {
  const { run, attempt } = props;
  return (
    <Frame title={attempt.offer.task.title} theme="task" onClose={props.onClose}>
      <GameResult
        quality={attempt.quality ?? 0}
        pay={runPay(run, attempt)}
        headings={QUIZ_HEADINGS}
      />
      <BelowMinimumLine run={run} action="Close this to see the day results." />
      <p class="mg__done ww-bottom">
        <button
          type="button"
          class="computer__button ww-offer__accept"
          data-testid="question-continue"
          onClick={props.onClose}
        >
          Done
        </button>
      </p>
    </Frame>
  );
}

/** Under the answers: how it went and the way on; a quiz that ran out first can only be left. */
function Answered(props: {
  readonly question: TriviaQuestion;
  readonly given: string | undefined;
  readonly active: boolean;
  readonly onNext: () => void;
  readonly onClose: () => void;
}): JSX.Element | null {
  const { question: q, given, active } = props;
  if (given === undefined) return active ? null : <Continue label="Done" onClick={props.onClose} />;
  return (
    <>
      <p class="ww-line">
        {given === q.correctChoiceId ? "Correct. " : "Not quite. "}
        {q.explanation}
      </p>
      <Continue label={active ? "Next question" : "Continue"} onClick={props.onNext} />
    </>
  );
}

/** A quiz task, one question at a time, each against its own clock. */
export function TriviaQuestionView({ run, id, onClose }: ViewProps): JSX.Element | null {
  useRun(run);
  const [summary, setSummary] = useState(false);
  const a = run.attempts.get(id);
  const open = (): string | undefined =>
    a?.trivia?.questions.find((q) => a.trivia?.answers[q.id] === undefined)?.id;
  const [current, setCurrent] = useState(open);
  const answerQuiz = useQuizAnswer(run, id, onClose);
  const trivia = a?.trivia;
  const q = trivia?.questions.find((x) => x.id === current);
  if (!a || !trivia || !q) return null;
  const given = trivia.answers[q.id];
  const active = a.status === "active";
  const out = trivia.eliminated[q.id] ?? [];
  if (summary) return <QuizSummary run={run} attempt={a} onClose={onClose} />;
  return (
    <Frame title={a.offer.task.title} theme="task" onClose={active ? undefined : onClose}>
      <div class="ww-quiz">
        {given === undefined ? (
          <HintButton
            solves
            run={run}
            active={run.canHelpTrivia(id)}
            effect="Grays out some of the wrong answers."
            onConfirm={() => {
              run.helpTrivia(id);
            }}
          />
        ) : null}
        <Asked
          key={q.id}
          question={q.question}
          seconds={quizSeconds(run, q)}
          answered={given !== undefined}
          onPick={(choiceId) => {
            answerQuiz(q.id, choiceId);
          }}
          onTimeUp={() => {
            const ids = q.choices.map((c) => c.id).filter((c) => !out.includes(c));
            answerQuiz(q.id, run.timeoutChoice(`trivia:${id}:${q.id}`, ids) ?? "");
          }}
          choices={quizChoices(q, given, out)}
          lateText={run.challenge ? "Time ran out." : undefined}
        >
          <Answered
            question={q}
            given={given}
            active={active}
            onNext={() => {
              if (active) setCurrent(open());
              else setSummary(true);
            }}
            onClose={onClose}
          />
        </Asked>
      </div>
    </Frame>
  );
}
