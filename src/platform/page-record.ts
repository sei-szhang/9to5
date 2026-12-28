/** The part of `localStorage` the record needs. */
export type RecordStore = Pick<Storage, "getItem" | "setItem">;

/** What a page leaves behind for the next one (SCR-2380). */
interface Kept {
  /** The newest log lines, oldest first. */
  readonly lines: readonly string[];
  /** The page was closed, left or in the background: whatever ended it then is no crash. */
  readonly away: boolean;
  /** How far the office had loaded, while it was loading. */
  readonly loading?: string | undefined;
}

/** What is known of a page that stopped without closing. */
export type StoppedPage = Pick<Kept, "lines" | "loading">;

const KEY = "9to5-last-page";
/** Lines kept while the page runs. */
const MAX_LINES = 60;
/** The longest line kept. */
const MAX_LINE = 300;

/** The browser's own store; undefined where a page may not use it. */
function browserStore(): RecordStore | undefined {
  try {
    return localStorage;
  } catch {
    return undefined;
  }
}

/**
 * Keeps the end of the log where a crash of the page cannot take it (SCR-2380). A browser that
 * kills a page tells it nothing, so every line is handed over at once, to `localStorage`: IndexedDB
 * would lose the writes still under way. The next page finds them in {@link stopped}.
 */
export class PageRecord {
  /** The page before this one, when it stopped while the player was looking at it. */
  readonly stopped: StoppedPage | undefined;
  private kept: Kept = { lines: [], away: false };

  constructor(private readonly store: RecordStore | undefined = browserStore()) {
    const last = this.read();
    this.stopped = last && !last.away ? { lines: last.lines, loading: last.loading } : undefined;
    this.keep({});
  }

  /** Adds a line of the log. */
  add(line: string): void {
    this.keep({ lines: [...this.kept.lines, line.slice(0, MAX_LINE)].slice(-MAX_LINES) });
  }

  /** The office is loading and has come to `step`; undefined once it is on screen or left. */
  loading(step: string | undefined): void {
    this.keep({ loading: step });
  }

  /** The page is out of sight or closed (true), or back. */
  away(away: boolean): void {
    this.keep({ away });
  }

  private keep(change: Partial<Kept>): void {
    this.kept = { ...this.kept, ...change };
    try {
      this.store?.setItem(KEY, JSON.stringify(this.kept));
    } catch {
      // A full or refused store only costs the record.
    }
  }

  private read(): Kept | undefined {
    try {
      const raw = JSON.parse(this.store?.getItem(KEY) ?? "null") as Partial<Kept> | null;
      if (!raw || !Array.isArray(raw.lines)) return undefined;
      return {
        lines: raw.lines.filter((l): l is string => typeof l === "string"),
        away: raw.away === true,
        loading: typeof raw.loading === "string" ? raw.loading : undefined,
      };
    } catch {
      return undefined;
    }
  }
}

/** Tells `record` when the page goes out of sight, is closed or comes back. */
export function watchPage(record: PageRecord): void {
  const look = (): void => {
    record.away(document.hidden);
  };
  look();
  document.addEventListener("visibilitychange", look);
  window.addEventListener("pageshow", look);
  window.addEventListener("pagehide", () => {
    record.away(true);
  });
}
