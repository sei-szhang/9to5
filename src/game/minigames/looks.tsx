/** A scenario's own words around a minigame (SCR-1053), wherever the game is played. */
import { createContext, type ComponentChildren, type JSX } from "preact";
import { useContext } from "preact/hooks";
import type { MinigameText } from "../../workweek";

/** The scenario's words by game. */
export const MinigameLooks = createContext<readonly MinigameText[]>([]);

/** The title and line of a game above its board; just the board when the scenario gives none. */
export function GameLook(props: {
  readonly gameType: string;
  readonly children: ComponentChildren;
}): JSX.Element {
  const text = useContext(MinigameLooks).find((t) => t.gameType === props.gameType);
  return (
    <>
      {text?.title === undefined && text?.line === undefined ? null : (
        <p class="mg-look" data-testid="minigame-text">
          {text.title === undefined ? null : <strong>{text.title}</strong>} {text.line}
        </p>
      )}
      {props.children}
    </>
  );
}
