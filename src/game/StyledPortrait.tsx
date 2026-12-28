/**
 * The portrait in each rendering style (SCR-1891): the same person as the plain portrait, drawn the
 * way the style draws its figures.
 */
import type { ComponentChildren, JSX } from "preact";
import type { LookParams, Mood, StyleId } from "../core";
import { paperSheets, pixelPerson } from "../render";
import { Face, MOOD_BACKGROUND } from "./CharacterFace";
import { shapeList, shoulderOf, TopDetails, type Shapes } from "./portrait-shapes";

/** What a styled drawing works from. */
export interface PortraitProps {
  readonly style: StyleId;
  readonly look: LookParams;
  readonly mood: Mood;
  readonly shapes: Shapes;
}

const browOf = (p: LookParams): string => (p.hasHair ? p.hairColor : "#4a3428");

/** The card behind the person. */
function Card(props: {
  readonly fill: string;
  readonly edge: string;
  readonly round?: number;
}): JSX.Element {
  return (
    <rect
      x="1"
      y="1"
      width="98"
      height="98"
      rx={props.round ?? 12}
      fill={props.fill}
      stroke={props.edge}
      stroke-width="2"
    />
  );
}

/** The person as flat shapes in their own colors, with the face. */
function Person({ look, mood, shapes }: PortraitProps): JSX.Element {
  return (
    <>
      {shapes.hood(look.clothingColor)}
      {shapes.backHair(look.hairColor)}
      {shapes.shoulders(look.clothingColor)}
      {shapes.neck(look.skinColor)}
      <TopDetails look={look} shoulder={shoulderOf(look)} />
      {shapes.ears(look.skinColor)}
      {shapes.head(look.skinColor)}
      {shapes.fringe(look.hairColor)}
      <Face mood={mood} browColor={browOf(look)} />
    </>
  );
}

/** A line around the whole person, behind them. */
function Outline(props: {
  readonly shapes: Shapes;
  readonly color: string;
  readonly width: number;
}): JSX.Element {
  return (
    <g
      data-testid="character-outline"
      fill={props.color}
      stroke={props.color}
      stroke-width={props.width}
      stroke-linejoin="round"
    >
      {shapeList(props.shapes)}
    </g>
  );
}

/**
 * The plain portrait's large head and framing, lit like the Lifelike world: a fine dark line, one
 * soft light from the left, a nose and a shine on the hair.
 */
function Lifelike(p: PortraitProps): JSX.Element {
  const { look, mood, shapes } = p;
  return (
    <>
      <Card fill={MOOD_BACKGROUND[mood]} edge="#c5cbd3" />
      <g opacity=".65">
        <Outline shapes={shapes} color="#2e333b" width={2.4} />
      </g>
      {shapes.hood(look.clothingColor)}
      {shapes.backHair(look.hairColor)}
      {shapes.shoulders(look.clothingColor)}
      {shapes.neck(look.skinColor)}
      <TopDetails look={look} shoulder={shoulderOf(look)} />
      {/* The far side of the body and the chin's shadow on the neck. */}
      <path d="M50 74 L62 74 Q86 77 89 98 L50 98 Z" opacity=".14" />
      <rect x="44" y="68" width="12" height="7" opacity=".2" />
      {shapes.ears(look.skinColor)}
      {shapes.head(look.skinColor)}
      <path d="M60 19.5 C84 27 84 63 57 70 C72 56 73 34 60 19.5 Z" opacity=".13" />
      <ellipse cx="39" cy="33" rx="10" ry="7" fill="#fff" opacity=".16" />
      {shapes.fringe(look.hairColor)}
      {look.hasHair ? (
        <path
          d="M31 22 Q41 13 55 15"
          fill="none"
          stroke="#fff"
          stroke-width="3"
          stroke-linecap="round"
          opacity=".22"
        />
      ) : null}
      <Face mood={mood} browColor={browOf(look)} />
      <path
        d="M50.5 45 Q52.5 50.5 49 51"
        fill="none"
        stroke="#000"
        stroke-width="1.4"
        stroke-linecap="round"
        opacity=".28"
      />
    </>
  );
}

