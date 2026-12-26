/** The shapes of a portrait, shared by the plain drawing and the styled ones. */
import type { JSX } from "preact";
import type { LookParams } from "../core";

/** How far the shoulders reach past the head. */
export const shoulderOf = (p: LookParams): number => 18 * p.scaleXZ;

/** The shapes of one person, by part. */
export type Shapes = ReturnType<typeof silhouette>;

/** Every shape, unfilled: what an outline draws. */
export const shapeList = (shapes: Shapes): (JSX.Element | null)[] =>
  Object.values(shapes).map((part) => part());

/** The shapes that make the silhouette, drawn once as its outline and once in their colors. */
export function silhouette(p: LookParams) {
  const shoulder = shoulderOf(p);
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
export function TopDetails(props: {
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
