import { leadColor, type WorkWeekRun } from "../../workweek";
import { playerMood } from "../mood";
import { useEffect, useMemo, useRef } from "preact/hooks";
import { type HudState, type SessionOptions, type SessionSound } from "../session/types";
import { EventLog } from "../events";
import { type AssistScreen, type Assistance, useAssist } from "../use-assist";
import { isMeetingModal } from "../layer/modal";
import { type Mood } from "../../core";
import { GameSession } from "../session";
import { type SoundPlayer } from "../sound/player";
import { type useSounds } from "../sound/hooks";
import { prepareSession } from "../session/prepare";
import { afterFirstFrame } from "../start-popup";
import {
  type Loading,
  type PlayProgress,
  type PlayScreenProps,
  type PlayWorkWeek,
  type Recap,
} from "./types";
import { type useOverlayState, type StartState } from "./overlays";
import { logInteraction } from "./recap";
import { workdayMinutes } from "./hud";

/** What the session reads from the run: its locks, the player's color, finds and explored rooms. */
function runHandlers(
  run: WorkWeekRun | undefined,
): Pick<
  SessionSetters,
  "access" | "perks" | "playerColor" | "playerMood" | "collected" | "explored" | "everythingKnown"
> {
  return {
    everythingKnown: run === undefined,
    access: run?.access,
    perks: run,
    playerColor: () => leadColor(run?.capitalLead),
    playerMood: () => playerMood(run),
    // Once auto play has been on there is nothing left to find (SCR-1783).
    // A trophy played past is out of reach like a thing picked up (SCR-2640).
    collected: (id) =>
      run?.collected(id) === true || run?.trophyGone(id) === true || run?.gainsOff === true,
    explored: (floorId) => run?.exploredOn(floorId),
  };
}

/** Brings earlier finds and networked people into the run and keeps new ones. */
export function useWorldRecords(
  run: WorkWeekRun | undefined,
  progress: PlayProgress | undefined,
): void {
  useEffect(() => {
    if (!run || !progress) return undefined;
    run.loadRecord(progress.found);
    run.loadNetworked(progress.networked);
    const offFound = run.onFound(progress.onFound);
    const offNetworked = run.onNetworked((n) => {
      progress.onNetworked(n.personId);
    });
    return () => {
      offFound();
      offNetworked();
    };
  }, [run]);
}

/**
 * The screen's props with every notification (mail, rewards, notices) also written to the event
 * history, stamped with the game's week minute (none without a clock).
 */
export function useEventfulProps(
  raw: PlayScreenProps,
  hud: HudState | undefined,
): { props: PlayScreenProps; events: EventLog } {
  const clock = useRef(hud?.clock);
  clock.current = hud?.clock;
  const events = useMemo(
    () =>
      new EventLog(() =>
        clock.current ? clock.current.day * 1440 + clock.current.minute : undefined,
      ),
    [],
  );
  const latest = useRef(raw);
  latest.current = raw;
  const props: PlayScreenProps = {
    ...raw,
    onNotify: (kind, text, action) => {
      events.add(kind, text, action);
      latest.current.onNotify?.(kind, text, action);
    },
    onNotice: (text) => {
      events.add("info", text);
      latest.current.onNotice(text);
    },
  };
  return { props, events };
}

/** The session with auto play and hints wired to it; moving or clicking takes the wheel back. */
export function useAssistedSession(
  props: PlayScreenProps,
  refs: ReturnType<typeof useViewRefs>,
  ww: PlayWorkWeek,
  o: StartState,
  recap: Recap,
  hud: HudState | undefined,
  set: Pick<
    SessionSetters,
    | "setHud"
    | "setLoading"
    | "openSpot"
    | "openExit"
    | "see"
    | "pickup"
    | "enterRoom"
    | "sound"
    | "greet"
    | "peerGreet"
  >,
): Assistance {
  const { session } = refs;
  const assist = useAssist({
    world: props.world,
    scene: props.scene,
    run: ww.run,
    seed: props.seed,
    speed: props.speed ?? 1,
    session,
    screen: {
      // Auto play presses no popup away before the player could have seen it (SCR-1500).
      ...assistScreen(o, ww, recap, hud, props.held === true || (o.popupOpen && !o.popupShown)),
      met: (id) => {
        recap.stats.talkedTo(id);
        logInteraction(props, recap, ww.run, id);
      },
    },
    closeWindows: () => {
      ww.setModal(undefined);
      ww.setComputer(false);
      o.closeAll();
    },
  });
  // The session is made once: it reaches the latest auto play through a ref.
  const stop = useRef(assist.stop);
  stop.current = assist.stop;
  useGameSession(props, refs.canvas, refs.minimap, session, {
    ...o,
    ...set,
    setComputer: ww.setComputer,
    openMap: o.openMap,
    openDisplay: o.openDisplay,
    recap,
    ...runHandlers(ww.run),
    manual: () => {
      stop.current();
    },
  });
  return assist;
}

