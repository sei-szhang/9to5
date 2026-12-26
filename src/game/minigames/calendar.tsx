import type { JSX } from "preact";
import { useEffect, useRef, useState, useMemo } from "preact/hooks";
import { blockFits, solveCalendar, type Cell, type Levels, type Placement } from "../../workweek";
import { useGameSound } from "../sound/context";
import { useSaved, useTimeUp, type GameProps, useHelpUseless } from "./shared";

const BLOCK_COLORS = [
  "#c62828",
  "#1565c0",
  "#2e7d32",
  "#6a1b9a",
  "#e65100",
  "#00838f",
  "#5d4037",
  "#37474f",
];
/** Pixels a pointer travels before a press becomes a drag. */
const DRAG_START = 6;

type Level = Levels["calendar-tetris"];

/** Pixels between the cells of the day, as minigames.css sets them. */
const DAY_GAP = 3;

/** A meeting's shape as small squares. */
function Shape(props: { readonly level: Level; readonly block: number }): JSX.Element {
  const cells = props.level.blocks[props.block]?.cells ?? [];
  const wide = Math.max(...cells.map(([, c]) => c)) + 1;
  const tall = Math.max(...cells.map(([r]) => r)) + 1;
  return (
    <span class="mg__shape" style={{ "--mg-columns": wide, "--mg-rows": tall }}>
      {cells.map(([r, c]) => (
        <i
          key={`${String(r)},${String(c)}`}
          style={{ gridRow: r + 1, gridColumn: c + 1, background: BLOCK_COLORS[props.block] }}
        />
      ))}
    </span>
  );
}

/** A meeting under the pointer. */
interface Drag {
  readonly block: number;
  /** The cell of the block that is held. */
  readonly grab: Cell;
  readonly fromGrid: boolean;
  readonly startX: number;
  readonly startY: number;
  readonly moved: boolean;
  /** Where the pointer is, in the game's own pixels. */
  readonly x: number;
  readonly y: number;
  /** The side of a cell of the day, which the dragged meeting is drawn in. */
  readonly size: number;
  /** Where the block would start; undefined off the grid. */
  readonly over: Cell | undefined;
}

const coveredBy = (
  level: Level,
  placed: readonly Placement[],
  [row, column]: Cell,
): number | undefined =>
  placed.find((p) =>
    level.blocks[p.block]?.cells.some(([r, c]) => p.row + r === row && p.column + c === column),
  )?.block;

/** The cell of the block nearest its middle: where a dragged block is held. */
const middleCell = (level: Level, block: number): Cell => {
  const cells = level.blocks[block]?.cells ?? [];
  const mean = (axis: 0 | 1): number => cells.reduce((s, c) => s + c[axis], 0) / cells.length;
  const [row, column] = [mean(0), mean(1)];
  const far = ([r, c]: Cell): number => (r - row) ** 2 + (c - column) ** 2;
  return [...cells].sort((a, b) => far(a) - far(b))[0] ?? [0, 0];
};

/** The block's first cell: top row, leftmost. */
const firstCell = (level: Level, block: number): Cell =>
  [...(level.blocks[block]?.cells ?? [])].sort((a, b) => a[0] - b[0] || a[1] - b[1])[0] ?? [0, 0];

const cellUnder = (e: PointerEvent): Cell | undefined => {
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
  const [r, c] = (el?.dataset.cell ?? "").split(",").map(Number);
  return r === undefined || c === undefined ? undefined : [r, c];
};

