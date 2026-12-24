import type { JSX } from "preact";
import { useContext } from "preact/hooks";
import { useGameSound } from "../sound/context";
import { DifficultyContext } from "./shared";

/** How every game starts: one green button that says how hard the level is (SCR-1552). */
export function StartButton(props: {
  readonly onStart: () => void;
  /** Added classes; `mg__start` where the button is all the game shows yet. */
  readonly class?: string;
}): JSX.Element {
  const play = useGameSound();
  const difficulty = useContext(DifficultyContext);
  return (
    <button
      type="button"
      class={`computer__button ui-button--go mg__big ${props.class ?? ""}`}
      data-testid="game-start"
      onClick={() => {
        play("start");
        props.onStart();
      }}
    >
      Start
      {difficulty === undefined ? null : (
        <span class={`mg__level mg__level--${difficulty}`}>{difficulty}</span>
      )}
    </button>
  );
}
