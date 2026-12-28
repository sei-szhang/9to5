/** Controls differ between a PC and a phone, and only the player's own are written (SCR-2440). */

/** The pointer the controls are shown for. */
export type ControlsKind = "mouse" | "touch";

/** Phones and tablets: the main pointer is a finger. */
export const controlsKind = (): ControlsKind =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(pointer: coarse)").matches
    ? "touch"
    : "mouse";

/**
 * A text as one kind of device reads it: `<!--pc-->…<!--/pc-->` stays only with a mouse,
 * `<!--phone-->…<!--/phone-->` only on a touchscreen, and "click or tap" says the one that fits.
 * The markers are comments, so the manual still reads well on GitHub.
 */
export function forDevice(text: string, kind: ControlsKind): string {
  const other = kind === "mouse" ? "phone" : "pc";
  return text
    .replace(new RegExp(`<!--${other}-->[\\s\\S]*?<!--/${other}-->`, "g"), "")
    .replace(/<!--\/?(?:pc|phone)-->/g, "")
    .replace(/\b([Cc])lick or (tap)\b/g, (_, c: string) => {
      if (kind === "mouse") return `${c}lick`;
      return c === "C" ? "Tap" : "tap";
    });
}
