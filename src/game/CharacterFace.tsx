import type { JSX } from "preact";
import type { Mood } from "../core";

/**
 * The player's face in a portrait, which follows Reputation (SCR-1470). Features are drawn large,
 * with tears, tint and sparkles at the ends, so they read at the size of the corner portrait.
 */

const EYE = "#1d2026";
const MOUTH = "#5a2a28";
const INSIDE = "#3a1214";
const TONGUE = "#e8697a";
const CHEEK = "#e8908a";
const TEAR = "#35a2ff";
const TEAR_EDGE = "#1668c4";

/** The card behind the person: cold at the bottom of the range, warm at the top. */
export const MOOD_BACKGROUND: Readonly<Record<Mood, string>> = {
  "very-sad": "#b9cbe4",
  sad: "#e2eaf5",
  neutral: "#fff",
  happy: "#fff8e1",
  "very-happy": "#ffec99",
};

const BROWS: Readonly<Record<Mood, string>> = {
  "very-sad": "M31 40 L45 30 M55 30 L69 40",
  sad: "M33 37 L45 32 M55 32 L67 37",
  neutral: "M35 34 L44 34 M56 34 L65 34",
  happy: "M34 34 Q39.5 29 45 33 M55 33 Q60.5 29 66 34",
  "very-happy": "M33 33 Q39.5 25 46 31 M54 31 Q60.5 25 67 33",
};

function Eyes(props: { readonly mood: Mood }): JSX.Element {
  if (props.mood === "very-happy")
    return (
      <path
        d="M34 45 Q40 36 46 45 M54 45 Q60 36 66 45"
        stroke={EYE}
        stroke-width="3.6"
        fill="none"
        stroke-linecap="round"
      />
    );
  if (props.mood === "very-sad")
    return (
      <path
        d="M34 45 Q40 40 46 42 M54 42 Q60 40 66 45"
        stroke={EYE}
        stroke-width="3.6"
        fill="none"
        stroke-linecap="round"
      />
    );
  return (
    <g fill={EYE}>
      <ellipse cx="40" cy="43" rx="3.2" ry="4" />
      <ellipse cx="60" cy="43" rx="3.2" ry="4" />
    </g>
  );
}

function Mouth(props: { readonly mood: Mood }): JSX.Element {
  const line = (d: string, width = 3): JSX.Element => (
    <path d={d} stroke={MOUTH} stroke-width={width} fill="none" stroke-linecap="round" />
  );
  if (props.mood === "neutral") return line("M43 58 L57 58");
  if (props.mood === "happy") return line("M39 55 Q50 67 61 55", 3.4);
  if (props.mood === "sad") return line("M41 62 Q50 52 59 62", 3.4);
  if (props.mood === "very-happy")
    // :D
    return (
      <>
        <path d="M35 52 L65 52 C65 75 35 75 35 52 Z" fill={INSIDE} />
        <path d="M37 53 L63 53 L61 58 L39 58 Z" fill="#fff" />
        <path d="M42 66 Q50 59 58 66 Q50 72 42 66 Z" fill={TONGUE} />
      </>
    );
  // Wailing.
  return (
    <>
      <path d="M40 67 C40 49 60 49 60 67 Q50 62 40 67 Z" fill={INSIDE} />
      <path d="M44 64.5 Q50 58 56 64.5 Q50 62.5 44 64.5 Z" fill={TONGUE} />
    </>
  );
}

/** A four-pointed sparkle centered on (`x`, `y`). */
const sparkle = (x: number, y: number, r: number): JSX.Element => (
  <path
    d={`M${String(x)} ${String(y - r)} Q${String(x)} ${String(y)} ${String(x + r)} ${String(y)} Q${String(x)} ${String(y)} ${String(x)} ${String(y + r)} Q${String(x)} ${String(y)} ${String(x - r)} ${String(y)} Q${String(x)} ${String(y)} ${String(x)} ${String(y - r)} Z`}
    fill="#ffb300"
    stroke="#a86b00"
    stroke-width="1"
  />
);

function Extras(props: { readonly mood: Mood }): JSX.Element | null {
  if (props.mood === "happy" || props.mood === "very-happy") {
    const big = props.mood === "very-happy";
    return (
      <>
        <g fill={CHEEK} opacity="0.8">
          <ellipse cx="31" cy="52" rx={big ? 6 : 4.5} ry={big ? 3.6 : 2.8} />
          <ellipse cx="69" cy="52" rx={big ? 6 : 4.5} ry={big ? 3.6 : 2.8} />
        </g>
        {big ? (
          <g data-testid="character-sparkles">
            {sparkle(13, 17, 11)}
            {sparkle(87, 17, 11)}
            {sparkle(89, 62, 7)}
            {sparkle(11, 62, 7)}
          </g>
        ) : null}
      </>
    );
  }
  if (props.mood === "sad")
    return (
      <path
        d="M65 47 Q71 56 69 58.5 A4.2 4.2 0 1 1 62.5 55 Q62.5 52 65 47 Z"
        fill={TEAR}
        stroke={TEAR_EDGE}
        stroke-width="1"
      />
    );
  if (props.mood === "very-sad")
    // Two streams from the eyes to below the chin, and drops flying off.
    return (
      <g data-testid="character-tears" fill={TEAR} stroke={TEAR_EDGE} stroke-width="1">
        <path d="M35 45 Q30 58 30 72 Q35 78 40 72 Q38 58 44 45 Q40 43 35 45 Z" />
        <path d="M65 45 Q70 58 70 72 Q65 78 60 72 Q62 58 56 45 Q60 43 65 45 Z" />
        <path d="M14 27 Q22 34 20 38 A5 5 0 1 1 13 35 Q13 32 14 27 Z" />
        <path d="M86 27 Q78 34 80 38 A5 5 0 1 0 87 35 Q87 32 86 27 Z" />
      </g>
    );
  return null;
}

/** Brows, eyes, mouth and what goes with them, drawn over the head. */
export function Face(props: { readonly mood: Mood; readonly browColor: string }): JSX.Element {
  const strong = props.mood === "very-sad" || props.mood === "very-happy";
  return (
    <>
      <path
        d={BROWS[props.mood]}
        stroke={props.browColor}
        stroke-width={strong ? 3.6 : 2.8}
        fill="none"
        stroke-linecap="round"
      />
      <Extras mood={props.mood} />
      <Eyes mood={props.mood} />
      <Mouth mood={props.mood} />
    </>
  );
}
