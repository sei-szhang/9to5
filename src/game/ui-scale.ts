import { useEffect, useState } from "preact/hooks";
import { UI_AREAS, type Settings, type UiArea } from "../core";

/** The UI scale setting (SCR-250). */
export type UiScale = Settings["ui"]["scale"];

/** The master scale and those of the screen's areas (SCR-1462). */
export type UiSettings = Settings["ui"];

/** Zoom factors: the master, each area (master times its own) and the joystick. */
export type UiScales = Readonly<Record<"master" | "joystick" | UiArea, number>>;

/**
 * Unscaled widths, in CSS pixels, of the blocks that share the top of the screen: the player block
 * and the minimap column, on a desktop and on a phone.
 */
const TOP_WIDTHS = { desktop: { left: 412, right: 200 }, phone: { left: 280, right: 116 } };
/** Room kept between and beside them. */
const TOP_GAPS = 24;
/** The minimap column's unscaled height on a phone, and the share of the screen it may take. */
const PHONE_CORNER_HEIGHT = 190;
const CORNER_SHARE = 0.62;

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

/**
 * Every area's zoom (SCR-1462). The top blocks are held to what fits side by side and, on a
 * sideways phone, to the screen's height, so that no setting makes them overlap or leave it.
 */
export function resolveUiScales(ui: UiSettings, width: number, height: number): UiScales {
  const master = resolveUiScale(ui.scale, width, height);
  const factor = (area: UiArea): number => {
    const own = ui.areas[area];
    return own === "auto" ? 1 : Number(own) / 100;
  };
  const areas = Object.fromEntries(
    UI_AREAS.map((a) => [a, Math.round(master * factor(a) * 1000) / 1000]),
  ) as Record<UiArea, number>;
  const phone = width <= 640 || height <= 480;
  const widths = phone ? TOP_WIDTHS.phone : TOP_WIDTHS.desktop;
  const wanted = widths.left * areas.topLeft + widths.right * areas.topRight;
  const fit = Math.min(1, (width - TOP_GAPS) / wanted);
  areas.topLeft *= fit;
  areas.topRight *= fit;
  if (phone) {
    areas.topRight = Math.min(areas.topRight, (height * CORNER_SHARE) / PHONE_CORNER_HEIGHT);
  }
  // The joystick never followed the master scale; its area's own setting sizes it.
  return { master, joystick: factor("bottomLeft"), ...areas };
}

/** The scales as the style variables that compact.css reads. */
export function uiScaleStyle(scales: UiScales): Record<string, number> {
  return {
    "--ui-scale": scales.master,
    "--ui-master": scales.master,
    "--ui-tl": scales.topLeft,
    "--ui-tr": scales.topRight,
    "--ui-bl": scales.bottomLeft,
    "--ui-bc": scales.bottomCenter,
    "--ui-br": scales.bottomRight,
    "--ui-joystick": scales.joystick,
  };
}

function autoScale(short: number): number {
  return Number(autoUiScale(short, short)) / 100;
}

/** The percentage "auto" means on a screen of this size. */
export function autoUiScale(width: number, height: number): "90" | "100" | "115" {
  const short = Math.min(width, height);
  if (short < 360) return "90";
  return short >= 1300 ? "115" : "100";
}

/** {@link uiScaleStyle} for the current window, updated when it is resized or rotated. */
export function useUiScaleStyle(ui: UiSettings): Record<string, number> {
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
  return uiScaleStyle(resolveUiScales(ui, size[0], size[1]));
}

/** Phone-sized windows; the same condition as the media query in compact.css. */
export function isCompactScreen(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(max-width: 40rem), (max-height: 30rem)").matches
  );
}
