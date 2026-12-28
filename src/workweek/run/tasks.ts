import { lowAxes } from "../objectives";
import { type Unlocked } from "../access";
import { type EpicDefinition, type SudokuPuzzle, type TaskDefinition } from "../types";
import { deadlineMinute } from "../time";
import { zeroScores } from "../social";
import type { Rng } from "../../core";
import { puzzlePool, triviaPool } from "../check/dialogue";
import { pickEliminations } from "../help";
import {
  GAME_SECONDS,
  capSeconds,
  extremeSeconds,
  findLevel,
  gameScore,
  isMinigameType,
  type Levels,
  type MinigameType,
} from "../minigames";
import { isSolved, startBoard, type Board } from "../sudoku";
import { RunObjects } from "./objects";
import { type GameState, type SudokuState, type TaskAttempt, type TriviaState } from "./types";
import { DAY_END, sample } from "./shared";

/**
 * Base PP of a submitted result (docs/spec/05-gameplay.md, "Rewards"): PP min plus quality
 * times the range, to the nearest integer with exact halves rounded up. May be negative.
 */
export function basePp(
  reward: { readonly ppMin: number; readonly ppMax: number },
  quality: number,
): number {
  return Math.floor(reward.ppMin + quality * (reward.ppMax - reward.ppMin) + 0.5);
}

/** Accepting, answering and finishing tasks. */
export abstract class RunTasks extends RunObjects {
  /** Implemented in the epics layer. */
  protected abstract announce(u: Unlocked | undefined): boolean;
  /** Implemented in the epics layer. */
  protected abstract completeEpic(
    a: TaskAttempt,
  ): { epic: EpicDefinition; unlocked?: Unlocked } | undefined;

  /** True when the offer can be accepted now: open, before 17:00 and before its deadline. */
  canAccept(offerId: string): boolean {
    const o = this.offers.get(offerId);
    const { minute } = this.today();
    return (
      o?.status === "open" &&
      minute < DAY_END &&
      deadlineMinute(o.deadline) > this.now &&
      this.missingRequirements(o.task).length === 0
    );
  }

  /** Accepts an offer: starts an attempt and resolves its questions or puzzle once. */
  accept(offerId: string): TaskAttempt | undefined {
    const offer = this.offers.get(offerId);
    if (!offer || !this.canAccept(offerId)) return undefined;
    offer.status = "accepted";
    const a = offer.task.activity;
    // A task taken back after Abandon draws a new puzzle.
    const seed = offer.abandoned ? `${offerId}:again-${String(offer.abandoned)}` : offerId;
    const rng = this.rng(`select:${seed}`);
    const puzzle = a.type === "minigame" ? this.pickPuzzle(offer.task, seed, rng) : {};
    const attempt: TaskAttempt = {
      id: offerId,
      offer,
      status: "active",
      acceptedAt: this.now,
      ...(a.type === "trivia" ? { trivia: this.pickTrivia(offer.task, rng) } : {}),
      ...puzzle,
    };
    this.attempts.set(offerId, attempt);
    this.announce(this.access.accepted(offer.task.id));
    this.changed();
    return attempt;
  }

  /**
   * Whether a finished minigame can be played again: its task says `repeatable`, and it is still
   * before 17:00 and its deadline (SCR-650).
   */
  canReplay(attemptId: string): boolean {
    const a = this.attempts.get(attemptId);
    const act = a?.offer.task.activity;
    return (
      !!a &&
      a.status === "completed" &&
      !a.closed &&
      act?.type === "minigame" &&
      act.repeatable === true &&
      this.today().minute < DAY_END &&
      deadlineMinute(a.offer.deadline) > this.now
    );
  }

  /** Starts a finished repeatable minigame over, with a newly picked puzzle and shuffle. */
  replay(attemptId: string): TaskAttempt | undefined {
    const last = this.attempts.get(attemptId);
    if (!last || !this.canReplay(attemptId)) return undefined;
    const plays = (last.plays ?? 0) + 1;
    // One play back is enough to return to.
    const previous = { ...last };
    delete previous.previous;
    delete previous.gaveUp;
    const seedId = `${attemptId}:${String(plays)}`;
    const attempt: TaskAttempt = {
      id: attemptId,
      offer: last.offer,
      status: "active",
      acceptedAt: this.now,
      plays,
      previous,
      ...this.pickPuzzle(last.offer.task, seedId, this.rng(`select:${seedId}`)),
    };
    this.attempts.set(attemptId, attempt);
    this.changed();
    return attempt;
  }

  /** A Challenge's pool: without the questions this run has asked, while enough are left. */
  private freshPool(pool: readonly string[], count: number): readonly string[] {
    const asked = new Set(
      [...this.attempts.values()].flatMap((x) => x.trivia?.questions.map((q) => q.id) ?? []),
    );
    const fresh = pool.filter((id) => !asked.has(id));
    return fresh.length >= count ? fresh : pool;
  }

