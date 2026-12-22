import { useEffect, useState } from "preact/hooks";
import type { Settings } from "../core";

/** The UI scale setting (SCR-250). */
export type UiScale = Settings["ui"]["scale"];

/**
 * The zoom factor of the Play screen's HUD and windows. "auto" shrinks them a little on very
 * narrow screens and enlarges them on very large ones. Sizes are CSS pixels, which already
 * account for the device pixel ratio. Phone layouts come from compact.css, not from this.
 */
export function resolveUiScale(setting: UiScale, width: number, height: number): number {
  if (setting !== "auto") return Number(setting) / 100;
  const short = Math.min(width, height);
  if (short < 360) return 0.9;
  return short >= 1300 ? 1.15 : 1;
}

/** {@link resolveUiScale} for the current window, updated when it is resized or rotated. */
export function useUiScale(setting: UiScale): number {
  const [size, setSize] = useState(() => [window.innerWidth, window.innerHeight] as const);
  useEffect(() => {
    const onResize = (): void => {
      setSize([window.innerWidth, window.innerHeight]);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, []);
  return resolveUiScale(setting, size[0], size[1]);
}

/** Phone-sized windows; the same condition as the media query in compact.css. */
export function isCompactScreen(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 40rem), (max-height: 30rem)").matches
  );
}
