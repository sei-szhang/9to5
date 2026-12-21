import type { JSX } from "preact";
import { lookParams, resolveLook, type PersonLookInput } from "../core";

/**
 * The player's avatar: the top half of the figure (head and shoulders) drawn from the same
 * attributes as the 3D character (PersonLook, SCR-052): skin, clothing, hair, face, size.
 */
export function Avatar(props: {
  readonly look: PersonLookInput | undefined;
  readonly size?: number;
  readonly label?: string;
}): JSX.Element {
  const p = lookParams(resolveLook(props.look));
  const shoulder = 22 * p.scaleXZ;
  const px = props.size ?? 48;
  const mouth =
    p.face === "happy"
      ? "M42 55 Q50 62 58 55"
      : p.face === "sad"
        ? "M42 59 Q50 53 58 59"
        : "M43 57 L57 57";
  return (
    <svg
      class="avatar"
      width={px}
      height={px}
      viewBox="0 0 100 100"
      role="img"
      aria-label={props.label ?? "Avatar"}
      data-testid="avatar"
      data-face={p.face}
      data-hair={p.hasHair ? "yes" : "no"}
    >
      <rect width="100" height="100" rx="12" fill="#2b3340" />
      <path
        d={`M${String(50 - 28 - shoulder)} 100 Q${String(50 - 28 - shoulder)} 72 38 70 L62 70 Q${String(
          50 + 28 + shoulder,
        )} 72 ${String(50 + 28 + shoulder)} 100 Z`}
        fill={p.clothingColor}
      />
      <rect x="44" y="62" width="12" height="12" fill={p.skinColor} />
      <circle cx="50" cy="42" r="22" fill={p.skinColor} />
      {p.hasHair ? <path d="M27 42 A23 23 0 0 1 73 42 Q60 30 27 42 Z" fill={p.hairColor} /> : null}
      <circle cx="42" cy="42" r="2.4" fill="#222" />
      <circle cx="58" cy="42" r="2.4" fill="#222" />
      <path d={mouth} stroke="#222" stroke-width="2.4" fill="none" stroke-linecap="round" />
    </svg>
  );
}
