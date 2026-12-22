import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import {
  blockFits,
  CABLE_SIZE,
  drawCable,
  type Levels,
  memoWords,
  slide,
  solveCables,
  solveCalendar,
  solveSlide,
  sumPairs,
  tilesSolved,
  TYPO_MISSES,
  typoIndices,
  type Cell,
  type Placement,
} from "../../workweek";
import { useSaved, type GameProps } from "./shared";

const at = (c: Cell, d: Cell): boolean => c[0] === d[0] && c[1] === d[1];

const CABLE_COLORS = ["#c62828", "#1565c0", "#2e7d32"];
const PORT_NAMES = ["A", "B", "C"];

/** Join the pairs of ports with cables that do not cross: drag, or tap cell by cell. */
export function CableConnect(props: GameProps<"cable-connect">): JSX.Element {
  const { pairs } = props.level;
  const [s, set] = useSaved(props, () => ({
    paths: pairs.map((): readonly Cell[] => []),
    pair: -1,
    helped: false,
  }));
  const latest = useRef(s);
  latest.current = s;
  const update = (
    paths: readonly (readonly Cell[])[],
    pair: number,
    helped = latest.current.helped,
  ): void => {
    latest.current = { paths: [...paths], pair, helped };
    set(latest.current);
    const whole = paths.every((p, i) => {
      const [a, b] = pairs[i] ?? [];
      const first = p[0];
      const last = p[p.length - 1];
      return (
        !!a &&
        !!b &&
        !!first &&
        !!last &&
        ((at(first, a) && at(last, b)) || (at(first, b) && at(last, a)))
      );
    });
    if (whole) props.done(paths);
  };
  useEffect(() => {
    if (!props.helped || s.helped) return;
    const solution = solveCables(pairs) ?? [];
    const laid = solution.slice(0, 2);
    const paths = s.paths.map(
      (p, i) => laid[i] ?? (p.some((c) => laid.flat().some((d) => at(c, d))) ? [] : p),
    );
    update(paths, 2, true);
  }, [props.helped]);

  const touch = (c: Cell, start: boolean): void => {
    const next = drawCable(pairs, latest.current, c, start);
    update(next.paths, next.pair);
  };
  return (
    <CableBoard
      pairs={pairs}
      paths={s.paths}
      touch={touch}
      tip={() => {
        const path = latest.current.paths[latest.current.pair] ?? [];
        return path[path.length - 1];
      }}
    />
  );
}

/** The grid of Cable Connect: turns drags and taps into the cells reached. */
function CableBoard(props: {
  readonly pairs: Levels["cable-connect"]["pairs"];
  readonly paths: readonly (readonly Cell[])[];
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
    <div
      class="mg__grid mg__cables"
      style={{ "--mg-columns": CABLE_SIZE, "--mg-rows": CABLE_SIZE }}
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
      {Array.from({ length: CABLE_SIZE * CABLE_SIZE }, (_, i) => {
        const c: Cell = [Math.floor(i / CABLE_SIZE), i % CABLE_SIZE];
        const port = portOf(c);
        const cable = paths.findIndex((p) => p.some((d) => at(d, c)));
        const color = CABLE_COLORS[port >= 0 ? port : cable];
        return (
          <button
            key={i}
            type="button"
            class={`mg__cell${port >= 0 ? " is-port" : ""}${cable >= 0 ? " is-cable" : ""}`}
            style={color ? { "--mg-color": color } : {}}
            data-cell={`${String(c[0])},${String(c[1])}`}
            aria-label={`Row ${String(c[0] + 1)}, column ${String(c[1] + 1)}${port >= 0 ? `, port ${PORT_NAMES[port] ?? ""}` : ""}`}
            // Keyboard activation has no pointer position.
            onClick={(e) => {
              if (e.detail === 0) touch(c, true);
            }}
          >
            {port >= 0 ? PORT_NAMES[port] : ""}
          </button>
        );
      })}
    </div>
  );
}