/** Turns presses on meetings into drags: `drop` gets the drag when a moved one ends. */
function useBlockDrag(drop: (drag: Drag) => void): {
  readonly drag: Drag | undefined;
  readonly start: (e: PointerEvent, block: number, grab: Cell, fromGrid: boolean) => void;
  /** True once after a drag, so that the click that follows it does nothing. */
  readonly swallowClick: () => boolean;
  readonly handlers: {
    readonly onPointerMove: (e: PointerEvent & { currentTarget: HTMLElement }) => void;
    readonly onPointerUp: () => void;
    readonly onPointerCancel: () => void;
  };
} {
  const [drag, setDrag] = useState<Drag | undefined>();
  const latest = useRef<Drag | undefined>(undefined);
  const dragged = useRef(false);
  const update = (next: Drag | undefined): void => {
    latest.current = next;
    setDrag(next);
  };
  return {
    drag: drag?.moved ? drag : undefined,
    start: (e, block, grab, fromGrid) => {
      dragged.current = false;
      const { clientX: startX, clientY: startY } = e;
      const at = { x: 0, y: 0, size: 0, over: undefined };
      update({ block, grab, fromGrid, startX, startY, moved: false, ...at });
    },
    swallowClick: () => {
      const was = dragged.current;
      dragged.current = false;
      return was;
    },
    handlers: {
      onPointerMove: (e) => {
        const d = latest.current;
        if (!d) return;
        const moved =
          d.moved || Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > DRAG_START;
        if (!moved) return;
        const box = e.currentTarget;
        if (!d.moved) box.setPointerCapture(e.pointerId);
        const rect = box.getBoundingClientRect();
        // Under the UI scale's zoom, client pixels are not the element's own pixels.
        const scale = rect.width > 0 ? box.clientWidth / rect.width : 1;
        const cell = cellUnder(e);
        dragged.current = true;
        update({
          ...d,
          moved,
          x: (e.clientX - rect.left) * scale,
          y: (e.clientY - rect.top) * scale,
          size: box.querySelector<HTMLElement>("[data-cell]")?.offsetWidth ?? 0,
          over: cell ? [cell[0] - d.grab[0], cell[1] - d.grab[1]] : undefined,
        });
      },
      onPointerUp: () => {
        const d = latest.current;
        update(undefined);
        if (d?.moved) drop(d);
      },
      onPointerCancel: () => {
        update(undefined);
      },
    },
  };
}

/** The day grid, with the meetings placed and where a dragged one would land. */
function DayGrid(props: {
  readonly level: Level;
  readonly placed: readonly Placement[];
  readonly drag: Drag | undefined;
  readonly fits: boolean;
  readonly onPress: (e: PointerEvent, cell: Cell) => void;
  readonly onTap: (cell: Cell) => void;
}): JSX.Element {
  const { level, placed, drag } = props;
  const ghost = new Set(
    drag?.over
      ? (level.blocks[drag.block]?.cells ?? []).map(
          ([r, c]) => `${String((drag.over?.[0] ?? 0) + r)},${String((drag.over?.[1] ?? 0) + c)}`,
        )
      : [],
  );
  return (
    <div
      class="mg__grid mg__day"
      style={{ "--mg-columns": level.columns, "--mg-rows": level.rows }}
    >
      {Array.from({ length: level.rows * level.columns }, (_, i) => {
        const cell: Cell = [Math.floor(i / level.columns), i % level.columns];
        const key = `${String(cell[0])},${String(cell[1])}`;
        const busy = level.busy.some(([r, c]) => r === cell[0] && c === cell[1]);
        const covering = coveredBy(level, placed, cell);
        const block = covering === drag?.block ? undefined : covering;
        const color = block === undefined ? undefined : BLOCK_COLORS[block];
        const lands = ghost.has(key) ? (props.fits ? " is-fit" : " is-clash") : "";
        return (
          <button
            key={i}
            type="button"
            class={`mg__cell${busy ? " is-busy" : ""}${color ? " is-block" : ""}${lands}`}
            style={color ? { "--mg-color": color } : {}}
            disabled={busy}
            data-cell={key}
            aria-label={`Row ${String(cell[0] + 1)}, column ${String(cell[1] + 1)}`}
            onPointerDown={(e) => {
              props.onPress(e, cell);
            }}
            onClick={() => {
              props.onTap(cell);
            }}
          >
            {block === undefined && busy ? "✕" : ""}
          </button>
        );
      })}
    </div>
  );
}

/** The meetings still to place, each drawn in its shape, to drag or pick. */
function BlockList(props: {
  readonly level: Level;
  readonly placed: readonly Placement[];
  readonly pick: number;
  readonly dragged: number | undefined;
  readonly over: boolean;
  readonly onPress: (e: PointerEvent, block: number) => void;
  readonly onPick: (block: number) => void;
}): JSX.Element {
  return (
    <div class="mg__blocks">
      {props.level.blocks.map((b, i) => (
        <button
          key={i}
          type="button"
          class={`computer__button mg__block${props.pick === i ? " is-picked" : ""}${props.dragged === i ? " is-dragged" : ""}`}
          aria-pressed={props.pick === i}
          disabled={props.placed.some((p) => p.block === i)}
          onPointerDown={(e) => {
            if (!props.over) props.onPress(e, i);
          }}
          onClick={() => {
            props.onPick(i);
          }}
        >
          <Shape level={props.level} block={i} />
          {b.label}
        </button>
      ))}
    </div>
  );
}

/** What Calendar Tetris keeps while its window is closed. */
interface Calendar {
  readonly placed: Placement[];
  readonly pick: number;
  readonly helped: boolean;
}