/** What auto play needs to know of the screen. */
function assistScreen(
  o: ReturnType<typeof useOverlayState>,
  ww: PlayWorkWeek,
  recap: Recap,
  hud: HudState | undefined,
  held: boolean,
): Omit<AssistScreen, "met"> {
  const meeting = isMeetingModal(ww.modal);
  return {
    dayEnd: recap.dayEnd !== undefined,
    farewell: recap.farewell !== undefined,
    busy:
      held ||
      o.paused ||
      o.sheetOpen ||
      o.exitOpen ||
      o.bigMap ||
      ww.computer ||
      (ww.modal !== undefined && !meeting),
    pass: () => {
      if (held) return;
      if (o.introOpen) o.setIntroOpen(false);
      o.dismissControls();
      if (o.briefDay !== undefined) o.setBriefDay(undefined);
      if (meeting) ww.setModal(undefined);
    },
    minute: hud?.clock?.minute,
  };
}

interface SessionSetters {
  /** A start popup is up, so the session begins paused. */
  readonly popupOpen: boolean;
  readonly setHud: (hud: HudState) => void;
  readonly setComputer: (open: boolean) => void;
  readonly setLoading: (loading: Loading | undefined) => void;
  readonly openMap: () => void;
  readonly openDisplay: () => void;
  readonly openSpot: (id: string) => void;
  /** Asks whether to leave work, at an open door out (SCR-2591). */
  readonly openExit: () => void;
  readonly greet: (id: string) => void;
  readonly peerGreet: (id: string, text: string, near: boolean) => void;
  readonly sound: (sound: SessionSound) => void;
  readonly see: (ids: readonly string[]) => void;
  readonly pickup: (id: string) => void;
  readonly enterRoom: (floorId: string, roomId: string) => void;
  readonly recap: Pick<Recap, "stats" | "onDayEnd">;
  /** Locked doors and floors of the run (SCR-201). */
  readonly access: WorkWeekRun["access"] | undefined;
  readonly perks: WorkWeekRun | undefined;
  /** True once a collectible is out of the office. */
  readonly collected: (id: string) => boolean;
  readonly explored: (floorId: string) => ReturnType<WorkWeekRun["exploredOn"]>;
  /** There is no run: the whole building is known (SCR-1685). */
  readonly everythingKnown: boolean;
  /** The player moved or clicked themselves. */
  readonly manual: () => void;
  /** The color of the player's arrow and target (SCR-977). */
  readonly playerColor: () => string;
  /** The expression on the player's face (SCR-1470). */
  readonly playerMood: () => Mood;
}

/** The 3D canvas, the minimap canvas and the session they host. */
export function useViewRefs(): {
  readonly canvas: { current: HTMLCanvasElement | null };
  readonly minimap: { current: HTMLCanvasElement | null };
  readonly session: { current: GameSession | undefined };
} {
  return {
    canvas: useRef<HTMLCanvasElement>(null),
    minimap: useRef<HTMLCanvasElement>(null),
    session: useRef<GameSession | undefined>(undefined),
  };
}

