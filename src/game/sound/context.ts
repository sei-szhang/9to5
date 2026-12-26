import { createContext } from "preact";
import { useContext } from "preact/hooks";
import type { UiSound } from "./builtin";
import type { Volumes } from "./player";

/** Plays one of the interface's sounds; `rate` above 1 sounds it higher (SCR-1120). */
export type PlaySound = (sound: UiSound, rate?: number) => void;

/** The Play screen's sounds for what is inside it; silent without a provider (the editor). */
export const GameSound = createContext<PlaySound>(() => undefined);

/** The player of the sounds, for a game board. */
export function useGameSound(): PlaySound {
  return useContext(GameSound);
}

/** Settings' volumes, for a game previewed outside a run; full where the page gives none. */
export const PreviewVolumes = createContext<Volumes>({
  muted: false,
  music: 1,
  effects: 1,
  voices: 1,
});
