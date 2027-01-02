/** Minigame rules. */

export { GAME_SECONDS, gameScore, shuffledOrder } from "./shared";
export { memoryPairs, memoryFaces, memoryFacesProblem } from "./memory";
export type { MemoryCard } from "./memory";
export { cableSize, isCable, solveCables, drawCable } from "./cables";
export {
  INBOX_HELPED,
  slide,
  tilesSolved,
  solveSlide,
  memoWords,
  typoIndices,
  sumChoices,
} from "./puzzles";
export {
  staplerTargets,
  staplerZone,
  staplerCenter,
  staplerMarker,
  staplerPresses,
  staplerHearts,
} from "./stapler";
export { coffeeObstacles } from "./coffee";
export { blockFits, solveCalendar } from "./calendar";
export { GAMES } from "./games";
export type { GameRules } from "./games";
