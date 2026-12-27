import { createContext } from "preact";
import { useContext } from "preact/hooks";
import { COMPUTER_WORDS, type StationWords } from "../workweek";

/** The played world's words for its starting point (SCR-2000): the play screen provides them. */
export const StationContext = createContext<StationWords>(COMPUTER_WORDS);

/** The words in force here. */
export const useStationWords = (): StationWords => useContext(StationContext);