/** NPC greetings (SCR-170): the line comes from the run, the chat shows it. */
export function useGreeting(
  run: WorkWeekRun | undefined,
  player: SoundPlayer | undefined,
): {
  /** What the chat fills: greetings and the run's thoughts (SCR-854) are drawn there. */
  readonly sinks: {
    readonly greetSink: {
      current: ((id: string, text: string, overheard?: boolean) => void) | undefined;
    };
    readonly thoughtSink: { current: ((text: string) => void) | undefined };
  };
  readonly handlers: {
    readonly greet: (id: string) => void;
    /** One NPC greets another: a bubble, and their voice when `near` (SCR-1211). */
    readonly peerGreet: (id: string, text: string, near: boolean) => void;
  };
} {
  const sink = useRef<((id: string, text: string, overheard?: boolean) => void) | undefined>(
    undefined,
  );
  const latest = useRef(run);
  latest.current = run;
  const voices = useRef(player);
  voices.current = player;
  const thoughts = useRef<((text: string) => void) | undefined>(undefined);
  useEffect(
    () =>
      run?.onThought((text) => {
        thoughts.current?.(text);
      }),
    [run],
  );
  return {
    sinks: { greetSink: sink, thoughtSink: thoughts },
    handlers: {
      greet: (id) => {
        const line = latest.current?.greetingLine(id);
        if (!line) return;
        sink.current?.(id, line.text);
        voices.current?.greet(id);
      },
      peerGreet: (id, text, near) => {
        if (near) voices.current?.overhear(id);
        sink.current?.(id, text, true);
      },
    },
  };
}

/** Talking to an NPC (logged on the run), using a pickup, entering a room. */
export function spotHandlers(
  props: PlayScreenProps,
  recap: Recap,
  ww: PlayWorkWeek,
  sounds: ReturnType<typeof useSounds>,
): Pick<SessionSetters, "openSpot" | "openExit" | "see" | "pickup" | "enterRoom" | "sound"> {
  return {
    openExit: () => {
      // A run with nothing to leave (a Challenge) keeps its doors shut.
      if (ww.run?.goHome()?.ready) ww.setModal({ t: "leave" });
    },
    sound: sounds.hear,
    see: (ids) => {
      ww.run?.see(ids);
    },
    openSpot: (id) => {
      sounds.player?.greet(id);
      logInteraction(props, recap, ww.run, id, ww.openSpot);
    },
    ...fetchHandlers(ww, props.onNotice, sounds),
  };
}

/**
 * One line in Updates when a hint comes off its cooldown; no notification (SCR-1783). Checked as
 * the clock moves.
 */
export function useHintNews(
  run: WorkWeekRun | undefined,
  events: EventLog,
  hud: HudState | undefined,
): void {
  const last = useRef<{ readonly now: number; readonly waiting: number } | undefined>(undefined);
  const clock = hud?.clock;
  useEffect(() => {
    if (!run || run.challenge) return;
    const waiting = run.help.recharge.length;
    const before = last.current;
    last.current = { now: run.now, waiting };
    // A save loaded takes time back: that is no cooldown running out.
    if (before && run.now >= before.now && waiting < before.waiting)
      events.add("info", "Your hint is ready again.");
  }, [run, clock?.day, clock?.minute]);
}

/** A task item taken in hand is heard and told, however it was picked up (SCR-1121). */
export function usePickupNews(
  run: WorkWeekRun | undefined,
  player: SoundPlayer | undefined,
  notify: (text: string) => void,
): void {
  const tell = useRef(notify);
  tell.current = notify;
  useEffect(() => {
    return run?.onPickedUp((got, kept) => {
      player?.ui("pickup");
      const labels = [...got.map((a) => run.itemLabel(a) ?? "item"), ...kept.map((k) => k.label)];
      const what = labels.join(", ");
      tell.current(`You picked up: ${what}.`);
    });
  }, [run, player]);
}

/** Picks up the collectible at this spot, if one lies there, with its sound (SCR-1120). */
function collect(ww: PlayWorkWeek, player: SoundPlayer | undefined, id: string): boolean {
  const find = ww.run?.takeCollectible(id);
  if (!find) return false;
  player?.ui(find.first ? "collect-new" : "collect-again");
  ww.setModal({ t: "collectible", id, first: find.first });
  return true;
}