/** Thick ink, one hard shadow and printed dots. */
function Comic(p: PortraitProps): JSX.Element {
  return (
    <>
      <Card fill={MOOD_BACKGROUND[p.mood]} edge="#111" />
      {[14, 30, 46, 62, 78, 94].map((x) =>
        [10, 26, 42].map((y) => (
          <circle key={`${String(x)} ${String(y)}`} cx={x - (y % 16)} cy={y} r="2" opacity=".14" />
        )),
      )}
      <Outline shapes={p.shapes} color="#111" width={6} />
      <Person {...p} />
      <path d="M60 19 C84 28 84 62 58 70 C72 54 72 36 60 19 Z" fill="#1a1040" opacity=".28" />
    </>
  );
}

/** The head and shoulders of the pixel sprite, in square pixels. */
function Pixel({ look, mood }: PortraitProps): JSX.Element {
  const rects = pixelPerson(look, mood);
  return (
    <>
      <Card fill={MOOD_BACKGROUND[mood]} edge="#161422" round={0} />
      <g shape-rendering="crispEdges" transform="translate(0 2) scale(5)">
        <g fill="#161422">
          {rects.map(([x, y, w, h], i) =>
            y < 19 ? (
              <path
                key={i}
                d={`M${String(x - 0.6)} ${String(y - 0.6)}h${String(w + 1.2)}v${String(Math.min(h + 1.2, 20 - y))}h${String(-w - 1.2)}z`}
              />
            ) : null,
          )}
        </g>
        {rects.map(([x, y, w, h, color], i) =>
          y < 19 ? (
            <rect key={i} x={x} y={y} width={w} height={Math.min(h, 19.4 - y)} fill={color} />
          ) : null,
        )}
      </g>
    </>
  );
}

/** A pointed hat with stars, and a robe's collar, by lantern light. */
function Storybook(p: PortraitProps): JSX.Element {
  const robe = p.look.clothingColor;
  return (
    <>
      <Card fill="#3a2a4e" edge="#d9b25a" />
      <circle cx="50" cy="44" r="40" fill="#ffd27a" opacity=".22" />
      <Outline shapes={p.shapes} color="#2a1c33" width={3} />
      <Person {...p} />
      <path
        d="M36 74 L50 92 L64 74 L72 99 L28 99 Z"
        fill={robe}
        stroke="#d9b25a"
        stroke-width="2"
      />
      <path d="M26 27 Q42 24 56 3 Q58 16 74 27 Z" fill={robe} stroke="#2a1c33" stroke-width="2" />
      <ellipse cx="50" cy="27" rx="33" ry="5" fill={robe} stroke="#d9b25a" stroke-width="2" />
      <g fill="#ffe08a">
        <circle cx="50" cy="18" r="2" />
        <circle cx="60" cy="22" r="1.4" />
        <circle cx="13" cy="20" r="1.6" />
        <circle cx="86" cy="62" r="1.6" />
      </g>
    </>
  );
}

/** Pencil on paper: pale color, hatching and a line drawn twice. */
function Sketch(p: PortraitProps): JSX.Element {
  const line = (turn: number): JSX.Element => (
    <g
      transform={`rotate(${String(turn)} 50 55)`}
      fill="none"
      stroke="#33415e"
      stroke-width="1.4"
      stroke-linejoin="round"
    >
      {shapeList(p.shapes)}
    </g>
  );
  return (
    <>
      <Card fill="#fbf7ec" edge="#33415e" round={6} />
      <g opacity=".7">
        <Person {...p} />
      </g>
      <path
        d="M22 99 L34 80 M30 99 L44 78 M62 99 L74 80 M70 99 L80 85 M66 24 L76 36 M70 20 L79 31"
        stroke="#33415e"
        opacity=".55"
      />
      {line(1.6)}
      {line(-1.2)}
      <Face mood={p.mood} browColor="#33415e" />
    </>
  );
}

