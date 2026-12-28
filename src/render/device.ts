/**
 * A phone or tablet: its main pointer is a finger. Browsers there end a page that takes too much
 * memory, so what costs a lot of it for little on a small screen is smaller (SCR-2382).
 */
export const HANDHELD =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(pointer: coarse)").matches;