  /** A Challenge's levels: without those this run has played, while any are left. */
  private freshLevels(pool: readonly string[]): readonly string[] {
    const played = new Set(
      [...this.attempts.values()].map((x) => x.game?.level.id ?? x.sudoku?.puzzleId),
    );
    const fresh = pool.filter((id) => !played.has(id));
    return fresh.length > 0 ? fresh : pool;
  }

  protected pickTrivia(task: TaskDefinition, taskRng: Rng): TriviaState {
    const a = task.activity;
    let rng = taskRng;
    let pool = triviaPool(this.files, task);
    if (this.challenge) {
      // New draws every time the run is tried again.
      rng = this.rng(`challenge:${task.id}:${String(this.round)}`);
      pool = this.freshPool(
        pool,
        a.type === "trivia" && a.selection.mode === "draw" ? a.selection.count : 0,
      );
    }
    const ids =
      a.type === "trivia" && a.selection.mode === "draw"
        ? sample(pool, a.selection.count, rng)
        : pool;
    const byId = new Map(this.files.triviaBank.questions.map((q) => [q.id, q]));
    const drawn = ids.flatMap((id) => byId.get(id) ?? []);
    // A Challenge also mixes the answers, so that their place tells nothing.
    const questions = this.challenge
      ? drawn.map((q) => ({ ...q, choices: sample(q.choices, q.choices.length, rng) }))
      : drawn;
    const eliminated: Record<string, string[]> = {};
    if (this.hasPerk("process-of-elimination")) {
      for (const q of questions) {
        const wrong = q.choices.filter((c) => c.id !== q.correctChoiceId).map((c) => c.id);
        eliminated[q.id] = pickEliminations(wrong, this.rng(`perk:${task.id}:${q.id}`), 2);
      }
    }
    return { questions, answers: {}, eliminated };
  }

  protected pickPuzzle(
    task: TaskDefinition,
    attemptId: string,
    rng: Rng,
  ): { sudoku?: SudokuState; game?: GameState } {
    const a = task.activity;
    if (a.type !== "minigame") return {};
    let pool = puzzlePool(this.files, task);
    let draw = rng;
    if (this.challenge) {
      // Like the quiz: a new level every time the run is tried again, none twice while there are more.
      draw = this.rng(`challenge:${task.id}:${String(this.round)}`);
      pool = this.freshLevels(pool);
    }
    const id = a.selection.mode === "draw" ? sample(pool, 1, draw)[0] : pool[0];
    const found = id === undefined ? undefined : findLevel(this.files, a.gameType, id);
    if (!found) return {};
    const asked =
      a.selection.mode === "draw" && a.selection.difficulty === "extreme"
        ? a.selection.difficulty
        : task.difficulty;
    const cap = extremeSeconds(a.gameType, found, asked, a.seconds);
    const level = capSeconds(a.gameType, found, cap);
    if (isMinigameType(a.gameType)) {
      const seed = this.rng(`game:${attemptId}`).int(0, 1_000_000);
      return {
        game: {
          gameType: a.gameType,
          level: level as Levels[MinigameType],
          seed,
          helped: false,
        },
      };
    }
    const { givens, seconds } = level as SudokuPuzzle;
    const sudoku = { gameType: a.gameType, puzzleId: level.id, givens, board: startBoard(givens) };
    // No game waits forever: a level without a limit of its own gets one (SCR-810).
    return { sudoku: { ...sudoku, seconds: seconds ?? GAME_SECONDS, elapsed: 0 } };
  }

  /** Active attempts, oldest first. */
  activeAttempts(): TaskAttempt[] {
    return [...this.attempts.values()].filter((a) => a.status === "active");
  }

  protected canProgress(a: TaskAttempt | undefined): a is TaskAttempt {
    return a?.status === "active" && deadlineMinute(a.offer.deadline) > this.now;
  }

  protected finish(
    a: TaskAttempt,
    quality: number,
    outcome: TaskAttempt["outcome"],
    score?: number,
  ): void {
    a.status = "completed";
    a.quality = quality;
    if (score !== undefined) a.score = score;
    a.completedAt = this.now;
    if (outcome) a.outcome = outcome;
    if (a.offer.source === "object") {
      this.finishObjectGame(a);
      return;
    }
    // Every submitted result earns the full EP; PP scales with quality (gameplay-design "Rewards").
    const reward = a.offer.task.reward;
    this.earn({
      day: this.today().day,
      ep: reward.ep,
      pp: this.challenge ? this.rightPp(a) : basePp(reward, score ?? quality),
      source: a.id,
    });
    // Doors and floors only open for a fully right result (SCR-330).
    const unlocked = quality === 1 ? this.access.unlock(reward.unlock ?? []) : undefined;
    const epic = this.completeEpic(a);
    if (quality === 1) this.payStanding(a);
    this.changed();
    for (const fn of this.completedListeners) fn(a);
    this.announce(unlocked);
    this.announceOpened(a.offer.task);
    if (!epic) return;
    for (const fn of this.epicListeners) fn(epic.epic);
    this.announce(epic.unlocked);
  }

