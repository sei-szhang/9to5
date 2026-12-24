import type { JSX } from "preact";
import { useEffect, useMemo, useRef } from "preact/hooks";
import { cableSize, drawCable, isCable, type Cell, type Levels, solveCables } from "../../workweek";
import { useGameSound } from "../sound/context";
import { useHelpUseless, useSaved, useTimeUp, type GameProps } from "./shared";

const at = (c: Cell, d: Cell): boolean => c[0] === d[0] && c[1] === d[1];
const same = (a: readonly Cell[], b: readonly Cell[]): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const CABLE_COLORS = ["#c62828", "#1565c0", "#2e7d32", "#6a1b9a", "#e65100", "#00838f"];
const PORT_NAMES = ["A", "B", "C", "D", "E", "F"];

/** Join the pairs of ports with cables that do not cross: drag, or tap cell by cell. */
export function CableConnect(props: GameProps<"cable-connect">): JSX.Element {
  const { pairs } = props.level;
  const [s, set] = useSaved(props, () => ({
    paths: pairs.map((): readonly Cell[] => []),
    pair: -1,
    helped: false,
    sent: false,
  }));
  const play = useGameSound();
  const latest = useRef(s);
  latest.current = s;
  const update = (
    paths: readonly (readonly Cell[])[],
    pair: number,
    helped = latest.current.helped,
  ): void => {
    latest.current = { ...latest.current, paths: [...paths], pair, helped };
    set(latest.current);
  };
  useEffect(() => {
    if (!props.helped || s.helped) return;
    const laid = solution.slice(0, -1);
    const paths = s.paths.map(
      (p, i) => laid[i] ?? (p.some((c) => laid.flat().some((d) => at(c, d))) ? [] : p),
    );
    update(paths, pairs.length - 1, true);
  }, [props.helped]);

  const touch = (c: Cell, start: boolean): void => {
    if (props.over || latest.current.sent) return;
    const before = latest.current.paths;
    const next = drawCable(pairs, latest.current, c, start, props.level.walls);
    const done = (paths: readonly (readonly Cell[])[]): number =>
      pairs.filter((p, i) => isCable(paths[i] ?? [], p, props.level)).length;
    const path = next.paths[next.pair] ?? [];
    // A plug as a pair joins; else a tick that climbs as the cable grows.
    if (done(next.paths) > done(before)) play("plug");
    else if (JSON.stringify(next.paths) !== JSON.stringify(before))
      play("tick", 1 + Math.min(path.length, 12) * 0.04);
    update(next.paths, next.pair);
  };
  const joined = pairs.map((pair, i) => isCable(s.paths[i] ?? [], pair, props.level));
  // Help lays every cable of the solution but the last.
  const solution = useMemo(() => solveCables(props.level) ?? [], [props.level]);
  useHelpUseless(solution.slice(0, -1).every((p, i) => same(p, s.paths[i] ?? [])));
  const submit = (): void => {
    latest.current = { ...latest.current, sent: true };
    set(latest.current);
    props.done(latest.current.paths);
  };
  useTimeUp(props.timeUp, props.over || s.sent, submit);
  const count = joined.filter(Boolean).length;
  return (
    <>
      <p class="mg__count" aria-live="polite">
        Joined {count} of {pairs.length}
        {count === pairs.length && !s.sent && !props.over ? " · ready to submit" : ""}
      </p>
      <CableBoard
        pairs={pairs}
        size={cableSize(props.level)}
        walls={props.level.walls ?? []}
        paths={s.paths}
        joined={joined}
        touch={touch}
        tip={() => {
          const path = latest.current.paths[latest.current.pair] ?? [];
          return path[path.length - 1];
        }}
      />
      {s.sent || props.over ? null : (
        <button
          type="button"
          class={`computer__button ui-button--go mg__big mg__submit${count === pairs.length ? " is-ready" : ""}`}
          disabled={count === 0}
          onClick={submit}
        >
          Submit
        </button>
      )}
    </>
  );
}

/** The cables as lines over the grid; a joined pair's is thicker. */
function CableWires(props: {
  readonly size: number;
  readonly paths: readonly (readonly Cell[])[];
  readonly joined: readonly boolean[];
}): JSX.Element {
  return (
    <svg
      class="mg__wires"
      viewBox={`0 0 ${String(props.size)} ${String(props.size)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {props.paths.map((path, i) => (
        <polyline
          key={i}
          class={props.joined[i] ? "is-joined" : ""}
          stroke={CABLE_COLORS[i]}
          points={path.map(([r, c]) => `${String(c + 0.5)},${String(r + 0.5)}`).join(" ")}
        />
      ))}
    </svg>
  );
}

/** The grid of Cable Connect: turns drags and taps into the cells reached. */
function CableBoard(props: {
  readonly pairs: Levels["cable-connect"]["pairs"];
  readonly size: number;
  readonly walls: readonly Cell[];
  readonly paths: readonly (readonly Cell[])[];
  /** For each pair, whether its cable reaches both ports. */
  readonly joined: readonly boolean[];
  readonly touch: (cell: Cell, start: boolean) => void;
  /** The end of the cable being drawn. */
  readonly tip: () => Cell | undefined;
}): JSX.Element {
  const { pairs, paths, touch } = props;
  const dragging = useRef(false);
  const portOf = (c: Cell): number => pairs.findIndex((p) => p.some((e) => at(e, c)));
  const cellAt = (e: PointerEvent): Cell | undefined => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
    const [r, c] = (el?.dataset.cell ?? "").split(",").map(Number);
    return r === undefined || c === undefined ? undefined : [r, c];
  };
  return (
    <div class="mg__board">
      <div
        class="mg__grid mg__cables"
        style={{ "--mg-columns": props.size, "--mg-rows": props.size }}
        onPointerDown={(e) => {
          const c = cellAt(e);
          if (!c) return;
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          touch(c, true);
        }}
        onPointerMove={(e) => {
          const c = dragging.current ? cellAt(e) : undefined;
          const last = props.tip();
          if (c && (!last || !at(last, c))) touch(c, false);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        {Array.from({ length: props.size * props.size }, (_, i) => {
          const c: Cell = [Math.floor(i / props.size), i % props.size];
          const wall = props.walls.some((w) => at(w, c));
          const port = portOf(c);
          const cable = paths.findIndex((p) => p.some((d) => at(d, c)));
          const color = CABLE_COLORS[port >= 0 ? port : cable];
          return (
            <button
              key={i}
              type="button"
              class={`mg__cell${port >= 0 ? " is-port" : ""}${cable >= 0 ? " is-cable" : ""}${wall ? " is-busy" : ""}`}
              disabled={wall}
              style={color ? { "--mg-color": color } : {}}
              data-cell={`${String(c[0])},${String(c[1])}`}
              aria-label={`Row ${String(c[0] + 1)}, column ${String(c[1] + 1)}${port >= 0 ? `, port ${PORT_NAMES[port] ?? ""}` : ""}${wall ? ", blocked" : ""}`}
              // Keyboard activation has no pointer position.
              onClick={(e) => {
                if (e.detail === 0) touch(c, true);
              }}
            >
              {port >= 0 ? (
                <span>{`${PORT_NAMES[port] ?? ""}${props.joined[port] ? " ✓" : ""}`}</span>
              ) : wall ? (
                "✕"
              ) : null}
            </button>
          );
        })}
      </div>
      <CableWires size={props.size} paths={paths} joined={props.joined} />
    </div>
  );
}
