/**
 * The light through a workday (SCR-2290): bright at 9, golden in the afternoon, dusk at 5. It only
 * changes colors, strengths and the sun's height, so it costs nothing to draw. Labels, marks and
 * signs are unlit and stay as they are.
 */
import type { StyleId } from "../../core";

/** Red, green and blue, 0 to 1. */
export type Rgb = readonly [number, number, number];

/** How the hour changes a style's own light: colors and strengths multiply it. */
export interface Daylight {
  /** Color of the sun, and of the light from everywhere else. */
  readonly sun: Rgb;
  readonly fill: Rgb;
  readonly sunPower: number;
  readonly fillPower: number;
  /** Height of the sun over the floor (m); lower makes longer shadows. */
  readonly height: number;
  /** What windows look out on. */
  readonly sky: Rgb;
  /** Added to surfaces that make their own light (Cyber's floors and walls). */
  readonly haze: Rgb;
}

/** Sky colors are sRGB, as picked; the rest multiplies or adds in linear light. */
const rgb = (hex: number): Rgb => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

const WHITE: Rgb = [1, 1, 1];
const NONE: Rgb = [0, 0, 0];

/** Without a clock (a Challenge, a preview), and at midday: the style's light as it is. */
export const NOON: Daylight = {
  sun: WHITE,
  fill: WHITE,
  sunPower: 1,
  fillPower: 1,
  height: 18,
  sky: rgb(0xa9cbe6),
  haze: NONE,
};

/** Keyed by minutes since midnight; light in between is blended. */
const HOURS: readonly (readonly [number, Daylight])[] = [
  [
    9 * 60,
    {
      sun: [0.97, 0.99, 1],
      fill: [0.94, 0.98, 1],
      sunPower: 1.2,
      fillPower: 1.16,
      height: 13,
      sky: rgb(0xc4e4fa),
      haze: [0.008, 0.02, 0.032],
    },
  ],
  [11 * 60, NOON],
  [13 * 60, NOON],
  [
    15 * 60,
    {
      sun: [1, 0.79, 0.52],
      fill: [1, 0.92, 0.8],
      sunPower: 1.05,
      fillPower: 0.95,
      height: 13,
      sky: rgb(0xecd29c),
      haze: [0.018, 0.009, 0],
    },
  ],
  [
    16 * 60,
    {
      sun: [1, 0.63, 0.32],
      fill: [1, 0.83, 0.72],
      sunPower: 1,
      fillPower: 0.87,
      height: 10,
      sky: rgb(0xf0aa68),
      haze: [0.03, 0.009, 0.006],
    },
  ],
  [
    17 * 60,
    {
      sun: [1, 0.47, 0.3],
      fill: [0.7, 0.68, 1],
      sunPower: 0.72,
      fillPower: 0.82,
      height: 8,
      sky: rgb(0x6a5a9e),
      haze: [0.014, 0, 0.034],
    },
  ],
];

/** How much of the change each style takes. Noir takes only its brightness and shadows. */
const TAKES: Readonly<Record<StyleId, { readonly by: number; readonly gray?: boolean }>> = {
  lifelike: { by: 1 },
  comic: { by: 0.85 },
  pixel: { by: 1 },
  storybook: { by: 0.8 },
  // Its pencil hatches whatever gets dim.
  sketch: { by: 0.55 },
  // Its hard contrast swallows a dim floor.
  noir: { by: 0.5, gray: true },
  papercraft: { by: 0.8 },
  cyber: { by: 0.9 },
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const mix3 = (a: Rgb, b: Rgb, t: number): Rgb => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

function blend(a: Daylight, b: Daylight, t: number): Daylight {
  return {
    sun: mix3(a.sun, b.sun, t),
    fill: mix3(a.fill, b.fill, t),
    sunPower: mix(a.sunPower, b.sunPower, t),
    fillPower: mix(a.fillPower, b.fillPower, t),
    height: mix(a.height, b.height, t),
    sky: mix3(a.sky, b.sky, t),
    haze: mix3(a.haze, b.haze, t),
  };
}

const gray = ([r, g, b]: Rgb): Rgb => {
  const v = r * 0.3 + g * 0.6 + b * 0.1;
  return [v, v, v];
};

function atHour(minute: number): Daylight {
  let [from, light] = HOURS[0] ?? [0, NOON];
  for (const [at, next] of HOURS) {
    if (minute <= at) return at > from ? blend(light, next, (minute - from) / (at - from)) : next;
    [from, light] = [at, next];
  }
  return light;
}

/** The light at a minute of the day under a style; `NOON` when there is no clock. */
export function daylightAt(minute: number | undefined, style: StyleId): Daylight {
  if (minute === undefined) return NOON;
  const { by, gray: colorless } = TAKES[style];
  const light = blend(NOON, atHour(minute), by);
  if (!colorless) return light;
  return {
    ...light,
    sun: gray(light.sun),
    fill: gray(light.fill),
    sky: gray(light.sky),
    haze: NONE,
  };
}
