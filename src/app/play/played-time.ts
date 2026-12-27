import { useEffect } from "preact/hooks";

/** How often the time played so far is kept. */
const KEEP_EVERY_MS = 15_000;
/** The most one span counts: a timer that stopped (the computer slept) was not play. */
const LONGEST_SPAN_MS = 60_000;

/**
 * Counts the real time a run is on screen: from now until the returned stop, leaving out the time
 * the tab is hidden. `add` gets it in parts, so closing the game loses little.
 */
export function countPlayed(add: (ms: number) => void): () => void {
  let since: number | undefined;
  const keep = (): void => {
    const now = performance.now();
    if (since !== undefined) add(Math.min(now - since, LONGEST_SPAN_MS));
    since = document.visibilityState === "hidden" ? undefined : now;
  };
  keep();
  const timer = setInterval(keep, KEEP_EVERY_MS);
  document.addEventListener("visibilitychange", keep);
  window.addEventListener("pagehide", keep);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", keep);
    window.removeEventListener("pagehide", keep);
    keep();
  };
}

/** {@link countPlayed} for as long as the run is up. */
export function usePlayedTime(add: ((ms: number) => void) | undefined): void {
  useEffect(() => (add ? countPlayed(add) : undefined), [add]);
}
