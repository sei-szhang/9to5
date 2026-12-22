import { sizeOfGameType } from "../sudoku";
import { GAMES, type GameRules } from "./rules";
import { MINIGAME_TYPES, type MinigameType } from "./types";

export * from "./rules";
export * from "./shared-levels";
export * from "./types";

/** Whether a game type is one of the minigames besides Sudoku. */
export function isMinigameType(gameType: string): gameType is MinigameType {
  return (MINIGAME_TYPES as readonly string[]).includes(gameType);
}

/** Every game type a puzzle bank may be for. */
export const GAME_TYPES: readonly string[] = ["sudoku-4x4", "sudoku-6x6", ...MINIGAME_TYPES];

/** The JSON schema (besides the puzzle bank's) a bank of this game must match, if it is known. */
export function moduleSchemaName(gameType: string): string | undefined {
  if (sizeOfGameType(gameType) !== undefined) return "sudoku-puzzles-bank";
  return isMinigameType(gameType) ? `${gameType}-puzzles-bank` : undefined;
}

/** The subtype shown on a minigame task, e.g. "Inbox Sort". */
export function gameLabel(gameType: string): string {
  const size = sizeOfGameType(gameType);
  if (size !== undefined) return `Sudoku ${String(size)}×${String(size)}`;
  return isMinigameType(gameType) ? GAMES[gameType].label : gameType;
}

/** The rules of a minigame, typed loosely for callers that handle any game. */
export function rulesOf(gameType: MinigameType): GameRules<MinigameType> {
  return GAMES[gameType] as unknown as GameRules<MinigameType>;
}
