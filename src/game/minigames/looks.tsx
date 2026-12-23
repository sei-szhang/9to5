/** A scenario's own looks for minigames (SCR-1053, SCR-1054), wherever a game is played. */
import { createContext, type JSX } from "preact";
import { useContext } from "preact/hooks";
import type { MinigameText, WorkWeekRun } from "../../workweek";

interface Looks {
  readonly texts: readonly MinigameText[];
  /** The company's picture, when the scenario wants it behind the games. */
  readonly logo?: string | undefined;
}

/** The scenario's looks; plain without a provider. */
export const MinigameLooks = createContext<Looks>({ texts: [] });

/** The looks a run's scenario asks for. */
export function minigameLooks(
  run: WorkWeekRun,
  images: ReadonlyMap<string, string> | undefined,
): Looks {
  const { minigameText: texts = [], minigameLogo } = run.files.setup;
  const id = run.files.pictures?.desktopImageId;
  return { texts, logo: minigameLogo && id !== undefined ? images?.get(id) : undefined };
}

/** What a game window takes to show the company's picture behind its board. */
export function useBacking(): { readonly class: string; readonly style: Record<string, string> } {
  const { logo } = useContext(MinigameLooks);
  return logo === undefined
    ? { class: "", style: {} }
    : { class: " mg-backed", style: { "--mg-logo": `url("${logo}")` } };
}

/** The scenario's title and line for a game, above its board; nothing when it has none. */
export function GameWords(props: { readonly gameType: string }): JSX.Element | null {
  const text = useContext(MinigameLooks).texts.find((t) => t.gameType === props.gameType);
  if (text?.title === undefined && text?.line === undefined) return null;
  return (
    <p class="mg-look" data-testid="minigame-text">
      {text.title === undefined ? null : <strong>{text.title}</strong>} {text.line}
    </p>
  );
}