/** Black and white, a hat pulled low, light through a blind, and one red tie. */
function Noir(p: PortraitProps): JSX.Element {
  return (
    <>
      <Card fill="#17171a" edge="#e8e6df" round={4} />
      <path d="M2 14 L98 0 L98 9 L2 23 Z M2 34 L98 20 L98 29 L2 43 Z" fill="#e8e6df" opacity=".2" />
      <g style={{ filter: "grayscale(1) contrast(1.25)" }}>
        <Outline shapes={p.shapes} color="#e8e6df" width={2.5} />
        <Person {...p} />
      </g>
      <path d="M26 27 Q30 4 50 7 Q70 4 74 27 Z" fill="#26262b" stroke="#e8e6df" />
      <path d="M25 24 L75 24 L75 28 L25 28 Z" fill="#000" />
      <path d="M8 31 Q50 20 92 31 Q50 40 8 31 Z" fill="#26262b" stroke="#e8e6df" />
      <path d="M46 76 L54 76 L56 93 L50 99 L44 93 Z" fill="#c8202c" />
    </>
  );
}

/** The cut-out: sheets of colored paper, each with its white edge and shadow. */
function Papercraft({ look, mood }: PortraitProps): JSX.Element {
  const bend = { "very-sad": -14, sad: -7, neutral: 0, happy: 9, "very-happy": 16 }[mood];
  const path = (points: readonly number[]): string => {
    const [x = 0, y = 0, r = 0] = points;
    if (points.length === 3)
      return `M${String(x - r)} ${String(y)}a${String(r)} ${String(r)} 0 1 0 ${String(2 * r)} 0a${String(r)} ${String(r)} 0 1 0 ${String(-2 * r)} 0Z`;
    return `M${points.join(" ")}Z`;
  };
  return (
    <>
      <Card fill={MOOD_BACKGROUND[mood]} edge="#e2d6c0" />
      <svg x="3" y="3" width="94" height="96" viewBox="20 10 160 164">
        {paperSheets(look).map((sheet, i) => (
          <g key={i} stroke-linejoin="round">
            <path d={path(sheet.points)} transform="translate(4 5)" fill="#000" opacity=".25" />
            <path d={path(sheet.points)} fill={sheet.color} stroke="#fffaf0" stroke-width="5" />
          </g>
        ))}
        <g fill="#2b2b2b">
          <circle cx="82" cy="82" r="6" />
          <circle cx="118" cy="82" r="6" />
        </g>
        <g fill="#e86464" opacity=".55">
          <circle cx="68" cy="98" r="9" />
          <circle cx="132" cy="98" r="9" />
        </g>
        <path
          d={`M86 108 Q100 ${String(108 + bend)} 114 108`}
          fill="none"
          stroke="#7a2f2c"
          stroke-width="5"
          stroke-linecap="round"
        />
      </svg>
    </>
  );
}

/** A neon rim and a visor line, on a night sky. */
function Cyber(p: PortraitProps): JSX.Element {
  return (
    <>
      <Card fill="#161034" edge="#19d3e8" round={6} />
      <path d="M2 78 H98 M2 88 H98 M20 70 L8 99 M80 70 L92 99" stroke="#ff3fc0" opacity=".45" />
      <Outline shapes={p.shapes} color="#19d3e8" width={5} />
      <Person {...p} />
      <path d="M25 37 L75 37 L73 40 L27 40 Z" fill="#19d3e8" opacity=".85" />
      <path d="M22 99 L36 76 M78 99 L64 76" stroke="#ff3fc0" stroke-width="2.5" fill="none" />
    </>
  );
}

const DRAWINGS: Readonly<Record<StyleId, (props: PortraitProps) => JSX.Element>> = {
  lifelike: Lifelike,
  comic: Comic,
  pixel: Pixel,
  storybook: Storybook,
  sketch: Sketch,
  noir: Noir,
  papercraft: Papercraft,
  cyber: Cyber,
};

/** The drawing of one style, inside the portrait's `svg`. */
export function StyledPortrait(props: PortraitProps): ComponentChildren {
  const Drawing = DRAWINGS[props.style];
  return <Drawing {...props} />;
}
