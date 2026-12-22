import { useEffect, useState } from "preact/hooks";
import type { Settings } from "../core";

/** The UI scale setting (SCR-250). */
export type UiScale = Settings["ui"]["scale"];

/** On a phone, 100 % is this much of the desktop size (SCR-861). */
export const PHONE_SCALE = 0.8;

/**
 * The zoom factor of the Play screen's HUD and windows. "auto" shrinks them a little on very
 * narrow screens and enlarges them on very large ones. Sizes are CSS pixels, which already
 * account for the device pixel ratio. A phone-sized window (the compact.css query) shows every
 * setting at {@link PHONE_SCALE} of it. Phone layouts come from compact.css, not from this.
 */
export function resolveUiScale(setting: UiScale, width: number, height: number): number {
  const base = width <= 640 || height <= 480 ? PHONE_SCALE : 1;
  const chosen = setting === "auto" ? autoScale(Math.min(width, height)) : Number(setting) / 100;
  return Math.round(chosen * base * 1000) / 1000;
}

function autoScale(short: number): number {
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
