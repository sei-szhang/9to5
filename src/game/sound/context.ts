import { createContext } from "preact";
import { useContext } from "preact/hooks";
import type { UiSound } from "./builtin";

/** Plays one of the interface's sounds; `rate` above 1 sounds it higher (SCR-1120). */
export type PlaySound = (sound: UiSound, rate?: number) => void;

/** The Play screen's sounds for what is inside it; silent without a provider (the editor). */
export const GameSound = createContext<PlaySound>(() => undefined);

/** The player of the sounds, for a game board. */
export function useGameSound(): PlaySound {
  return useContext(GameSound);
}