/** Three rounds: pick the two cells that add up to the target. */
export function SpreadsheetSum(props: GameProps<"spreadsheet-sum">): JSX.Element {
  const { rounds } = props.level;
  const [s, set] = useSaved(props, () => ({ picks: [] as number[][], sel: [] as number[] }));
  const round = rounds[s.picks.length];
  if (!round) return <></>;
  const right = new Set(sumPairs(round).flat());
  const pick = (i: number): void => {
    const sel = s.sel.includes(i) ? s.sel.filter((j) => j !== i) : [...s.sel, i];
    if (sel.length < 2) {
      set({ ...s, sel });
      return;
    }
    const picks = [...s.picks, sel];
    set({ picks, sel: [] });
    if (picks.length === rounds.length) props.done(picks);
  };
  return (
    <>
      <p class="mg__count">
        Round {s.picks.length + 1} of {rounds.length}
      </p>
      <p class="mg__target">
        Target: <strong>{round.target}</strong>
      </p>
      <div class="mg__sheet">
        {round.cells.map((v, i) => (
          <button
            key={`${String(s.picks.length)}-${String(i)}`}
            type="button"
            class={`computer__button mg__big${s.sel.includes(i) ? " is-picked" : ""}`}
            aria-pressed={s.sel.includes(i)}
            disabled={props.helped && !right.has(i)}
            onClick={() => {
              pick(i);
            }}
          >
            {v}
          </button>
        ))}
      </div>
    </>
  );
}

/** A 3×3 slide puzzle: tap a sheet next to the gap. */
export function CopierJam(props: GameProps<"copier-jam">): JSX.Element {
  const { level } = props;
  const [s, set] = useSaved(props, () => ({ moves: [] as number[], helped: false }));
  const tiles = s.moves.reduce((t, m) => slide(t, m), [...level.tiles]);
  const finish = (moves: number[], helped: boolean): void => {
    set({ moves, helped });
    if (tilesSolved(moves.reduce((t, m) => slide(t, m), [...level.tiles]))) props.done(moves);
  };
  useEffect(() => {
    if (!props.helped || s.helped) return;
    const rest = solveSlide(tiles) ?? [];
    finish([...s.moves, ...rest.slice(0, -2)], true);
  }, [props.helped]);
  return (
    <>
      <div class="mg__grid" style={{ "--mg-columns": 3, "--mg-rows": 3 }}>
        {tiles.map((v, i) => (
          <button
            key={i}
            type="button"
            class={`mg__cell mg__tile${v === 0 ? " is-gap" : ""}`}
            aria-label={v === 0 ? "Gap" : `Sheet ${String(v)}`}
            onClick={() => {
              if (slide(tiles, i).join() !== tiles.join()) finish([...s.moves, i], s.helped);
            }}
          >
            {v === 0 ? "" : v}
          </button>
        ))}
      </div>
      <button
        type="button"
        class="computer__button"
        onClick={() => {
          props.done(s.moves);
        }}
      >
        Give up
      </button>
    </>
  );
}

/** Click the three typos in a memo; three wrong clicks end it. */
export function SpotTheTypo(props: GameProps<"spot-the-typo">): JSX.Element {
  const { level } = props;
  const [s, set] = useSaved(props, () => ({ clicks: [] as number[] }));
  const typos = typoIndices(level);
  const found = s.clicks.filter((i) => typos.includes(i));
  const misses = s.clicks.length - found.length;
  const hinted = props.helped ? typos.slice(0, 2) : [];
  const click = (i: number): void => {
    if (s.clicks.includes(i)) return;
    const clicks = [...s.clicks, i];
    set({ clicks });
    const good = clicks.filter((j) => typos.includes(j)).length;
    if (good === typos.length || clicks.length - good >= TYPO_MISSES) props.done(clicks);
  };
  return (
    <>
      <p class="mg__count">
        Found {found.length} of {typos.length} · wrong clicks left {TYPO_MISSES - misses}
      </p>
      <p class="mg__memo">
        {memoWords(level.memo).map((w, i) => {
          const mark = s.clicks.includes(i)
            ? typos.includes(i)
              ? " is-right"
              : " is-wrong"
            : hinted.includes(i)
              ? " is-hint"
              : "";
          return (
            <button
              key={i}
              type="button"
              class={`mg__word${mark}`}
              onClick={() => {
                click(i);
              }}
            >
              {w}
            </button>
          );
        })}
      </p>
    </>
  );
}

const BLOCK_COLORS = ["#c62828", "#1565c0", "#2e7d32", "#6a1b9a"];

