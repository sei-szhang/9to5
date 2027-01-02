/**
 * The words for a world's starting point (SCR-2000): the thing a run starts beside and works from,
 * a computer unless the world says otherwise, and its mark. The Menu, its apps and the desktop
 * have the same names in every world. Every text that names the thing is written with a token
 * (`{station}`, `{mark}`) and filled here.
 */

/** What a `.world` file may say about its starting point. Whatever is left out keeps today's words. */
export interface StartingPoint {
  readonly name?: string | undefined;
  readonly mark?: string | undefined;
}

/** The words in force, with the defaults filled in. */
export interface StationWords {
  /** The thing itself, as in "your {name}": "computer". */
  readonly name: string;
  /** Its own character overhead and on the maps; undefined for the computer's "@" and picture. */
  readonly mark: string | undefined;
  /** The thing is something other than a computer. */
  readonly renamed: boolean;
}

/** The character a computer carries overhead when its world sets none. */
const COMPUTER_MARK = "@";

/** The words of a world whose `.world` file says `config` about its starting point. */
export function stationWords(config?: StartingPoint): StationWords {
  const name = config?.name ?? "computer";
  return {
    name,
    mark: config?.mark === COMPUTER_MARK ? undefined : config?.mark,
    renamed: name.toLowerCase() !== "computer",
  };
}

/** Today's words: a computer. */
export const COMPUTER_WORDS = stationWords();

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Fills the tokens of a text: `{station}` (`{Station}` with a capital) and `{mark}`. Texts say
 * "your {station}" or "the {station}", never "a {station}" and never a plural, so any singular name
 * reads well. Anything else in braces stays.
 */
export function fillStation(text: string, words: StationWords = COMPUTER_WORDS): string {
  return text.replace(/\{(\w+)\}/g, (token, key: string) => {
    if (key === "station") return words.name;
    if (key === "Station") return capital(words.name);
    if (key === "mark") return words.mark ?? COMPUTER_MARK;
    return token;
  });
}

/** The words of shared pages, which speak of every world (SCR-2002). */
export const GENERAL_WORDS = stationWords({ name: "starting point" });
