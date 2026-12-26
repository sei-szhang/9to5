import { boostedProbability, pickEliminations, solveMost } from "../help";
import { findLevel, gameScore, rulesOf, type Answers, type MinigameType } from "../minigames";
import { type SudokuPuzzle } from "../types";
import { type TaskAttempt, type TriviaState } from "./types";
import { RunPeople } from "./people";
import { sample } from "./shared";

/** The place key of a task played at a place (SCR-570). */
/** A practice game at an object: no reward. */
export function isPractice(a: TaskAttempt): boolean {
  return a.offer.source === "object" && a.offer.task.reward.ep === 0;
}

/** The open quiz question, when a hint can still gray a wrong answer of it. */
function helpableQuestion(
  t: TriviaState,
  /** Wrong answers a hint needs: with Process of Elimination it takes even the last one. */
  need: number,
): TriviaState["questions"][number] | undefined {
  const q = t.questions.find((x) => t.answers[x.id] === undefined);
  const wrong = q?.choices.filter(
    (c) => c.id !== q.correctChoiceId && !t.eliminated[q.id]?.includes(c.id),
  );
  return (wrong?.length ?? 0) >= need ? q : undefined;
}

/** Whether help can still raise a chance (in percent) of a reputation question. */
function canBoost(percents: readonly number[]): boolean {
  return percents.some((p) => boostedProbability(p / 100, 0.05) * 100 > p);
}

/** Hints (in data and code still "help"). */
export abstract class RunHelp extends RunPeople {
  /** The wrong answers a quiz question needs for a hint to do something. */
  private get hintNeeds(): number {
    return this.hasPerk("process-of-elimination") ? 1 : 2;
  }

  /** Mastermind: the hint ends the task with a perfect score (SCR-1750). */
  private solve(a: TaskAttempt, outcome: "solved" | "done", score?: number): void {
    a.solvedByHint = true;
    if (!isPractice(a)) this.spendHelp();
    this.finish(a, 1, outcome, score);
  }

  protected spendHelp(): void {
    this.helpFullAt = Math.max(this.helpFullAt, this.now) + this.helpCooldownMinutes;
    this.helpUses += 1;
    const { day } = this.today();
    this.helpByDay.set(day, (this.helpByDay.get(day) ?? 0) + 1);
  }

  /**
   * Quiz hint: hides about half of the wrong choices of the question asked now (the first
   * unanswered one), if two or more are still visible; after Process of Elimination, all that
   * are left. Mastermind answers the whole quiz instead. Starts the cooldown. Returns the ids
   * hidden.
   */
  helpTrivia(attemptId: string): string[] | undefined {
    const a = this.attempts.get(attemptId);
    if (!this.canProgress(a) || !a.trivia || !this.help.ready) return undefined;
    const t = a.trivia;
    if (this.hasPerk("better-hints")) {
      for (const q of t.questions) t.answers[q.id] = q.correctChoiceId;
      this.solve(a, "done");
      return [];
    }
    const q = helpableQuestion(t, this.hintNeeds);
    if (!q) return undefined;
    const wrong = q.choices
      .filter((c) => c.id !== q.correctChoiceId && !t.eliminated[q.id]?.includes(c.id))
      .map((c) => c.id);
    const hide = pickEliminations(
      wrong,
      this.rng(`help:${a.id}:${String(this.helpUses)}`),
      this.hasPerk("process-of-elimination") ? wrong.length : undefined,
    );
    t.eliminated[q.id] = [...(t.eliminated[q.id] ?? []), ...hide];
    this.spendHelp();
    this.changed();
    return hide;
  }

  /** Whether a hint would do anything more for a quiz. */
  canHelpTrivia(attemptId: string): boolean {
    const t = this.attemptOf(attemptId)?.trivia;
    if (t === undefined) return false;
    return this.hasPerk("better-hints") || helpableQuestion(t, this.hintNeeds) !== undefined;
  }

  /** Whether help would fill in any cell: it always leaves one open. */
  canHelpSudoku(attemptId: string): boolean {
    const s = this.attemptOf(attemptId)?.sudoku;
    if (!s) return false;
    const level = findLevel(this.files, s.gameType, s.puzzleId) as SudokuPuzzle | undefined;
    const open = (level?.solution ?? []).flatMap((row, r) =>
      row.filter((v, c) => s.board[r]?.[c] !== v),
    );
    return open.length >= (this.hasPerk("better-hints") ? 1 : 2);
  }

  /** Whether help would raise any answer's chance on today's work talk. */
  canHelpPrompt(npcId: string): boolean {
    const view = this.view(npcId);
    if (!view?.prompt || view.promptHelped) return false;
    return canBoost(Object.values(view.promptOdds));
  }

  /** As {@link canHelpPrompt}, for a meeting's question. */
  canHelpMeeting(id: string): boolean {
    const v = this.meetingView(id);
    if (v?.step.kind !== "prompt" || v.stepDone || v.step.helped) return false;
    return canBoost(Object.values(v.step.odds));
  }

  /**
   * The answer picked when a question's time runs out: any of those still open, by chance. A
   * Challenge picks none, so that running out of time is a miss (SCR-1630).
   */
  timeoutChoice(event: string, choiceIds: readonly string[]): string | undefined {
    if (this.challenge) return undefined;
    return sample(choiceIds, 1, this.rng(`timeout:${event}`))[0];
  }