/** The meetings still to place, each drawn in its shape. */
function BlockTray(props: {
  readonly level: Levels["calendar-tetris"];
  readonly placed: readonly Placement[];
  readonly pick: number;
  readonly onPick: (block: number) => void;
  readonly onGiveUp: () => void;
}): JSX.Element {
  return (
    <div class="mg__blocks">
      {props.level.blocks.map((b, i) => {
        const wide = Math.max(...b.cells.map(([, c]) => c)) + 1;
        const tall = Math.max(...b.cells.map(([r]) => r)) + 1;
        return (
          <button
            key={i}
            type="button"
            class={`computer__button mg__block${props.pick === i ? " is-picked" : ""}`}
            aria-pressed={props.pick === i}
            disabled={props.placed.some((p) => p.block === i)}
            onClick={() => {
              props.onPick(i);
            }}
          >
            <span class="mg__shape" style={{ "--mg-columns": wide, "--mg-rows": tall }}>
              {b.cells.map(([r, c]) => (
                <i
                  key={`${String(r)},${String(c)}`}
                  style={{ gridRow: r + 1, gridColumn: c + 1, background: BLOCK_COLORS[i] }}
                />
              ))}
            </span>
            {i + 1}. {b.label}
          </button>
        );
      })}
      <button type="button" class="computer__button" onClick={props.onGiveUp}>
        Give up
      </button>
    </div>
  );
}

/** Fit every meeting block into the day grid: pick a meeting, then tap where it starts. */
export function CalendarTetris(props: GameProps<"calendar-tetris">): JSX.Element {
  const { level } = props;
  const [s, set] = useSaved(props, () => ({
    placed: [] as Placement[],
    pick: 0,
    helped: false,
  }));
  const place = (placed: Placement[], helped: boolean): void => {
    const open = level.blocks.findIndex((_, i) => !placed.some((p) => p.block === i));
    set({ placed, pick: open, helped });
    if (open === -1) props.done(placed);
  };
  useEffect(() => {
    if (!props.helped || s.helped) return;
    place((solveCalendar(level) ?? []).slice(0, -1), true);
  }, [props.helped]);
  const coveredBy = (row: number, column: number): number | undefined =>
    s.placed.find((p) =>
      level.blocks[p.block]?.cells.some(([r, c]) => p.row + r === row && p.column + c === column),
    )?.block;
  const tap = (row: number, column: number): void => {
    const there = coveredBy(row, column);
    if (there !== undefined) {
      set({ ...s, placed: s.placed.filter((p) => p.block !== there), pick: there });
      return;
    }
    // The tapped cell takes the block's first cell (top row, leftmost).
    const [first] = [...(level.blocks[s.pick]?.cells ?? [])].sort(
      (a, b) => a[0] - b[0] || a[1] - b[1],
    );
    if (!first) return;
    const next = { block: s.pick, row: row - first[0], column: column - first[1] };
    if (blockFits(level, s.placed, next)) place([...s.placed, next], s.helped);
  };
  return (
    <div class="mg__calendar">
      <div class="mg__grid" style={{ "--mg-columns": level.columns, "--mg-rows": level.rows }}>
        {Array.from({ length: level.rows * level.columns }, (_, i) => {
          const row = Math.floor(i / level.columns);
          const column = i % level.columns;
          const busy = level.busy.some((c) => at(c, [row, column]));
          const block = coveredBy(row, column);
          const color = block === undefined ? undefined : BLOCK_COLORS[block];
          return (
            <button
              key={i}
              type="button"
              class={`mg__cell${busy ? " is-busy" : ""}${color ? " is-block" : ""}`}
              style={color ? { "--mg-color": color } : {}}
              disabled={busy}
              data-cell={`${String(row)},${String(column)}`}
              aria-label={`Row ${String(row + 1)}, column ${String(column + 1)}`}
              onClick={() => {
                tap(row, column);
              }}
            >
              {block === undefined ? (busy ? "✕" : "") : block + 1}
            </button>
          );
        })}
      </div>
      <BlockTray
        level={level}
        placed={s.placed}
        pick={s.pick}
        onPick={(pick) => {
          set({ ...s, pick });
        }}
        onGiveUp={() => {
          props.done(s.placed);
        }}
      />
    </div>
  );
}
