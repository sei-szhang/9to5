import { parseLocation } from "../router";

/**
 * The welcome screen shows when the game is opened at the main menu; a link to a scenario or to
 * another screen goes straight there (SCR-1380).
 */
export function showsWelcome(hash: string): boolean {
  return parseLocation(hash).route === "menu";
}

const NOT_A_START = new Set(["Escape", "Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock"]);

/**
 * Whether a key press starts the game. Escape, modifiers, shortcuts and function keys do not: a
 * browser does not take all of them as the person's first action, so the music could not start.
 */
export function isStartKey(e: {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
}): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  return !NOT_A_START.has(e.key) && !/^F\d+$/.test(e.key);
}
