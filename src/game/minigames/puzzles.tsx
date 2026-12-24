import type { JSX } from "preact";
import { useEffect, useState, useMemo } from "preact/hooks";
import { memoWords, slide, solveSlide, sumChoices, tilesSolved, typoIndices } from "../../workweek";
import { useGameSound } from "../sound/context";
import { useSaved, useTimeUp, type GameProps, useHelpUseless } from "./shared";

/** Milliseconds a finished round of Spreadsheet Sum stays up before the next. */
const ROUND_FLASH_MS = 900;

/** A few rounds: pick the cells that add up to the target. */
export function SpreadsheetSum(props: GameProps<"spreadsheet-sum">): JSX.Element {
  const { rounds, pick: count = 2 } = props.level;
  const [s, set] = useSaved(props, () => ({ picks: [] as number[][], sel: [] as number[] }));
  const [flash, setFlash] = useState(false);
  const play = useGameSound();
  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => {
      setFlash(false);
    }, ROUND_FLASH_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [flash]);
  // A round just answered (and the last one, once the game ends) stays up, marked.
  const answered = flash || s.picks.length >= rounds.length;
  const index = answered ? s.picks.length - 1 : s.picks.length;
  useTimeUp(props.timeUp, props.over, () => {
    props.done(s.picks);
  });
  const round = rounds[index] ?? rounds[0];
  if (!round) return <></>;
  const right = sumChoices(round, count).flat();
  const chosen = answered ? (s.picks[index] ?? []) : s.sel;
  const total = chosen.reduce((sum, i) => sum + (round.cells[i] ?? 0), 0);
  const good = chosen.every((i) => right.includes(i));
  const mark = (i: number): string => {
    if (!answered) return chosen.includes(i) ? " is-picked" : "";
    if (chosen.includes(i)) return good ? " is-right" : " is-wrong";
    return !good && right.includes(i) ? " is-answer" : "";
  };
  const pick = (i: number): void => {
    if (answered || props.over) return;
    const sel = s.sel.includes(i) ? s.sel.filter((j) => j !== i) : [...s.sel, i];
    if (sel.length < count) {
      // Each number picked sounds a little higher than the one before.
      play("tap", s.sel.includes(i) ? 0.8 : 1 + (sel.length - 1) * 0.12);
      set({ ...s, sel });
      return;
    }
    const picks = [...s.picks, sel];
    set({ picks, sel: [] });
    // The last round ends the game, which has a sound of its own.
    const last = picks.length === rounds.length;
    play(last ? "tap" : good && right.includes(i) ? "good" : "bad", last ? 1.25 : 1);
    if (last) props.done(picks);
    else setFlash(true);
  };
  const values = chosen.map((i) => String(round.cells[i] ?? 0));
  return (
    <>
      <p class="mg__count">
        Round {index + 1} of {rounds.length}
      </p>
      <p class="mg__target">
        Target: <strong>{round.target}</strong>
      </p>
      <p class={`mg__sum${answered ? (good ? " is-good" : " is-bad") : ""}`} aria-live="polite">
        {answered
          ? `${values.join(" + ")} = ${String(total)} ${good ? "✓" : "✗"}`
          : `${Array.from({ length: count }, (_, i) => values[i] ?? "?").join(" + ")} = ${String(round.target)}`}
      </p>
      <div class="mg__sheet" style={{ "--mg-columns": round.cells.length % 3 === 0 ? 3 : 4 }}>
        {round.cells.map((v, i) => (
          <button
            key={`${String(index)}-${String(i)}`}
            type="button"
            class={`computer__button ui-button--control mg__big${mark(i)}`}
            aria-pressed={chosen.includes(i)}
            disabled={props.helped && !right.includes(i)}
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
  // The sheet last tapped that could not move, and how many such taps there were.
  const [stuck, setStuck] = useState({ sheet: 0, times: 0 });
  const play = useGameSound();
  const tiles = s.moves.reduce((t, m) => slide(t, m), [...level.tiles]);
  const finish = (moves: number[], helped: boolean): void => {
    set({ moves, helped });
    if (tilesSolved(moves.reduce((t, m) => slide(t, m), [...level.tiles]))) props.done(moves);
  };
  // Help leaves the last two moves to the player.
  const state = tiles.join();
  useHelpUseless(useMemo(() => (solveSlide(tiles) ?? []).length <= 2, [state]));
  useEffect(() => {
    if (!props.helped || s.helped) return;
    const rest = solveSlide(tiles) ?? [];
    finish([...s.moves, ...rest.slice(0, -2)], true);
  }, [props.helped]);
  useTimeUp(props.timeUp, props.over, () => {
    props.done(s.moves);
  });
  const movable = (i: number): boolean => slide(tiles, i).join() !== tiles.join();
  const place = (i: number): { left: string; top: string } => ({
    left: `${String((i % 3) * (100 / 3))}%`,
    top: `${String(Math.floor(i / 3) * (100 / 3))}%`,
  });
  return (
    <>
      <p class="mg__count">
        Moves {s.moves.length} · in place {tiles.filter((v, i) => v === i + 1).length} of 8
      </p>
      <div class="mg__jam">
        <div class="mg__slot mg__gap" aria-label="Gap" style={place(tiles.indexOf(0))} />
        {/* One element per sheet, in a fixed order, so that a move slides. */}
        {[1, 2, 3, 4, 5, 6, 7, 8].map((v) => {
          const i = tiles.indexOf(v);
          const can = movable(i) && !props.over;
          const nope = stuck.sheet === v ? ` is-nope${String(stuck.times % 2)}` : "";
          return (
            <button
              key={v}
              type="button"
              class={`mg__slot mg__sheet-tile${can ? " is-movable" : ""}${i === v - 1 ? " is-home" : ""}${nope}`}
              style={place(i)}
              aria-label={`Sheet ${String(v)}`}
              onClick={() => {
                if (props.over) return;
                if (!can) {
                  play("thud");
                  setStuck({ sheet: v, times: stuck.times + 1 });
                  return;
                }
                // A sheet that lands in its place sounds higher.
                play("swish", slide(tiles, i).indexOf(v) === v - 1 ? 1.35 : 1);
                setStuck({ sheet: 0, times: stuck.times });
                finish([...s.moves, i], s.helped);
              }}
            >
              <span>{v}</span>
            </button>
          );
        })}
      </div>
      {props.over ? null : (
        <button
          type="button"
          class="computer__button ui-button--go mg__big mg__submit"
          onClick={() => {
            props.done(s.moves);
          }}
        >
          Submit
        </button>
      )}
    </>
  );
}

/** Mark the typos in a memo, then submit. */
export function SpotTheTypo(props: GameProps<"spot-the-typo">): JSX.Element {
  const { level } = props;
  const [s, set] = useSaved(props, () => ({ marks: [] as number[], sent: false }));
  const typos = typoIndices(level);
  const play = useGameSound();
  const hinted = props.helped ? typos.slice(0, -1) : [];
  useHelpUseless(typos.slice(0, -1).every((i) => s.marks.includes(i)));
  const shown = s.sent || props.over;
  const submit = (): void => {
    set({ ...s, sent: true });
    props.done(s.marks);
  };
  useTimeUp(props.timeUp, shown, submit);
  const toggle = (i: number): void => {
    if (shown) return;
    const marks = s.marks.includes(i)
      ? s.marks.filter((j) => j !== i)
      : s.marks.length < typos.length
        ? [...s.marks, i]
        : s.marks;
    if (marks.length > s.marks.length) play("scribble");
    else if (marks.length < s.marks.length) play("tap", 0.8);
    else play("thud");
    set({ ...s, marks });
  };
  const state = (i: number): string => {
    const marked = s.marks.includes(i);
    if (shown) {
      if (marked) return typos.includes(i) ? " is-right" : " is-wrong";
      return typos.includes(i) ? " is-missed" : "";
    }
    if (marked) return " is-marked";
    return hinted.includes(i) ? " is-hint" : "";
  };
  return (
    <>
      <p class="mg__count">
        {shown
          ? `Found ${String(s.marks.filter((i) => typos.includes(i)).length)} of ${String(typos.length)}`
          : `Marked ${String(s.marks.length)} of ${String(typos.length)}${s.marks.length === typos.length ? " · tap one again to unmark it" : ""}`}
      </p>
      <p class="mg__memo">
        {memoWords(level.memo).map((w, i) => (
          <button
            key={i}
            type="button"
            class={`mg__word${state(i)}`}
            aria-pressed={s.marks.includes(i)}
            onClick={() => {
              toggle(i);
            }}
          >
            {w}
          </button>
        ))}
      </p>
      {shown ? null : (
        <button
          type="button"
          class="computer__button ui-button--go mg__big mg__submit"
          disabled={s.marks.length === 0}
          onClick={submit}
        >
          Submit
        </button>
      )}
    </>
  );
}
