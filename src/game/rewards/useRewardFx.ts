/** Makes a reward felt: it flies to its bar, the NPC takes it, and the phone buzzes (SCR-2300). */
import { useEffect, useRef } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";
import { buzz, showMoves } from "./fly";
import { announceReaction, awardReaction, taskReaction, type Reaction } from "./react";
import { moves, type Points } from "./values";

/** How often the points are looked at between the run's own changes, in ms. */
const LOOK_MS = 250;
/** A window over the office: an NPC's reaction waits for it to close, at most this long. */
const COVERS = ".dock--strip, .computer, .play__scrim";
const WAIT_MS = 120_000;

/** What the effects of a reward need. */
export interface RewardFxProps {
  readonly run: WorkWeekRun;
  /** The weekday shown; a change of day moves no points. */
  readonly day: number | undefined;
  /** A start popup or the day's results are up: they show the day's points themselves. */
  readonly quiet: boolean;
  /** Whether the player wants the phone to buzz. */
  readonly vibrate: boolean;
  /** Plays the reaction of the NPC's figure in the office. */
  readonly react: (npcId: string, kind: Reaction) => void;
}

function look(run: WorkWeekRun, day: number): Points {
  const social = { ...run.social };
  return { day, pp: run.pp, ep: run.ep, reputation: run.reputation, social };
}

function usePointMoves(props: RewardFxProps): void {
  const latest = useRef(props);
  latest.current = props;
  const { run } = props;
  useEffect(() => {
    let last: Points | undefined;
    const check = (): void => {
      const { day, quiet, vibrate } = latest.current;
      if (day === undefined) return;
      const now = look(run, day);
      const moved = last && !quiet ? moves(last, now) : undefined;
      last = now;
      if (!moved || moved.up.length + moved.down.length === 0) return;
      showMoves(moved);
      if (vibrate) buzz(moved);
    };
    check();
    // A change may be one of several in a row: look once they are all made.
    let queued = 0;
    const off = run.subscribe(() => {
      window.clearTimeout(queued);
      queued = window.setTimeout(check, 0);
    });
    const every = window.setInterval(check, LOOK_MS);
    return () => {
      off();
      window.clearTimeout(queued);
      window.clearInterval(every);
    };
  }, [run]);
}

function useReactions(props: RewardFxProps): void {
  const latest = useRef(props);
  latest.current = props;
  const { run } = props;
  useEffect(() => {
    const waiting = new Set<number>();
    const show = (npcId: string | undefined, kind: Reaction | undefined): void => {
      if (npcId === undefined || kind === undefined) return;
      let waited = 0;
      const attempt = (): void => {
        waited += LOOK_MS;
        if (document.querySelector(COVERS) && waited < WAIT_MS) return;
        window.clearInterval(timer);
        waiting.delete(timer);
        latest.current.react(npcId, kind);
        announceReaction(npcId, kind);
      };
      // A moment for the window that paid it to open or close.
      const timer = window.setInterval(attempt, LOOK_MS);
      waiting.add(timer);
    };
    const offs = [
      run.onCompleted((a) => {
        show(a.offer.npcId, taskReaction(a));
      }),
      run.onTalkDone((t) => {
        show(t.npcId, t.backfired ? "slump" : "cheer");
      }),
      run.onSocialAward((a) => {
        // A task's own award goes with its result.
        if (a.source !== "task") show(a.npcId, awardReaction(a));
      }),
    ];
    return () => {
      for (const off of offs) off();
      for (const t of waiting) window.clearInterval(t);
    };
  }, [run]);
}

/** Plays the effects of each reward of the run. */
export function useRewardFx(props: RewardFxProps): void {
  usePointMoves(props);
  useReactions(props);
}
