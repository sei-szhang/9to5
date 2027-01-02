/** Doing a step for the player. */
import type { WorkWeekRun } from "../run";
import type { TaskAttempt } from "../run/types";
import { findLevel, rulesOf } from "../minigames";
import type { SudokuPuzzle } from "../types";
import type { Of, PlanStep } from "./types";
import { assertNever } from "../../core";
import { playable } from "./work";
import { bestChoice } from "./worth";

/** Plays an accepted quiz, Sudoku or minigame perfectly. */
function solveAttempt(run: WorkWeekRun, attemptId: string): void {
  const a = run.attempts.get(attemptId);
  if (a) solve(run, a);
}

function solve(run: WorkWeekRun, a: TaskAttempt): void {
  if (a.status !== "active") return;
  const attemptId = a.id;
  if (a.trivia) {
    for (const q of a.trivia.questions) run.answer(attemptId, q.id, q.correctChoiceId);
  } else if (a.sudoku) {
    const level = findLevel(run.files, a.sudoku.gameType, a.sudoku.puzzleId) as
      SudokuPuzzle | undefined;
    if (!level) return;
    run.setBoard(attemptId, level.solution);
    run.submitSudoku(attemptId);
  } else if (a.game) {
    const rules = rulesOf(a.game.gameType);
    run.submitGame(attemptId, rules.solve(a.game.level));
  }
}

function atComputer(run: WorkWeekRun, a: Of<"computer">["action"]): boolean {
  if (a.type === "accept") return run.accept(a.offerId) !== undefined;
  if (a.type === "invite") return run.acceptInvitation(a.meetingId);
  return run.leaveForToday();
}

function withNpc(run: WorkWeekRun, id: string, a: Of<"npc">["action"]): boolean {
  switch (a.type) {
    case "accept":
      return run.accept(a.offerId) !== undefined;
    case "meeting":
      return run.acceptMeetingOffer(id);
    case "talk":
      return run.answerPrompt(id, a.choiceId) !== undefined;
    case "social":
      return run.testSocial(id, a.answerIndex) !== undefined;
    case "confirm":
      return run.confirmTalk(a.attemptId);
    case "turn-in":
      return run.turnIn(id).length > 0;
  }
  return assertNever(a);
}

function atObject(run: WorkWeekRun, step: Of<"object">): boolean {
  if (step.attemptId.startsWith("object:")) {
    const game = run.playObject(step.placementId);
    if (!game || !playable(game)) return false;
    solve(run, game);
    return true;
  }
  const got = run.useObject(step.placementId).got.length > 0;
  const a = run.attempts.get(step.attemptId);
  if (!a || !playable(a)) return got;
  solveAttempt(run, step.attemptId);
  return true;
}

function inMeeting(run: WorkWeekRun, meetingId: string): boolean {
  const view = run.meetingView(meetingId);
  if (!view) return false;
  if (view.stepDone) return run.nextMeetingStep(meetingId);
  if (view.talk) return run.hearMeetingLine(meetingId);
  if (view.step.kind === "task") solveAttempt(run, view.step.attempt.id);
  else {
    const best = bestChoice(run, view.step.prompt, view.step.odds);
    if (best) run.answerMeetingPrompt(meetingId, best.choiceId);
  }
  return true;
}

/**
 * Does a step once the player is where it happens. Walking there, waiting, going to a meeting's
 * room in time and moving out of it again are the caller's. Returns false when nothing happened.
 */
export function performStep(run: WorkWeekRun, step: PlanStep): boolean {
  switch (step.kind) {
    case "computer":
      return atComputer(run, step.action);
    case "npc":
      return withNpc(run, step.npcId, step.action);
    case "object":
      return atObject(run, step);
    case "play":
      solveAttempt(run, step.attemptId);
      return true;
    case "room":
      if (step.action.type === "meeting") return run.joinMeeting(step.action.meetingId);
      return run.enterRoom(step.room.floorId, step.room.spaceId).length > 0;
    case "meeting-step":
      return inMeeting(run, step.meetingId);
    case "wait":
    case "day-over":
      return false;
  }
  return assertNever(step);
}
