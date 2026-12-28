/**
 * How well a measured player plays. Auto play picks every step; these say how often that step
 * goes wrong. The numbers are assumptions, not measured from people (docs/engineering/simulated-playtesting.md).
 */
import { Rng, seedFromString } from "../../src/core";
import type { WorkWeekRun } from "../../src/workweek";

/** One assumed skill level. */
export interface Player {
  readonly id: "perfect" | "average" | "careless";
  /** Chance that a quiz question or a Sudoku is answered wrong. */
  readonly wrong: number;
  /** Chance that a minigame is lost outright. */
  readonly lost: number;
  /** Share of a minigame's time limit used; up to half costs no PP. */
  readonly slow: readonly [number, number];
  /** Chance that a work talk or social answer is picked at random. */
  readonly guess: number;
  /** Walks are this many times as long as the direct way. */
  readonly detour: number;
  /** Never takes a work talk or a social question, so only sure sources are left (SCR-2270). */
  readonly silent?: boolean;
}

/** The three measured players. */
export const PLAYERS: readonly Player[] = [
  { id: "perfect", wrong: 0, lost: 0, slow: [0, 0], guess: 0, detour: 1 },
  { id: "average", wrong: 0.2, lost: 0.1, slow: [0.4, 0.8], guess: 0.5, detour: 1.5 },
  { id: "careless", wrong: 0.4, lost: 0.25, slow: [0.6, 1], guess: 1, detour: 2 },
];

/** Makes `run` answer as `player` does, whatever auto play hands it. */
export function handicap(run: WorkWeekRun, player: Player, seed: number): void {
  if (player.silent) {
    run.socialQuestion = () => undefined;
    const view = run.view.bind(run);
    run.view = (npcId) => {
      const seen = view(npcId);
      return seen && { ...seen, prompt: undefined };
    };
  }
  if (player.id === "perfect") return;
  const rng = new Rng(seedFromString(`player/${player.id}/${String(seed)}`));
  const chance = (p: number): boolean => rng.next() < p;
  const used = (): number => player.slow[0] + rng.next() * (player.slow[1] - player.slow[0]);
  const pick = <T>(list: readonly T[]): T | undefined =>
    list[Math.min(list.length - 1, Math.floor(rng.next() * list.length))];

  // Mastermind: a hint solves the game perfectly, so a player about to do worse spends one.
  const solves = (): boolean => run.hasPerk("better-hints") && run.useHint();

  const answer = run.answer.bind(run);
  run.answer = (attemptId, questionId, choiceId) => {
    const q = run.attempts.get(attemptId)?.trivia?.questions.find((x) => x.id === questionId);
    const wrong = q?.choices.filter((c) => c.id !== q.correctChoiceId) ?? [];
    // Process of Elimination grays some wrong answers, so fewer guesses go astray.
    const out = run.attempts.get(attemptId)?.trivia?.eliminated[questionId] ?? [];
    const bad = wrong.filter((c) => !out.includes(c.id));
    const risk = wrong.length > 0 ? (player.wrong * bad.length) / wrong.length : 0;
    return answer(attemptId, questionId, (chance(risk) ? pick(bad)?.id : undefined) ?? choiceId);
  };

  const submitGame = run.submitGame.bind(run);
  run.submitGame = (attemptId, solution) => {
    const game = run.attempts.get(attemptId)?.game;
    const nothing = game?.gameType === "meeting-memory" ? 0 : [];
    const lost = chance(player.lost);
    let share = used();
    if ((lost || share > 0.5) && solves()) return submitGame(attemptId, solution, 0);
    // Extra Seconds: the same time taken is a smaller share of the limit.
    if (run.hasPerk("extra-seconds")) {
      const limit = (game?.level as { seconds?: number } | undefined)?.seconds ?? 30;
      share *= limit / (limit + 5);
    }
    return submitGame(attemptId, lost ? nothing : solution, share);
  };

  const setBoard = run.setBoard.bind(run);
  run.setBoard = (attemptId, board) => {
    const a = run.attempts.get(attemptId);
    const bad = chance(player.wrong);
    const share = used();
    if ((bad || share > 0.5) && solves()) {
      setBoard(attemptId, board);
      return;
    }
    if (a?.sudoku?.seconds) run.setSudokuElapsed(attemptId, share * a.sudoku.seconds);
    setBoard(attemptId, bad ? board.map((r, i) => (i === 0 ? [...r].reverse() : r)) : board);
  };

  const answerPrompt = run.answerPrompt.bind(run);
  run.answerPrompt = (npcId, choiceId) => {
    const choices = run.view(npcId)?.prompt?.choices ?? [];
    const other = chance(player.guess) ? pick(choices)?.id : undefined;
    return answerPrompt(npcId, other ?? choiceId);
  };

  const meetingAnswer = run.answerMeetingPrompt.bind(run);
  run.answerMeetingPrompt = (meetingId, choiceId) => {
    const view = run.meetingView(meetingId);
    const choices = view?.step.kind === "prompt" ? view.step.prompt.choices : [];
    return meetingAnswer(
      meetingId,
      (chance(player.guess) ? pick(choices)?.id : undefined) ?? choiceId,
    );
  };

  const testSocial = run.testSocial.bind(run);
  run.testSocial = (npcId, index) => {
    const n = run.socialQuestion(npcId)?.question.answers.length ?? 0;
    const other = chance(player.guess) ? Math.floor(rng.next() * n) : index;
    return testSocial(npcId, other);
  };
}