/** What the player's hands do on the calendar: drag a meeting, tap a cell, take one back. */
function useBlockMoves(
  props: GameProps<"calendar-tetris">,
  s: Calendar,
  set: (next: Calendar) => void,
  place: (placed: Placement[], helped: boolean) => void,
) {
  const { level, over } = props;
  const play = useGameSound();
  const without = (block: number): Placement[] => s.placed.filter((p) => p.block !== block);
  const at = (block: number, [row, column]: Cell): Placement => ({ block, row, column });
  const { drag, start, swallowClick, handlers } = useBlockDrag((d) => {
    const others = without(d.block);
    if (d.over && blockFits(level, others, at(d.block, d.over)))
      place([...others, at(d.block, d.over)], s.helped);
    // A placed meeting dragged off the day goes back to the list.
    else if (!d.over && d.fromGrid) {
      play("tap", 0.8);
      set({ ...s, placed: others, pick: d.block });
    } else play("thud");
  });
  const tap = (cell: Cell): void => {
    if (swallowClick() || over) return;
    const there = coveredBy(level, s.placed, cell);
    if (there !== undefined) {
      play("tap", 0.8);
      set({ ...s, placed: without(there), pick: there });
      return;
    }
    // The tapped cell takes the block's first cell.
    const [r, c] = firstCell(level, s.pick);
    const next = at(s.pick, [cell[0] - r, cell[1] - c]);
    if (level.blocks[s.pick] && blockFits(level, s.placed, next))
      place([...s.placed, next], s.helped);
    else if (level.blocks[s.pick]) play("thud");
  };
  const press = (e: PointerEvent, cell: Cell): void => {
    const block = coveredBy(level, s.placed, cell);
    if (block !== undefined && !over) start(e, block, middleCell(level, block), true);
  };
  return { without, at, drag, start, swallowClick, handlers, tap, press };
}

/**
 * Fit every meeting block into the day grid: drag each one onto the day, or pick it and tap where
 * it starts. A placed meeting can be dragged elsewhere, or tapped to take it back.
 */
export function CalendarTetris(props: GameProps<"calendar-tetris">): JSX.Element {
  const { level, over } = props;
  const [s, set] = useSaved<Calendar>(props, () => ({
    placed: [] as Placement[],
    pick: 0,
    helped: false,
  }));
  const play = useGameSound();
  const place = (placed: Placement[], helped: boolean): void => {
    const open = level.blocks.findIndex((_, i) => !placed.some((p) => p.block === i));
    play("snap");
    set({ placed, pick: open, helped });
    if (open === -1) props.done(placed);
  };
  // Help places every meeting of the solution but the last.
  const given = useMemo(() => (solveCalendar(level) ?? []).slice(0, -1), [level]);
  useHelpUseless(
    given.every((g) =>
      s.placed.some((p) => p.block === g.block && p.row === g.row && p.column === g.column),
    ),
  );
  useEffect(() => {
    if (!props.helped || s.helped) return;
    place(given, true);
  }, [props.helped]);
  useTimeUp(props.timeUp, over, () => {
    props.done(s.placed);
  });
  const { without, at, drag, start, swallowClick, handlers, tap, press } = useBlockMoves(
    props,
    s,
    set,
    place,
  );
  const fits = !!drag?.over && blockFits(level, without(drag.block), at(drag.block, drag.over));
  return (
    <div class="mg__calendar" {...handlers}>
      <DayGrid
        level={level}
        placed={s.placed}
        drag={drag}
        fits={fits}
        onPress={press}
        onTap={tap}
      />
      <BlockList
        level={level}
        placed={s.placed}
        pick={over ? -1 : s.pick}
        dragged={drag?.block}
        over={over}
        onPress={(e, i) => {
          start(e, i, middleCell(level, i), false);
        }}
        onPick={(pick) => {
          if (swallowClick()) return;
          play("tap");
          set({ ...s, pick });
        }}
      />
      {drag ? (
        <div
          class="mg__drag"
          style={{
            "--mg-cell": `${String(drag.size)}px`,
            // The cell held sits under the pointer.
            left: `${String(drag.x - drag.grab[1] * (drag.size + DAY_GAP) - drag.size / 2)}px`,
            top: `${String(drag.y - drag.grab[0] * (drag.size + DAY_GAP) - drag.size / 2)}px`,
          }}
        >
          <Shape level={level} block={drag.block} />
        </div>
      ) : null}
    </div>
  );
}
