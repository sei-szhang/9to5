import "../play.css";
import "../workweek.css";
import "./minigames.css";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Rng } from "../../core";
import {
  gameLabel,
  isFilled,
  isMinigameType,
  isSolved,
  rulesOf,
  setCell,
  solveMost,
  startBoard,
  type Levels,
  type MinigameType,
  type PeopleBank,
  type SudokuPuzzle,
} from "../../workweek";
import { SudokuGrid, SudokuPad, useDigitKeys } from "../WorkWeekPanels";
import { Board } from "./Board";
import { Clock, TimeUp } from "./Clock";
import { GameResult } from "./Minigame";

/**
 * One puzzle of a bank, played outside a run for the Scenario Editor (SCR-651): the game's own
 * screen, with Help to try at no cost and Restart for another shuffle. Give it a `key` per puzzle.
 */
export function PuzzlePreview(props: {
  readonly gameType: string;
  /** A level that matches the bank's schema. */
  readonly level: unknown;
  readonly people: PeopleBank["people"];
}): JSX.Element {
  const [round, setRound] = useState(0);
  const [helped, setHelped] = useState(false);
  const [quality, setQuality] = useState<number | undefined>();
  const restart = (): void => {
    setRound((n) => n + 1);
    setHelped(false);
    setQuality(undefined);
  };
  const shared = { helped, done: setQuality, over: quality !== undefined };
  const game = isMinigameType(props.gameType) ? props.gameType : undefined;
  return (
    <div class="mg-preview" data-game={props.gameType}>
      <p>{game ? rulesOf(game).instruction : `Solve the ${gameLabel(props.gameType)}.`}</p>
      <div class="mg-preview__actions">
        <button
          type="button"
          class="computer__button"
          disabled={helped || quality !== undefined}
          title={game ? rulesOf(game).helpEffect : "Fills in most of the board."}
          onClick={() => {
            setHelped(true);
          }}
        >
          Help
        </button>
        <button type="button" class="computer__button" onClick={restart}>
          Restart
        </button>
      </div>
      {quality !== undefined ? <GameResult quality={quality} /> : null}
      {/* The key is given by name: Restart has to mount a fresh board. */}
      {game ? (
        <Game
          key={round}
          {...shared}
          gameType={game}
          level={props.level}
          seed={round}
          people={props.people}
        />
      ) : (
        <SudokuTry key={round} {...shared} level={props.level as SudokuPuzzle} />
      )}
    </div>
  );
}

interface Try {
  readonly helped: boolean;
  readonly over: boolean;
  readonly done: (quality: number) => void;
}

/** A minigame; its board stays up once it ends, as in a run. */
function Game(
  props: Try & {
    readonly gameType: MinigameType;
    readonly level: unknown;
    readonly seed: number;
    readonly people: PeopleBank["people"];
  },
): JSX.Element | null {
  const rules = rulesOf(props.gameType);
  const level = props.level as Levels[MinigameType];
  return (
    <div class="mg">
      <Board
        gameType={props.gameType}
        people={props.people}
        level={level}
        seed={props.seed}
        helped={props.helped}
        waiting={false}
        over={props.over}
        saved={undefined}
        save={() => undefined}
        done={(answer) => {
          props.done(rules.score(level, answer as never, props.helped));
        }}
      />
    </div>
  );
}

function SudokuTry(props: Try & { readonly level: SudokuPuzzle }): JSX.Element {
  const { givens, solution } = props.level;
  const [sel, setSel] = useState<[number, number] | undefined>();
  const [board, setBoard] = useState(() => startBoard(givens));
  const [filled, setFilled] = useState(false);
  if (props.helped && !filled) {
    setFilled(true);
    setBoard(solveMost(board, solution, new Rng(1)));
  }
  const put = (v: number): void => {
    if (sel && !props.over) setBoard(setCell(givens, board, sel[0], sel[1], v));
  };
  useDigitKeys().current = put;
  const view = (
    <div class="ww-sudoku">
      <SudokuGrid
        board={board}
        givens={givens}
        selected={sel}
        active={!props.over}
        onSelect={setSel}
      />
      <SudokuPad
        size={givens.length}
        active={!props.over}
        filled={isFilled(board)}
        onPut={put}
        onSubmit={() => {
          props.done(isSolved(board) ? 1 : 0);
        }}
      />
    </div>
  );
  const { seconds } = props.level;
  if (seconds === undefined) return view;
  return (
    <Clock
      seconds={seconds}
      initial={undefined}
      save={() => undefined}
      stopped={false}
      over={props.over}
    >
      {(timeUp) => (
        <>
          {timeUp && !props.over ? (
            <TimeUp
              onUp={() => {
                props.done(isSolved(board) ? 1 : 0);
              }}
            />
          ) : null}
          {view}
        </>
      )}
    </Clock>
  );
}
