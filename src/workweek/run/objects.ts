import { WEEKDAYS, type ObjectTask, type TaskDefinition } from "../types";
import type { Rng } from "../../core";
import { objectDifficulty, objectGameTask } from "../object-tasks";
import { RunExploration } from "./exploration";
import {
  type GameState,
  type ObjectOffer,
  type Offer,
  type SudokuState,
  type TaskAttempt,
} from "./types";
import { DAY_END } from "./shared";

/** Minigames on objects in rooms. */
export abstract class RunObjects extends RunExploration {
  /** Implemented in the tasks layer. */
  protected abstract pickPuzzle(
    task: TaskDefinition,
    attemptId: string,
    rng: Rng,
  ): { sudoku?: SudokuState; game?: GameState };

  /** The attempt with `id`: a task's, or an object's game. */
  protected attemptOf(id: string): TaskAttempt | undefined {
    return this.attempts.get(id) ?? this.objectGames.get(id);
  }

  /** The task of the object at `placementId`, if it has one. */
  objectTask(placementId: string): ObjectTask | undefined {
    return this.files.setup.objectTasks?.find((t) => t.placementId === placementId);
  }

  /** What the object at `placementId` offers now; undefined for an object without a task. */
  objectOffer(placementId: string): ObjectOffer | undefined {
    const task = this.objectTask(placementId);
    if (!task) return undefined;
    const { day, minute } = this.today();
    const weekday = WEEKDAYS[day] ?? "fri";
    const ep = task.days.find((d) => d.day === weekday)?.ep;
    const game = this.objectGames.get(`object:${placementId}:${weekday}`);
    const last = this.objectGames.get(`practice:${placementId}`);
    const practice = last?.offer.deadline.day === weekday ? last : undefined;
    const open = day < this.dayCount && minute < DAY_END;
    return {
      task,
      difficulty: objectDifficulty(task, weekday),
      ep,
      game,
      practice,
      fresh: open && ep !== undefined && !game,
    };
  }

  /** Starts today's rewarded game of an object; a started one is returned as it is. */
  playObject(placementId: string): TaskAttempt | undefined {
    const o = this.objectOffer(placementId);
    if (!o) return undefined;
    if (o.game) return o.game;
    if (!o.fresh || o.ep === undefined) return undefined;
    const weekday = WEEKDAYS[this.today().day] ?? "fri";
    return this.startObjectGame(`object:${placementId}:${weekday}`, o, o.ep, 0);
  }

  /** Starts a new practice game of an object: no reward, as often as wanted. */
  practiceObject(placementId: string): TaskAttempt | undefined {
    const o = this.objectOffer(placementId);
    if (!o || this.today().minute >= DAY_END) return undefined;
    const id = `practice:${placementId}`;
    const plays = (this.objectGames.get(id)?.plays ?? -1) + 1;
    return this.startObjectGame(id, o, 0, plays);
  }

  private startObjectGame(
    id: string,
    o: ObjectOffer,
    ep: number,
    plays: number,
  ): TaskAttempt | undefined {
    const weekday = WEEKDAYS[this.today().day] ?? "fri";
    const task = objectGameTask(o.task, o.difficulty, ep);
    const offer: Offer = {
      id,
      task,
      deadline: { day: weekday, at: "17:00" },
      source: "object",
      origin: o.task.name,
      status: "accepted",
    };
    const seed = `${id}:${weekday}:${String(plays)}`;
    const puzzle = this.pickPuzzle(task, seed, this.rng(`select:${seed}`));
    if (!puzzle.game && !puzzle.sudoku) return undefined;
    const attempt: TaskAttempt = {
      id,
      offer,
      status: "active",
      acceptedAt: this.now,
      plays,
      ...puzzle,
    };
    this.objectGames.set(id, attempt);
    this.changed();
    return attempt;
  }

  /** A finished object game pays its EP and nothing else (SCR-1050). */
  protected finishObjectGame(a: TaskAttempt): void {
    const { ep } = a.offer.task.reward;
    if (ep > 0) this.earnings.push({ day: this.today().day, ep, pp: 0, source: a.id });
    this.changed();
    for (const fn of this.completedListeners) fn(a);
  }
}
