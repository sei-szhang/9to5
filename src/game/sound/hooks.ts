import { useEffect, useMemo } from "preact/hooks";
import type { SessionSound } from "../session/types";
import type { World, SoundCue, TaskAttempt, WorkWeekRun } from "../../workweek";
import { worldSounds } from "./plan";
import { SoundPlayer, type Volumes } from "./player";

/** The cue of a finished task: a miss, a game won, or plain work done. */
function completionCue(a: TaskAttempt): SoundCue {
  if (a.outcome === "failed" || a.quality === 0) return "minigame-miss";
  return a.game || a.sudoku ? "minigame-win" : "task-done";
}

/** Plays the cues of what happens in a run: mail, meetings, tasks and points. */
function runSounds(run: WorkWeekRun, play: (cue: SoundCue) => void): () => void {
  let mail = run.inbox.length;
  const points = (): void => {
    play("points");
  };
  const offs = [
    run.subscribe(() => {
      if (run.inbox.length > mail) play("mail");
      mail = run.inbox.length;
    }),
    run.onMeetingStatus(({ status }) => {
      if (status === "starting") play("meeting-start");
    }),
    run.onCompleted((a) => {
      // A quiz has said how it went at each answer.
      if (!a.trivia) play(completionCue(a));
    }),
    run.onMeetingAnswer((change) => {
      if (change > 0) play("points");
    }),
    run.onTalkDone((t) => {
      play(t.backfired ? "minigame-miss" : "points");
    }),
    // A social question has its own right or wrong sound.
    run.onSocialAward((award) => {
      if (award.source !== "test") points();
    }),
    run.onMeetingDone(points),
    run.onEpicCompleted(points),
  ];
  return () => {
    for (const off of offs) off();
  };
}

/**
 * Starts `player` at the first click, tap or key (at once when the page had one) and silences it
 * while the tab is hidden. Returns how to stop listening.
 */
export function attachPlayer(player: SoundPlayer): () => void {
  const unlock = (): void => {
    player.unlock();
  };
  const hidden = (): void => {
    player.setHidden(document.hidden);
  };
  const events = ["pointerdown", "keydown", "touchend"] as const;
  for (const e of events) window.addEventListener(e, unlock, { capture: true });
  document.addEventListener("visibilitychange", hidden);
  // Coming from another screen, the click that led here already allows sound.
  if ("userActivation" in navigator && navigator.userActivation.hasBeenActive) unlock();
  return () => {
    for (const e of events) window.removeEventListener(e, unlock, { capture: true });
    document.removeEventListener("visibilitychange", hidden);
  };
}

/** Tabs and switches of the Menu's windows: each click sounds like a key (SCR-1002). */
const WINDOW_TABS =
  '[role="tab"], .ui-segmented label, .ww-cal button[aria-pressed], .ww-people__filter';

/** A soft key click when a Menu window opens and when a tab in a window is clicked. */
export function useMenuSounds(player: SoundPlayer | undefined, open: string | undefined): void {
  useEffect(() => {
    if (open !== undefined) player?.ui("ui-key");
  }, [open]);
  useEffect(() => {
    if (!player) return undefined;
    const click = (e: Event): void => {
      if (e.target instanceof Element && e.target.closest(WINDOW_TABS)) player.ui("ui-key");
    };
    document.addEventListener("click", click, { capture: true });
    return () => {
      document.removeEventListener("click", click, { capture: true });
    };
  }, [player]);
}

/**
 * The sound of one Play screen: a player when the world has sounds, started by the first click,
 * tap or key, silent while the tab is hidden and closed on leaving.
 */
export function useSounds(
  world: World | undefined,
  run: WorkWeekRun | undefined,
  volumes: Volumes,
): { player: SoundPlayer | undefined; hear: (sound: SessionSound) => void } {
  const player = useMemo(() => {
    const plan = worldSounds(world);
    return plan && new SoundPlayer(plan, volumes);
  }, [world]);
  useEffect(() => {
    player?.setVolumes(volumes);
  }, [player, volumes.muted, volumes.music, volumes.effects, volumes.voices]);
  useEffect(() => {
    if (!player) return undefined;
    const off = attachPlayer(player);
    if (navigator.webdriver) (globalThis as Record<string, unknown>).__nineToFiveSounds = player;
    return () => {
      off();
      player.dispose();
    };
  }, [player]);
  useEffect(() => {
    if (!player || !run) return undefined;
    return runSounds(run, (cue) => {
      player.cue(cue);
    });
  }, [player, run]);
  const hear = (sound: SessionSound): void => {
    if (sound.t === "floor") player?.setFloor(sound.floorId);
    else player?.cue(sound.cue);
  };
  return { player, hear };
}