/** Whether using an object put nothing in the player's hands. */
function tookNothing(
  used: { readonly got: readonly unknown[]; readonly kept: readonly unknown[] } | undefined,
): boolean {
  return !used?.got.length && !used?.kept.length;
}

/**
 * Fetch task hooks (SCR-190): using a pickup tells the player what they picked up (or that there
 * is nothing for them); entering a room turns in items addressed to it.
 */
function fetchHandlers(
  ww: PlayWorkWeek,
  notify: (text: string) => void,
  sounds: ReturnType<typeof useSounds>,
): Pick<SessionSetters, "pickup" | "enterRoom"> {
  const { run } = ww;
  return {
    pickup: (id) => {
      if (collect(ww, sounds.player, id)) return;
      // A picture with a popup is looked at, not picked up (SCR-550).
      if (run?.viewPicture(id)) {
        ww.setModal({ t: "picture", id });
        return;
      }
      // A Challenge's trophy ends the run, once its path is done (SCR-1670).
      if (run?.trophyPath(id)) {
        if (run.trophyReady(id)) ww.setModal({ t: "trophy", id });
        else if (!run.trophyGone(id)) notify("Finish this path first.");
        return;
      }
      const used = run?.useObject(id);
      // A task played at this object opens here (SCR-570).
      if (used?.task) ww.setModal({ t: "task", id: used.task.id, atPlace: true });
      else if (run?.objectTask(id)) ww.setModal({ t: "object", id });
      else if (tookNothing(used)) notify("There is nothing here for your tasks.");
    },
    enterRoom: (floorId, roomId) => {
      run?.enterRoom(floorId, roomId);
    },
  };
}

/** Everything a session is made with: the screen's settings and what it reports back. */
function sessionOptions(
  props: PlayScreenProps,
  canvas: HTMLCanvasElement,
  minimap: HTMLCanvasElement,
  set: SessionSetters,
  latest: { readonly current: PlayScreenProps },
): SessionOptions {
  return {
    canvas,
    minimap,
    quality: props.graphics.quality,
    lowWalls: props.graphics.lowWalls,
    cameraRotationSpeed: props.graphics.cameraRotationSpeed,
    perfStats: props.graphics.perfStats,
    fpsCap: props.graphics.fpsCap,
    style: props.graphics.style,
    seed: props.seed,
    start: props.start,
    testing: props.testing,
    scene: props.scene,
    ...runHooks(set),
    onPerf: props.onPerf,
    onSlow: (fps) => {
      latest.current.onDiagnostic?.(`Slow frames: ${fps.toFixed(0)} a second.`);
      latest.current.onNotify?.("info", SLOW_NOTICE, {
        label: "Display",
        run: set.openDisplay,
      });
    },
    onSpot: set.openSpot,
    onExitDoor: set.openExit,
    onManual: set.manual,
    ...greetingHooks(set),
    onSound: set.sound,
    onSee: set.see,
    onPickup: set.pickup,
    onEnterRoom: set.enterRoom,
    stats: set.recap.stats,
    onDayEnd: set.recap.onDayEnd,
    dayLengthMinutes: workdayMinutes(props),
    daylight: !props.world?.scenario?.challenge,
    speed: props.speed,
    onHud: set.setHud,
    onNotice: props.onNotice,
    onComputer: () => {
      set.setComputer(true);
    },
    onOpenMap: set.openMap,
  };
}

