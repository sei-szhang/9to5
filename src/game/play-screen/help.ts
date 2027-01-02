import { useEffect, useMemo, useState } from "preact/hooks";
import { watchHelp, type HelpTopic } from "../help-watch";
import { windowOpen, type useOverlayState } from "./overlays";
import type { HudState } from "../session/types";
import type { HelpSetting } from "../GameHelp";
import type { PlayWorkWeek, Recap } from "./types";

/** The office is seen for a moment, so that a reward lands before it is explained. */
const PAUSE_MS = 600;

/**
 * Queues each first of the run and opens its help dialog once nothing else is up, one at a time
 * (SCR-2480). Firsts that happen under auto play, or with the setting off, are never shown.
 */
export function useGameHelp(
  ww: PlayWorkWeek,
  o: ReturnType<typeof useOverlayState>,
  recap: Recap,
  hud: HudState | undefined,
  opts: {
    readonly setting: HelpSetting | undefined;
    /** Auto play has the wheel. */
    readonly auto: boolean;
    /** The office is not on screen, or the app has a question up. */
    readonly hidden: boolean;
  },
): void {
  const { run } = ww;
  const { auto } = opts;
  const on = opts.setting?.on === true;
  const busy = opts.hidden || o.startOpen || windowOpen(o, recap, ww, hud);
  // A Challenge explains the controls only (SCR-2641).
  const watch = useMemo(
    () => (run && !run.challenge ? watchHelp(run) : undefined),
    [run, o.runNumber],
  );
  const [queue, setQueue] = useState<readonly HelpTopic[]>([]);
  const [, setChanges] = useState(0);
  useEffect(
    () =>
      run?.subscribe(() => {
        setChanges((n) => n + 1);
      }),
    [run],
  );
  useEffect(() => {
    setQueue([]);
  }, [watch]);
  // Some changes, such as the clock's, reach the screen without telling the run's listeners.
  useEffect(() => {
    const news = watch?.check() ?? [];
    if (news.length > 0 && on && !auto) setQueue((q) => [...q, ...news]);
  });
  useEffect(() => {
    if (queue.length > 0 && (!on || auto)) setQueue([]);
  }, [on, auto, queue.length]);
  const next = on && !auto && !busy ? queue[0] : undefined;
  useEffect(() => {
    if (next === undefined) return undefined;
    const timer = setTimeout(() => {
      setQueue((q) => q.slice(1));
      o.setHelp(next);
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [next]);
}
