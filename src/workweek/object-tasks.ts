/**
 * Objects that offer a minigame (SCR-1050): what an object offers on a day, and the pretend task
 * its games are played as. The run keeps these games apart from the player's tasks, so they never
 * show in the Inbox, the task list or the day's objectives.
 */
import { MINIGAME_TYPES } from "./minigames/types";
import type { Difficulty, ObjectTask, TaskDefinition, Weekday } from "./types";
import { WEEKDAYS } from "./types";

/** The difficulty played on `day`: that day's, else the last one before it, else the first. */
export function objectDifficulty(task: ObjectTask, day: Weekday): Difficulty {
  const at = WEEKDAYS.indexOf(day);
  const sorted = [...task.days].sort((a, b) => WEEKDAYS.indexOf(a.day) - WEEKDAYS.indexOf(b.day));
  const past = sorted.filter((d) => WEEKDAYS.indexOf(d.day) <= at);
  return (past[past.length - 1] ?? sorted[0])?.difficulty ?? "easy";
}

/** A game of an object as a task definition, so the minigame screens can play it. */
export function objectGameTask(
  task: ObjectTask,
  difficulty: Difficulty,
  ep: number,
): TaskDefinition {
  return {
    id: `object-${task.placementId}`,
    title: task.name,
    description: "",
    difficulty,
    activity: {
      type: "minigame",
      gameType: task.activity.gameType,
      selection: { mode: "draw", count: 1, difficulty },
    },
    reward: { ep, ppMin: 0, ppMax: 0 },
  };
}

/** The model keys of the built-in game props (SCR-1051); both Sudoku sizes share one. */
export const GAME_PROP_KEYS: readonly string[] = [
  "game-sudoku",
  ...MINIGAME_TYPES.map((g) => `game-${g}`),
  "game-trophy",
];

/** The built-in model key that suits a game type. */
export function gamePropKey(gameType: string): string {
  return gameType.startsWith("sudoku") ? "game-sudoku" : `game-${gameType}`;
}