/** Creates the session once the canvases exist and keeps the canvas size in sync. */
function useGameSession(
  props: PlayScreenProps,
  canvas: { current: HTMLCanvasElement | null },
  minimap: { current: HTMLCanvasElement | null },
  session: { current: GameSession | undefined },
  set: SessionSetters,
): void {
  // Read when the session is made, which is after the loading screen (SCR-980).
  const held = useRef(set.popupOpen);
  held.current = set.popupOpen;
  const latest = useRef(props);
  latest.current = props;
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const left = (): boolean => cancelled;
    const began = performance.now();
    const steps = loadSteps(latest);
    const music = heldMusic(set.sound);
    const report = (fraction: number, label: string): void => {
      if (cancelled) return;
      set.setLoading({ fraction, label });
      steps.at(label);
    };
    const options = { seed: props.seed, start: props.start, scene: props.scene };
    void prepareSession(props.spec, options, report).then(async (prepared) => {
      if (cancelled || !canvas.current || !minimap.current) return;
      const s = new GameSession(
        props.spec,
        sessionOptions(
          props,
          canvas.current,
          minimap.current,
          { ...set, sound: music.hear },
          latest,
        ),
        prepared,
      );
      session.current = s;
      const view = canvas.current;
      const observer = new ResizeObserver(() => {
        s.resize(view.clientWidth, view.clientHeight);
      });
      observer.observe(view);
      s.resize(view.clientWidth, view.clientHeight);
      const drop = (): void => {
        observer.disconnect();
        s.dispose();
        session.current = undefined;
      };
      steps.at("Compiling the shaders…");
      await s.ready();
      // Left while the shaders compiled.
      if (left()) {
        drop();
        return;
      }
      steps.at("Drawing the first frame…");
      const lost = watchGraphics(view, latest);
      // A start popup holds the clock from the first frame, so it reads 9:00:00 (SCR-980).
      s.setPaused(held.current);
      s.start();
      // The loading screen stays until the first frame is drawn: the start popup waits for it.
      const stopWaiting = afterFirstFrame(() => {
        set.setLoading(undefined);
        music.start();
        steps.settle();
        const ms = Math.round(performance.now() - began);
        latest.current.onDiagnostic?.(`The office was ready in ${String(ms)} ms.`);
      });
      cleanup = () => {
        stopWaiting();
        lost();
        drop();
      };
    });
    return () => {
      cancelled = true;
      steps.end();
      cleanup?.();
    };
  }, [props.spec]);
}

/** How long the office must run before loading it counts as done: the first seconds still load. */
const SETTLE_MS = 5000;

/** Tells the app how far loading is, so that a crash can be placed (SCR-2380). */
function loadSteps(props: { readonly current: PlayScreenProps }): {
  readonly at: (step: string) => void;
  readonly settle: () => void;
  readonly end: () => void;
} {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let over = false;
  const end = (): void => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    props.current.onLoadStep?.(undefined);
  };
  return {
    at: (step) => {
      if (!over) props.current.onLoadStep?.(step);
    },
    settle: () => {
      if (over) return;
      props.current.onLoadStep?.("The first seconds");
      timer = setTimeout(end, SETTLE_MS);
    },
    end,
  };
}

/**
 * Keeps the floor's music back until the office is on screen: a decoded song takes 30 to 60 MB,
 * which should not come on top of building the scene (SCR-2382).
 */
function heldMusic(hear: (sound: SessionSound) => void): {
  readonly hear: (sound: SessionSound) => void;
  readonly start: () => void;
} {
  let started = false;
  let floor: SessionSound | undefined;
  return {
    hear: (sound) => {
      if (started || sound.t !== "floor") hear(sound);
      else floor = sound;
    },
    start: () => {
      started = true;
      if (floor) hear(floor);
    },
  };
}

const SLOW_NOTICE = "The game is running slowly. A lower Graphics quality may help.";

/**
 * A browser can take the graphics away from a page, which leaves the office frozen or blank: that
 * is said and logged (SCR-2324). Returns how to stop listening, before the session lets it go.
 */
function watchGraphics(
  canvas: HTMLCanvasElement,
  props: { readonly current: PlayScreenProps },
): () => void {
  const lost = (): void => {
    props.current.onDiagnostic?.("The browser took the graphics context away.");
    props.current.onNotice("The 3D view stopped. If it stays that way, exit and play again.");
  };
  canvas.addEventListener("webglcontextlost", lost);
  return () => {
    canvas.removeEventListener("webglcontextlost", lost);
  };
}

/** What the session reads from the run. */
function runHooks(set: SessionSetters) {
  const { access, perks, collected, explored, playerColor, playerMood, everythingKnown } = set;
  return { access, perks, collected, explored, playerColor, playerMood, everythingKnown };
}

/** The hellos the session reports: to the player, and between NPCs. */
function greetingHooks(set: SessionSetters) {
  return { onGreet: set.greet, onPeerGreet: set.peerGreet };
}
