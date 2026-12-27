/**
 * Every keyboard binding of the game, in one place. Values are `KeyboardEvent.code`s, so they do
 * not depend on the keyboard layout. Not user-configurable (yet): change a key here and every
 * handler follows. The help text in PlayScreen's controls table is written by hand, so update it
 * when a binding here changes.
 */
export const KEYS = {
  // Movement (held keys; see input.ts).
  moveUp: ["KeyW", "ArrowUp"],
  moveDown: ["KeyS", "ArrowDown"],
  moveLeft: ["KeyA", "ArrowLeft"],
  moveRight: ["KeyD", "ArrowRight"],
  strafeLeft: ["KeyQ"],
  strafeRight: ["KeyE"],
  // Uses what is in reach, as a press on the prompt above the clock does (SCR-1959).
  interact: ["KeyF"],
  // Game menu entries.
  map: ["KeyM"],
  tasks: ["KeyT"],
  calendar: ["KeyC"],
  people: ["KeyR"],
  settings: ["KeyG"],
  sheet: ["KeyH"],
  exit: ["KeyX"],
  // The Tab key also toggles the floor map.
  mapAlt: ["Tab"],
  // Chat opens on Enter (the start menu entry has no `code`; ChatLayer handles Enter itself).
  confirm: ["Enter", "NumpadEnter"],
  cancel: ["Escape"],
} as const;

/** The name of a bound action, a key of `KEYS`. */
export type KeyAction = keyof typeof KEYS;

/** True when the event's physical key is bound to `action`. */
export function isKey(e: { readonly code: string }, action: KeyAction): boolean {
  return (KEYS[action] as readonly string[]).includes(e.code);
}

/** The first code bound to `action` (for entries that carry a single `code`). */
export function codeOf(action: KeyAction): string {
  return KEYS[action][0];
}
