import type { JSX } from "preact";
import { useContext } from "preact/hooks";
import { lookParams, resolveLook, type Mood, type PersonLookInput } from "../core";
import { Face, MOOD_BACKGROUND } from "./CharacterFace";
import { shapeList, shoulderOf, silhouette, TopDetails } from "./portrait-shapes";
import { PortraitStyle } from "./portrait-style";
import { StyledPortrait } from "./StyledPortrait";

/** The line around the person in a portrait. */
const OUTLINE = "#4a515c";

/**
 * The player's character: the top half of the figure (head and shoulders) drawn from the same
 * attributes as the 3D character (PersonLook, SCR-052): skin, top, hair, face, size, on white.
 */
export function Character(props: {
  readonly look: PersonLookInput | undefined;
  /** The player's face in a run (SCR-1470); else the look's own, neutral for a character. */
  readonly mood?: Mood;
  readonly size?: number;
  readonly label?: string;
}): JSX.Element {
  const p = lookParams(resolveLook(props.look));
  const style = useContext(PortraitStyle);
  const shoulder = shoulderOf(p);
  const px = props.size ?? 48;
  const mood: Mood = props.mood ?? p.face;
  const parts = silhouette(p);
  return (
    <svg
      class="character"
      width={px}
      height={px}
      viewBox="0 0 100 100"
      role="img"
      aria-label={props.label ?? "Character"}
      data-testid="character"
      data-face={mood}
      data-hair={p.hasHair ? "yes" : "no"}
      data-top={p.top}
      data-style={style}
    >
      {style ? (
        <StyledPortrait style={style} look={p} mood={mood} shapes={parts} />
      ) : (
        <>
          <rect
            x="1"
            y="1"
            width="98"
            height="98"
            rx="12"
            fill={MOOD_BACKGROUND[mood]}
            stroke="#c5cbd3"
          />
          {/* A thin line around the whole person, so pale hair or clothes stand out on the white. */}
          <g
            data-testid="character-outline"
            fill={OUTLINE}
            stroke={OUTLINE}
            stroke-width="3"
            stroke-linejoin="round"
          >
            {shapeList(parts)}
          </g>
          {parts.hood(p.clothingColor)}
          {parts.backHair(p.hairColor)}
          {parts.shoulders(p.clothingColor)}
          {parts.neck(p.skinColor)}
          <TopDetails look={p} shoulder={shoulder} />
          {parts.ears(p.skinColor)}
          {parts.head(p.skinColor)}
          {parts.fringe(p.hairColor)}
          <Face mood={mood} browColor={p.hasHair ? p.hairColor : "#4a3428"} />
        </>
      )}
    </svg>
  );
}
