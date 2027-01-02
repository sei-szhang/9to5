/** The whole check of a world's access. */
import type { WorldFiles, WorldProblem } from "../types";
import type { Blueprint } from "../../plan";
import type { RoomRef } from "./reach";
import { checkAccessConfig } from "./config";
import { checkChainTiming, checkSoftlocks } from "./softlocks";

/** The access checks of one scenario: references first, then softlocks when those are clean. */
export function checkAccess(
  files: WorldFiles,
  plan: Blueprint,
  startRoom?: RoomRef,
): WorldProblem[] {
  const refs = checkAccessConfig(files, plan);
  if (refs.length > 0) return refs;
  const chains = checkChainTiming(files, plan, startRoom);
  return chains.length > 0 ? chains : checkSoftlocks(files, plan, startRoom);
}
