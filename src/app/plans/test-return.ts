/**
 * Play started from the World Editor, so that leaving it returns to the Blueprint's Test tab with
 * the same start room (SCR-1790). Kept while the page is open.
 */
import { hrefFor } from "../router";
import type { StartRoom } from "./StartPicker";

/** What the Test tab holds: the list's filter and the picked start room. */
export interface TestPick {
  readonly filter: string;
  readonly start: StartRoom | undefined;
}

/** What was started from the editor. */
export interface TestReturn {
  /** The building Play shows: a world folder, or the plan compiled for a test. */
  readonly buildingId: string;
  /** The world the editor had open. */
  readonly worldId: string;
  readonly pick?: TestPick;
}

let pending: TestReturn | undefined;

/** Notes where Play was started from. */
export function rememberTest(from: TestReturn): void {
  pending = from;
}

/** Where leaving Play of `buildingId` goes, when the editor started it. */
export function editorHashFor(buildingId: string): string | undefined {
  return pending?.buildingId === buildingId ? hrefFor("plans", pending.worldId) : undefined;
}

/** What the editor of `worldId` comes back to, once. */
export function takeTestReturn(worldId: string): TestReturn | undefined {
  if (pending?.worldId !== worldId) return undefined;
  const found = pending;
  pending = undefined;
  return found;
}
