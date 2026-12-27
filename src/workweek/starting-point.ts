/**
 * The words for a world's starting point (SCR-2000): the thing a run starts beside and works from,
 * a computer unless the world says otherwise, with its desktop, apps and mark. Every text that
 * names one of them is written with a token (`{station}`, `{inbox}`) and filled here.
 */

/** The apps of the starting point, in the order of its desktop. */
export const STATION_APPS = [
  "inbox",
  "help",
  "ai",
  "map",
  "tasks",
  "calendar",
  "directory",
  "me",
  "leaveWork",
] as const;

/** One app of the starting point. */
export type StationApp = (typeof STATION_APPS)[number];

/** The apps' names when a world names none. */
export const APP_NAMES: Readonly<Record<StationApp, string>> = {
  inbox: "Inbox",
  help: "Help!",
  ai: "AI Chat",
  map: "Map",
  tasks: "Tasks",
  calendar: "Calendar",
  directory: "Directory",
  me: "Me",
  leaveWork: "Leave Work",
};

/** What a `.world` file may say about its starting point. Whatever is left out keeps today's words. */
export interface StartingPoint {
  readonly name?: string | undefined;
  readonly desktop?: string | undefined;
  readonly mark?: string | undefined;
  readonly apps?:
    | Partial<
        Record<
          StationApp,
          { readonly name?: string | undefined; readonly icon?: string | undefined } | undefined
        >
      >
    | undefined;
}

/** The words in force, with the defaults filled in. */
export interface StationWords {
  /** The thing itself, as in "your {name}": "computer". */
  readonly name: string;
  /** Its main screen: "Desktop". */
  readonly desktop: string;
  /** Its own character overhead and on the maps; undefined for the computer's "@" and picture. */
  readonly mark: string | undefined;
  readonly apps: Readonly<Record<StationApp, string>>;
  /** Icons the world sets; an app without one keeps its own. */
  readonly icons: Readonly<Partial<Record<StationApp, string>>>;
  /** The thing is something other than a computer. */
  readonly renamed: boolean;
}

/** The character a computer carries overhead when its world sets none. */
export const COMPUTER_MARK = "@";

/** The words of a world whose `.world` file says `config` about its starting point. */
export function stationWords(config?: StartingPoint): StationWords {
  const apps = { ...APP_NAMES };
  const icons: Partial<Record<StationApp, string>> = {};
  for (const id of STATION_APPS) {
    const own = config?.apps?.[id];
    if (own?.name !== undefined) apps[id] = own.name;
    if (own?.icon !== undefined) icons[id] = own.icon;
  }
  const name = config?.name ?? "computer";
  return {
    name,
    desktop: config?.desktop ?? "Desktop",
    mark: config?.mark === COMPUTER_MARK ? undefined : config?.mark,
    apps,
    icons,
    renamed: name.toLowerCase() !== "computer",
  };
}

/** Today's words: a computer. */
export const COMPUTER_WORDS = stationWords();

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Fills the tokens of a text: `{station}` (`{Station}` with a capital), `{desktop}`, `{mark}` and
 * each app's id (`{inbox}`, `{leaveWork}`). Texts say "your {station}" or "the {station}", never
 * "a {station}" and never a plural, so any singular name reads well. Anything else in braces stays.
 */
export function fillStation(text: string, words: StationWords = COMPUTER_WORDS): string {
  return text.replace(/\{(\w+)\}/g, (token, key: string) => {
    if (key === "station") return words.name;
    if (key === "Station") return capital(words.name);
    if (key === "desktop") return words.desktop;
    if (key === "mark") return words.mark ?? COMPUTER_MARK;
    return (STATION_APPS as readonly string[]).includes(key)
      ? words.apps[key as StationApp]
      : token;
  });
}

/** The calendar in running text ("on your calendar"): the app's name only when the world sets one. */
export function calendarWord(words: StationWords = COMPUTER_WORDS): string {
  return words.apps.calendar === APP_NAMES.calendar ? "calendar" : words.apps.calendar;
}

/** The words of shared pages, which speak of every world (SCR-2002). */
export const GENERAL_WORDS = stationWords({ name: "starting point" });
