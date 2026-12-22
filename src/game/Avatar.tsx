import type { JSX } from "preact";
import { lookParams, resolveLook, type LookParams, type PersonLookInput } from "../core";

/**
 * The player's avatar: the top half of the figure (head and shoulders) drawn from the same
 * attributes as the 3D character (PersonLook, SCR-052): skin, top, hair, face, size, on white.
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
      data-top={p.top}
    >
      <rect x="1" y="1" width="98" height="98" rx="12" fill="#fff" stroke="#c5cbd3" />
      {p.top === "hoodie" ? <circle cx="50" cy="52" r="26" fill={p.clothingColor} /> : null}
      <path
        d={`M${String(50 - 28 - shoulder)} 100 Q${String(50 - 28 - shoulder)} 72 38 70 L62 70 Q${String(
          50 + 28 + shoulder,
        )} 72 ${String(50 + 28 + shoulder)} 100 Z`}
        fill={p.clothingColor}
      />
      <TopDetails look={p} shoulder={shoulder} />
      <rect x="44" y="62" width="12" height="12" fill={p.skinColor} />
      <circle cx="50" cy="42" r="22" fill={p.skinColor} />
      {p.hasHair ? <path d="M27 42 A23 23 0 0 1 73 42 Q60 30 27 42 Z" fill={p.hairColor} /> : null}
      <circle cx="42" cy="42" r="2.4" fill="#222" />
      <circle cx="58" cy="42" r="2.4" fill="#222" />
      <path d={mouth} stroke="#222" stroke-width="2.4" fill="none" stroke-linecap="round" />
    </svg>
  );
}

/** What tells the tops apart in the portrait. */
function TopDetails(props: {
  readonly look: LookParams;
  readonly shoulder: number;
}): JSX.Element | null {
  const { look, shoulder } = props;
  const skin = look.skinColor;
  if (look.top === "suit")
    return (
      <>
        <path d="M38 70 L62 70 L50 96 Z" fill="#fff" />
        <path d="M47 74 L53 74 L55 92 L50 98 L45 92 Z" fill="#7a1f2b" />
      </>
    );
  // Bare upper arms.
  if (look.top === "t-shirt" || look.top === "sleeveless") {
    const inner = look.top === "t-shirt" ? 14 : 4;
    const top = look.top === "t-shirt" ? 90 : 74;
    return (
      <>
        {[-1, 1].map((side) => (
          <path
            key={side}
            d={`M${String(50 + side * (28 + shoulder))} 100 L${String(50 + side * (28 + shoulder - inner))} 100 L${String(50 + side * (26 + shoulder - inner))} ${String(top)} L${String(50 + side * (27 + shoulder))} ${String(top)} Z`}
            fill={skin}
          />
        ))}
      </>
    );
  }
  if (look.top === "dress") return <path d="M38 70 Q50 88 62 70 Z" fill={skin} />;
  if (look.top === "hoodie")
    return <path d="M45 72 L45 90 M55 72 L55 90" stroke="#fff" stroke-width="2" fill="none" />;
  return null;
}