  /** The Reputation and social capital a fully right result adds (SCR-2250). */
  private payStanding(a: TaskAttempt): void {
    const { reputation, capital } = a.offer.task.reward;
    if (reputation) this.changeReputation(reputation);
    const npcId = a.offer.npcId;
    const colors = capital && npcId !== undefined ? this.socialColors(npcId) : [];
    if (!capital || npcId === undefined || colors.length === 0) return;
    // Each color moves the way the scenario asks for it (SCR-2340).
    const down = lowAxes(this.scenarioRules);
    const scores = zeroScores();
    for (const axis of colors) scores[axis] = down.has(axis) ? -capital : capital;
    const { day } = this.today();
    this.recordSocial({ npcId, day, minute: this.now, source: "task", scores });
  }

  /** What the latest finish of an attempt paid, if it paid anything. */
  paidFor(attemptId: string): { readonly ep: number; readonly pp: number } | undefined {
    return this.earnings.findLast((e) => e.source === attemptId);
  }

  /** The most PP a try can pay, which its result screen shows beside what it paid (SCR-1963). */
  maxPpFor(a: TaskAttempt): number {
    if (a.offer.source === "object") return 0;
    if (!this.challenge) return a.offer.task.reward.ppMax;
    return this.challenge.ppPerRight * (a.trivia?.questions.length ?? 1);
  }

  /** A Challenge pays for each right answer, or a solved game by how quick it was. */
  private rightPp(a: TaskAttempt): number {
    const each = this.challenge?.ppPerRight ?? 0;
    if (!a.trivia) return a.quality === 1 ? Math.round(each * (a.score ?? 1)) : 0;
    const { questions, answers } = a.trivia;
    return each * questions.filter((q) => answers[q.id] === q.correctChoiceId).length;
  }

  /** Answers one trivia question; completes the task after the last answer. */
  answer(attemptId: string, questionId: string, choiceId: string): boolean | undefined {
    const a = this.attempts.get(attemptId);
    if (!this.canProgress(a) || !a.trivia || a.trivia.answers[questionId] !== undefined)
      return undefined;
    const q = a.trivia.questions.find((x) => x.id === questionId);
    if (!q) return undefined;
    a.trivia.answers[questionId] = choiceId;
    if (q.correctChoiceId !== choiceId) this.miss();
    const qs = a.trivia.questions;
    if (qs.every((x) => a.trivia?.answers[x.id] !== undefined)) {
      const right = qs.filter((x) => a.trivia?.answers[x.id] === x.correctChoiceId).length;
      this.finish(a, right / qs.length, "done");
    } else this.changed();
    return q.correctChoiceId === choiceId;
  }

  /** Keeps the current Sudoku entries (restored when the panel reopens). */
  setBoard(attemptId: string, board: Board): void {
    const a = this.attemptOf(attemptId);
    if (a?.status === "active" && a.sudoku) a.sudoku.board = board;
  }

  /** Keeps the seconds used of a timed Sudoku while its window is closed (SCR-760). */
  setSudokuElapsed(attemptId: string, seconds: number): void {
    const a = this.attemptOf(attemptId);
    if (a?.status === "active" && a.sudoku) a.sudoku.elapsed = seconds;
  }

  /** Submits a filled Sudoku: solved or a failed attempt. */
  submitSudoku(attemptId: string): "solved" | "failed" | undefined {
    const a = this.attemptOf(attemptId);
    if (!this.canProgress(a) || !a.sudoku) return undefined;
    const solved = isSolved(a.sudoku.board);
    const { seconds, elapsed = 0 } = a.sudoku;
    const quality = solved ? 1 : 0;
    if (!solved && a.offer.source !== "object") this.miss();
    const used = seconds ? elapsed / seconds : 0;
    this.finish(a, quality, solved ? "solved" : "failed", gameScore(quality, used));
    return solved ? "solved" : "failed";
  }

  /** Only quizzes and minigames can be given up, so no other task can lock a run (SCR-1780). */
  canAbandon(attemptId: string): boolean {
    const a = this.attemptOf(attemptId);
    const type = a?.offer.task.activity.type;
    return a?.status === "active" && (type === "trivia" || type === "minigame");
  }

  /** Explicitly abandons an attempt: no reward. */
  abandon(attemptId: string): void {
    const a = this.attemptOf(attemptId);
    if (!a || !this.canAbandon(attemptId)) return;
    if (this.challenge && a.offer.source !== "object") {
      this.giveUp(a);
      return;
    }
    this.drop(a);
    const act = a.offer.task.activity;
    const retry = act.type === "minigame" && act.retryAfterAbandon === true;
    const offer = this.offers.get(attemptId);
    // A replay given up leaves the task as it was finished before; only a task that may be taken
    // back (SCR-1551) offers another try.
    if (a.previous)
      this.attempts.set(attemptId, {
        ...a.previous,
        gaveUp: true,
        ...(retry ? {} : { closed: true }),
      });
    else if (retry && offer?.status === "accepted") {
      offer.status = "open";
      offer.abandoned = (offer.abandoned ?? 0) + 1;
      this.attempts.delete(attemptId);
    } else a.status = "abandoned";
    this.changed();
  }
}
