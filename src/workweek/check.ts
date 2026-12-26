import { type WorldFiles, type WorldProblem } from "./types";
import { checkEndings } from "./endings";
import { type Out, type PlanIndex } from "./check/shared";
import { checkSetup } from "./check/setup";
import {
  checkPeopleAndDialogue,
  checkPuzzles,
  checkSocialQuestions,
  checkTrivia,
} from "./check/dialogue";
import { checkTasks } from "./check/tasks";
import { checkSchedule } from "./check/schedule";
import { checkCollectibles, checkFinishes, checkLayout, checkPictures } from "./check/decor";
import { checkPersonVoices, checkSounds } from "./check/sound";

/**
 * Cross-file checks beyond JSON Schema (docs/spec/04-world-format.md, "Validation beyond
 * JSON Schema"): references, answer keys, Sudoku grids, pool sizes, deadlines and meeting pools.
 * World checks (footprints, approaches, reachability) are in {@link checkOffice}.
 */
export function checkWorld(
  f: WorldFiles,
  plan: PlanIndex,
  /** A Challenge may have no start computer (SCR-1671). */
  computerOptional = false,
): WorldProblem[] {
  const out: Out = [];
  checkSetup(f, plan, out);
  checkPeopleAndDialogue(f, out);
  checkSocialQuestions(f, out);
  checkTrivia(f, out);
  checkPuzzles(f, out);
  checkTasks(f, out);
  checkSchedule(f, out);
  checkLayout(f, plan, out, computerOptional);
  checkFinishes(f, plan, out);
  checkPictures(f, plan, out);
  checkSounds(f, plan, out);
  checkPersonVoices(f, out);
  checkCollectibles(f, plan, out);
  out.push(...checkEndings(f));
  return out;
}
