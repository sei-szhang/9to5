import type { JSX, SVGAttributes } from "preact";
import type { Blueprint, PlanFloor } from "../../plan";
import { roomLine } from "../../world";

type P = readonly [number, number];
const pts = (points: readonly P[]): string => points.map((p) => `${p[0]},${p[1]}`).join(" ");

const centroid = (poly: readonly P[]): P => [
  poly.reduce((a, p) => a + p[0], 0) / poly.length,
  poly.reduce((a, p) => a + p[1], 0) / poly.length,
];

/** Props for {@link FloorSvg}. */
export interface FloorSvgProps {
  readonly plan: Blueprint;
  readonly floor: PlanFloor;
  readonly viewBox: string;
  /** Element ids to highlight (from the selected problem). */
  readonly highlight: ReadonlySet<string>;
  /** Space that flashes (the clicked room). */
  readonly flash?: string | undefined;
  /** Attributes for the `<svg>` itself: the map's drag, wheel and pinch handlers. */
  readonly handlers?: SVGAttributes<SVGSVGElement> | undefined;
}

function Spaces({
  floor,
  highlight,
}: {
  floor: PlanFloor;
  highlight: ReadonlySet<string>;
}): JSX.Element {
  return (
    <g>
      {floor.spaces.map((s) => (
        <polygon
          key={s.id}
          class={`fp-space fp-space--${s.kind}${highlight.has(s.id) ? " fp-hl" : ""}`}
          points={pts(s.polygon)}
        >
          <title>{[s.id, roomLine(s.label, s.description)].join(" · ")}</title>
        </polygon>
      ))}
      {[...floor.obstacles, ...floor.voids].map((o) => (
        <polygon
          key={o.id}
          class={`fp-block${highlight.has(o.id) ? " fp-hl" : ""}`}
          points={pts(o.polygon)}
        >
          <title>{o.id}</title>
        </polygon>
      ))}
    </g>
  );
}

function Labels({ floor }: { floor: PlanFloor }): JSX.Element {
  return (
    <g class="fp-labels">
      {floor.spaces.map((s) => {
        const [x, y] = centroid(s.polygon);
        return (
          <text key={s.id} x={x} y={y}>
            {s.label}
          </text>
        );
      })}
    </g>
  );
}

function Connections({
  floor,
  highlight,
}: {
  floor: PlanFloor;
  highlight: ReadonlySet<string>;
}): JSX.Element {
  return (
    <g>
      {floor.connections.map((c) => (
        <circle
          key={c.id}
          class={`fp-conn fp-conn--${c.kind}${highlight.has(c.id) ? " fp-hl" : ""}`}
          cx={c.at[0]}
          cy={c.at[1]}
          r={Math.max(0.2, Math.min(c.width / 2, 0.45))}
        >
          <title>{`${c.id} (${c.kind}, ${c.width} m): ${c.connects.join(" ↔ ")}`}</title>
        </circle>
      ))}
    </g>
  );
}

function Markers({ plan, floor, highlight }: FloorSvgProps): JSX.Element {
  const stops = plan.connectors.flatMap((c) =>
    c.stops.filter((s) => s.floor === floor.id).map((s) => ({ c, s })),
  );
  return (
    <g>
      {stops.map(({ c, s }) => (
        <rect
          key={c.id}
          class={`fp-stop${highlight.has(c.id) ? " fp-hl" : ""}`}
          x={s.at[0] - 0.5}
          y={s.at[1] - 0.5}
          width={1}
          height={1}
        >
          <title>{`${c.id}: ${c.name} (${c.kind}), floors ${c.stops.map((x) => x.floor).join(", ")}`}</title>
        </rect>
      ))}
      {plan.starts.map((s, i) =>
        s.floor === floor.id ? (
          <path
            key={`start-${i}`}
            class={`fp-start${highlight.has(`starts[${i}]`) ? " fp-hl" : ""}`}
            d={`M${s.at[0]} ${s.at[1] - 0.7} L${s.at[0] + 0.6} ${s.at[1] + 0.5} L${s.at[0] - 0.6} ${s.at[1] + 0.5}Z`}
          >
            <title>{`starts[${i}]${s.name ? `: ${s.name}` : ""}`}</title>
          </path>
        ) : null,
      )}
    </g>
  );
}

/** Top-down drawing of one floor in plan meters (y down), with highlighted elements. */
export function FloorSvg(props: FloorSvgProps): JSX.Element {
  const { floor, highlight } = props;
  const flashed = floor.spaces.find((s) => s.id === props.flash);
  return (
    <svg
      {...props.handlers}
      class="fp-svg"
      viewBox={props.viewBox}
      role="img"
      aria-label={`Plan of ${floor.label}`}
    >
      <Spaces floor={floor} highlight={highlight} />
      <g>
        {floor.walls.map((w) => (
          <polyline
            key={w.id}
            class={`fp-wall fp-wall--${w.kind}${highlight.has(w.id) ? " fp-hl" : ""}`}
            points={pts(w.points)}
            stroke-width={w.thicknessM ?? (w.kind === "exterior" ? 0.25 : 0.15)}
          >
            <title>{w.id}</title>
          </polyline>
        ))}
      </g>
      <Connections floor={floor} highlight={highlight} />
      <Markers {...props} />
      {flashed ? <polygon key={flashed.id} class="fp-flash" points={pts(flashed.polygon)} /> : null}
      <Labels floor={floor} />
    </svg>
  );
}