  /** Gives up today's work talk with an NPC: nothing earned or lost, and it is over. */
  abandonPrompt(npcId: string): void {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const conv = c && this.conversation(c);
    if (!c || !conv) return;
    this.talked.add(this.slot(c).key);
    this.retired.add(conv.prompt.id);
    this.changed();
  }

  /** Whether a hint would move any answer's odds on the NPC's question. */
  canHelpSocial(npcId: string): boolean {
    const n = this.socialColors(npcId).length;
    return n > 0 && n < 4 && !this.socialHinted(npcId) && this.socialQuestion(npcId) !== undefined;
  }

  /** Social hint: every answer leans further to the NPC's color (SCR-1830). Starts the cooldown. */
  helpSocial(npcId: string): boolean {
    if (!this.canHelpSocial(npcId) || !this.help.ready) return false;
    this.socialHints.add(this.socialKey(npcId));
    this.spendHelp();
    this.changed();
    return true;
  }

  /** Gives up the social question an NPC asked: it counts as asked and scores nothing. */
  abandonSocial(npcId: string): void {
    if (!this.socialQuestion(npcId)) return;
    this.socialSkips.set(npcId, (this.socialSkips.get(npcId) ?? 0) + 1);
    this.changed();
  }

  /** Gives up the meeting's current question: the meeting goes on. */
  abandonMeetingPrompt(id: string): void {
    const v = this.meetingView(id);
    const flow = this.meetingStates.get(id)?.flow;
    if (v?.step.kind !== "prompt" || v.stepDone || !flow) return;
    flow.skipped = v.step.prompt.id;
    this.changed();
  }

  /** Sudoku help: fills most of the board with the solution's values. Starts the cooldown. */
  helpSudoku(attemptId: string): boolean {
    const a = this.attemptOf(attemptId);
    if (!this.canProgress(a) || !a.sudoku || !this.helpAllowed(a)) return false;
    const { gameType, puzzleId } = a.sudoku;
    const level = findLevel(this.files, gameType, puzzleId) as SudokuPuzzle | undefined;
    const solution = level?.solution;
    if (!solution) return false;
    if (this.hasPerk("better-hints")) {
      a.sudoku.board = solution.map((row) => [...row]);
      this.solve(a, "solved", gameScore(1, 0));
      return true;
    }
    a.sudoku.board = solveMost(
      a.sudoku.board,
      solution,
      this.rng(`help:${a.id}:${String(this.helpUses)}`),
    );
    if (!isPractice(a)) this.spendHelp();
    this.changed();
    return true;
  }

  /** Practice takes help any time and spends nothing (SCR-1050). */
  private helpAllowed(a: TaskAttempt): boolean {
    return isPractice(a) || this.help.ready;
  }

  /** Minigame help (SCR-500): the game applies its effect. Starts the cooldown. */
  helpGame(attemptId: string): boolean {
    const a = this.attemptOf(attemptId);
    if (!this.canProgress(a) || !a.game || a.game.helped || !this.helpAllowed(a)) return false;
    if (this.hasPerk("better-hints")) {
      this.solve(a, "solved", gameScore(1, 0));
      return true;
    }
    a.game.helped = true;
    if (!isPractice(a)) this.spendHelp();
    this.changed();
    return true;
  }

  /** Keeps a minigame's progress while its panel is closed. */
  setGameProgress(attemptId: string, progress: unknown): void {
    const a = this.attemptOf(attemptId);
    if (a?.status === "active" && a.game) a.game.progress = progress;
  }

  /** Ends a minigame with what the player did: solved, partly done or failed. */
  submitGame(
    attemptId: string,
    answer: unknown,
    /** Share of the time limit used; 0 for the games whose pace is fixed. */
    used = 0,
  ): "solved" | "failed" | "done" | undefined {
    const a = this.attemptOf(attemptId);
    if (!this.canProgress(a) || !a.game) return undefined;
    const g = a.game;
    const rules = rulesOf(g.gameType);
    const typed = answer as Answers[MinigameType];
    const quality = rules.score(g.level, typed, g.helped);
    if (quality < 1 && a.offer.source !== "object") this.miss();
    const outcome = quality === 1 ? "solved" : quality === 0 ? "failed" : "done";
    const care = rules.care?.(g.level, typed, g.helped) ?? 1;
    this.finish(a, quality, outcome, gameScore(quality * care, used));
    return outcome;
  }

  /** Counts one AI message (a reply from the LLM). */
  countAiMessage(): void {
    this.aiMessages += 1;
  }

  protected changed(): void {
    for (const fn of this.listeners) fn();
  }

  /** Total EP earned. */
  get ep(): number {
    return this.earnings.reduce((s, e) => s + e.ep, 0);
  }

  /** The part of {@link ep} that came from discovering rooms and floors and meeting people. */
  get discoveryEp(): number {
    return this.earnings
      .filter((e) => /^(room|floor|all|met):/.test(e.source))
      .reduce((s, e) => s + e.ep, 0);
  }

  /** Total PP earned. */
  get pp(): number {
    return this.earnings.reduce((s, e) => s + e.pp, 0);
  }
}
