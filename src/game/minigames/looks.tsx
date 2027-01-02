/** A world's own look for minigames (SCR-1054), wherever a game is played. */
import { createContext } from "preact";
import { useContext } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";

interface Looks {
  /** The company's picture, when the world wants it behind the games. */
  readonly logo?: string | undefined;
}

/** The world's look; plain without a provider. */
export const MinigameLooks = createContext<Looks>({});

/** The look a run's world asks for. */
export function minigameLooks(
  run: WorkWeekRun,
  images: ReadonlyMap<string, string> | undefined,
): Looks {
  const id = run.files.pictures?.desktopImageId;
  const shown = run.files.setup.minigameLogo && id !== undefined;
  return { logo: shown ? images?.get(id) : undefined };
}

/** What a game window takes to show the company's picture behind its board. */
export function useBacking(): { readonly class: string; readonly style: Record<string, string> } {
  const { logo } = useContext(MinigameLooks);
  return logo === undefined
    ? { class: "", style: {} }
    : { class: " mg-backed", style: { "--mg-logo": `url("${logo}")` } };
}
