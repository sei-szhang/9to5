import type { JSX } from "preact";
import { lookParams, resolveLook, type LookParams, type PersonLookInput } from "../core";

/** The line around the person in a portrait. */
const OUTLINE = "#4a515c";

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
  const shoulder = 18 * p.scaleXZ;
  const px = props.size ?? 48;
  const mouth =
    p.face === "happy"
      ? "M42 55 Q50 63 58 55"
      : p.face === "sad"
        ? "M42 60 Q50 53 58 60"
        : "M43 58 L57 58";
  // Brows lift in the middle on a sad face.
  const brows = p.face === "sad" ? "M34 36 L44 33 M56 33 L66 36" : "M35 34 L44 34 M56 34 L65 34";
  const parts = silhouette(p, shoulder);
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
      {/* A thin line around the whole person, so pale hair or clothes stand out on the white. */}
      <g
        data-testid="avatar-outline"
        fill={OUTLINE}
        stroke={OUTLINE}
        stroke-width="3"
        stroke-linejoin="round"
      >
        {Object.values(parts).map((part) => part())}
      </g>
      {parts.hood(p.clothingColor)}
      {parts.backHair(p.hairColor)}
      {parts.shoulders(p.clothingColor)}
      {parts.neck(p.skinColor)}
      <TopDetails look={p} shoulder={shoulder} />
      {parts.ears(p.skinColor)}
      {parts.head(p.skinColor)}
      {parts.fringe(p.hairColor)}
      <path
        d={brows}
        stroke={p.hasHair ? p.hairColor : "#4a3428"}
        stroke-width="2.6"
        fill="none"
        stroke-linecap="round"
      />
      <ellipse cx="40" cy="43" rx="3.2" ry="4" fill="#1d2026" />
      <ellipse cx="60" cy="43" rx="3.2" ry="4" fill="#1d2026" />
      {p.face === "happy" ? (
        <g fill="#e8908a" opacity="0.75">
          <ellipse cx="33" cy="52" rx="4" ry="2.4" />
          <ellipse cx="67" cy="52" rx="4" ry="2.4" />
        </g>
      ) : null}
      <path d={mouth} stroke="#5a2a28" stroke-width="2.6" fill="none" stroke-linecap="round" />
    </svg>
  );
}

/** The shapes that make the silhouette, drawn once as its outline and once in their colors. */
function silhouette(p: LookParams, shoulder: number) {
  const half = 22 + shoulder;
  return {
    hood: (fill?: string) =>
      p.top === "hoodie" ? <ellipse cx="50" cy="66" rx="30" ry="14" fill={fill} /> : null,
    backHair: (fill?: string) =>
      p.hasHair ? <path d="M20 46 C18 -2 82 -2 80 46 L77 60 L23 60 Z" fill={fill} /> : null,
    shoulders: (fill?: string) => (
      <path
        d={`M${String(50 - half)} 98 Q${String(50 - half)} 76 38 74 L62 74 Q${String(50 + half)} 76 ${String(50 + half)} 98 Z`}
        fill={fill}
      />
    ),
    neck: (fill?: string) => <rect x="44" y="66" width="12" height="10" fill={fill} />,
    ears: (fill?: string) => (
      <>
        <circle cx="23" cy="47" r="5" fill={fill} />
        <circle cx="77" cy="47" r="5" fill={fill} />
      </>
    ),
    head: (fill?: string) => <circle cx="50" cy="44" r="27" fill={fill} />,
    fringe: (fill?: string) =>
      p.hasHair ? (
        <path d="M22 46 C20 4 80 4 78 46 Q76 32 68 26 Q56 36 30 32 Q24 37 22 46 Z" fill={fill} />
      ) : null,
  };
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
        <path d="M40 74 L60 74 L50 96 Z" fill="#fff" />
        <path d="M47 76 L53 76 L55 91 L50 97 L45 91 Z" fill="#7a1f2b" />
      </>
    );
  // Bare upper arms.
  if (look.top === "t-shirt" || look.top === "sleeveless") {
    const inner = look.top === "t-shirt" ? 12 : 4;
    const top = look.top === "t-shirt" ? 90 : 78;
    return (
      <>
        {[-1, 1].map((side) => (
          <path
            key={side}
            d={`M${String(50 + side * (22 + shoulder))} 98 L${String(50 + side * (22 + shoulder - inner))} 98 L${String(50 + side * (20 + shoulder - inner))} ${String(top)} L${String(50 + side * (21 + shoulder))} ${String(top)} Z`}
            fill={skin}
          />
        ))}
      </>
    );
  }
  if (look.top === "dress") return <path d="M40 74 Q50 90 60 74 Z" fill={skin} />;
  if (look.top === "hoodie")
    return <path d="M44 75 L44 92 M56 75 L56 92" stroke="#fff" stroke-width="2" fill="none" />;
  return null;
}
