import { type DebugInfo } from "../session/types";
import { useTeleportAsk } from "../TeleportConfirm";
import { type JSX } from "preact";
import { type HudState } from "../session/types";
import { type GameSession } from "../session";
import { useEffect, useState } from "preact/hooks";
import { type BuildingSpec } from "../../core";
import { FloorMap } from "../FloorMap";
import { type World } from "../../workweek";
import { ANONYMOUS_PLAYER, type PlayerCard } from "../CharacterSheet";
import { CharacterHud } from "../CharacterHud";
import { Tracker } from "../Tracker";
import { type Loading, type PlayScreenProps, type PlayWorkWeek } from "./types";
import { type useOverlayState } from "./overlays";
import { off } from "../../ui";
import { releaseSticks, stickView } from "../touch-controls";
import { controlsKind } from "../device-text";

const MINIMAP_PX = 200;
const LOADING = "The world is still loading.";

/** Simple loading screen with a progress bar while a building is prepared (human feedback 10). */
export function LoadingScreen(props: {
  readonly name: string;
  readonly loading: Loading;
}): JSX.Element {
  const percent = Math.round(props.loading.fraction * 100);
  return (
    <div
      class="play__loading"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <p class="play__loading-name">{props.name}</p>
      <div class="play__loading-bar">
        <div class="play__loading-fill" style={{ width: `${String(percent)}%` }} />
      </div>
      <p class="play__loading-label">{props.loading.label}</p>
    </div>
  );
}

/** Why each camera button is off, when it is. */
function cameraButtons(ready: boolean, firstPerson: boolean, locked: boolean) {
  const loading = !ready && LOADING;
  return {
    view: loading,
    reset: loading || (locked && !firstPerson && "Unlock the camera to reset it."),
    lock: loading || (firstPerson && "Not in first-person view."),
  };
}

/** The corner block: the view buttons at the very top, then the minimap with its labels. */
export function Corner(props: {
  readonly hud: HudState | undefined;
  readonly minimap: { current: HTMLCanvasElement | null };
  readonly session: { current: GameSession | undefined };
  /** A menu or window is open over the game: the joystick lets go. */
  readonly covered: boolean;
}): JSX.Element {
  const [showMap, setShowMap] = useState(true);
  const [firstPerson, setFirstPerson] = useState(false);
  const [locked, setLocked] = useState(false);
  const ready = props.hud !== undefined;
  const why = cameraButtons(ready, firstPerson, locked);
  const onReset = (): void => {
    props.session.current?.resetCamera();
  };
  const onFirstPerson = (): void => {
    const on = !firstPerson;
    props.session.current?.setFirstPerson(on);
    setFirstPerson(on);
  };
  const onLock = (on: boolean): void => {
    setLocked(on);
    props.session.current?.setCameraLock(on);
  };
  return (
    <>
      {/* Outside the corner: its zoom would move a joystick placed in screen pixels. */}
      {firstPerson ? <FloatingStick covered={props.covered} /> : null}
      <div class="play__corner">
        <div class="play__icons">
          <IconButton
            label={firstPerson ? "Third-person view" : "First-person view"}
            pressed={firstPerson}
            why={why.view}
            onClick={onFirstPerson}
            path="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
          />
          <IconButton
            label="Reset camera"
            why={why.reset}
            onClick={onReset}
            path="M4 12a8 8 0 1 1 3 6.2M4 19v-5h5"
          />
          <IconButton
            label={locked ? "Unlock camera" : "Lock camera behind the player"}
            pressed={locked}
            why={why.lock}
            onClick={() => {
              onLock(!locked);
            }}
            path={
              locked
                ? "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"
                : "M7 11V8a5 5 0 0 1 9.5-2M5 11h14v9H5z"
            }
          />
          <IconButton
            label={showMap ? "Hide minimap" : "Show minimap"}
            pressed={!showMap}
            onClick={() => {
              setShowMap((m) => !m);
            }}
            path={showMap ? "M3 5h18v14H3zM8 5v14M16 5v14" : "M3 5h18v14H3zM4 4l16 16"}
          />
        </div>
        <Minimap
          canvas={props.minimap}
          shown={showMap}
          floor={props.hud?.floorName}
          room={props.hud?.roomLabel}
        />
        {props.hud?.debug ? <DebugOverlay info={props.hud.debug} /> : null}
      </div>
    </>
  );
}

/** Performance stats, under the minimap, moving up when it is hidden (SCR-1912). */
function DebugOverlay({ info }: { readonly info: DebugInfo }): JSX.Element {
  return (
    <pre class="play__debug" aria-label="Performance overlay">
      {[
        `fps    ${info.fps.toFixed(0)}`,
        `frame  ${info.frameMs.toFixed(1)} ms`,
        `tick   ${info.tickMs.toFixed(2)} ms`,
        `floor  ${info.floorLoadMs === undefined ? "–" : `${info.floorLoadMs.toFixed(0)} ms load`}`,
        `draws  ${String(info.drawCalls)}`,
        `tris   ${String(info.triangles)}`,
        `cell   ${info.cellFlags}`,
      ].join("\n")}
    </pre>
  );
}

/** The minimap, its floor named at the top inside the frame and the room at the bottom. */
function Minimap(props: {
  readonly canvas: { current: HTMLCanvasElement | null };
  readonly shown: boolean;
  readonly floor: string | undefined;
  readonly room: string | undefined;
}): JSX.Element {
  return (
    <div class="play__minimap-frame">
      <canvas
        ref={props.canvas}
        class="play__minimap"
        width={MINIMAP_PX}
        height={MINIMAP_PX}
        hidden={!props.shown}
        aria-label="Minimap. Click to open the floor map."
      />
      {props.floor !== undefined ? (
        <span class="play__floor" aria-live="polite">
          {props.floor}
        </span>
      ) : null}
      {props.room ? (
        <span class="play__room" aria-live="polite">
          {props.room}
        </span>
      ) : null}
    </div>
  );
}

/** Hides and shows the task tracker, as the minimap's button does the minimap (SCR-1030). */
function TrackerToggle(props: {
  readonly shown: boolean;
  readonly setShown: (on: boolean) => void;
}): JSX.Element {
  return (
    <IconButton
      label={props.shown ? "Hide task tracker" : "Show task tracker"}
      pressed={!props.shown}
      onClick={() => {
        props.setShown(!props.shown);
      }}
      path={props.shown ? "M4 6l2 2 3-3M12 7h8M4 16l2 2 3-3M12 17h8" : "M12 7h8M12 17h8M4 4l16 16"}
    />
  );
}

/** A small square button with a line icon (no hotkey); `pressed` shows it as switched on. */
function IconButton(props: {
  readonly label: string;
  readonly path: string;
  readonly onClick: () => void;
  readonly pressed?: boolean;
  /** Why the button is off. */
  readonly why?: string | false | undefined;
}): JSX.Element {
  return (
    <button
      type="button"
      class="play__icon-button"
      title={props.label}
      aria-label={props.label}
      aria-pressed={props.pressed}
      {...off(props.why)}
      onClick={props.onClick}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path
          d={props.path}
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  );
}

/** The full-floor map, while not paused. */
export function Popups(props: {
  readonly spec: BuildingSpec;
  readonly session: GameSession | undefined;
  readonly bigMap: boolean;
  readonly setBigMap: (open: boolean) => void;
  readonly paused: boolean;
}): JSX.Element | null {
  const { session } = props;
  if (!session || !props.bigMap || props.paused) return null;
  return (
    <FloorMap
      spec={props.spec}
      session={session}
      onClose={() => {
        props.setBigMap(false);
      }}
    />
  );
}

/** The hint of what is usable from here. */
export function Hud(props: {
  readonly hud: HudState | undefined;
  /** Auto play does the clicking, so the bar saying what to click goes (SCR-1221). */
  readonly autoPlaying: boolean;
  readonly session: { current: GameSession | undefined };
}): JSX.Element | null {
  const { hud } = props;
  if (!hud) return null;
  return (
    <>
      {hud.hint && !props.autoPlaying ? (
        <div aria-live="polite">
          <button
            type="button"
            class="play__hint"
            // Keeps the keyboard with the game after a press.
            onMouseDown={(e) => {
              e.preventDefault();
            }}
            onClick={() => {
              props.session.current?.useNearby();
            }}
          >
            {controlsKind() === "touch" ? hud.hint : `${hud.hint} (F)`}
          </button>
        </div>
      ) : null}
    </>
  );
}

/**
 * The floating joystick of first person (SCR-2470): it shows where the thumb landed on the left
 * half and fades when let go. The touches themselves are read in `touch-controls.ts`.
 */
function FloatingStick(props: { readonly covered: boolean }): JSX.Element {
  // A thumb still on it as a window opens must not leave the player walking.
  useEffect(() => {
    if (props.covered) releaseSticks();
  }, [props.covered]);
  const { on, base, knob } = stickView.value;
  return (
    <div
      class={on && !props.covered ? "play__stick play__stick--on" : "play__stick"}
      style={{ left: `${String(base[0])}px`, top: `${String(base[1])}px` }}
      aria-hidden="true"
    >
      <div
        class="play__stick-knob"
        style={{ transform: `translate(${String(knob[0])}px, ${String(knob[1])}px)` }}
      />
    </div>
  );
}

/** A workday so long, in real minutes, that its clock does not move: a Challenge's. */
const NO_CLOCK_MINUTES = 1e7;

/** Real minutes of the workday: a Challenge has no time of day to run out of (SCR-1630). */
export function workdayMinutes(props: PlayScreenProps): number | undefined {
  return props.world?.scenario?.challenge ? NO_CLOCK_MINUTES : props.dayLengthMinutes;
}

/** The 9to5 clock at the bottom: day, ticking digital time and the workday's progress (#29). */
export function DayClock({
  clock,
  front = false,
}: {
  readonly clock: NonNullable<HudState["clock"]>;
  /** A Menu window is up and time runs on: the bar stands over its backdrop (SCR-2360). */
  readonly front?: boolean;
}): JSX.Element {
  const pct = Math.floor(clock.progress * 100);
  return (
    <div
      class={front ? "play__clock play__clock--front" : "play__clock"}
      role="timer"
      aria-label={`${clock.dayName} ${clock.labelSeconds}`}
    >
      <span class="play__clock-time">
        {clock.dayName} {clock.labelSeconds}
      </span>
      <span class="play__clock-bar" aria-hidden="true">
        <span class="play__clock-fill" style={{ width: `${pct}%` }} />
      </span>
      <span class="play__clock-pct">{pct}%</span>
    </div>
  );
}

/** Who the player is in the scenario being played. */
export function playerCard(world: World | undefined): PlayerCard {
  const p = world?.scenario?.player;
  return p ? { name: p.name, title: p.title, person: p.person } : ANONYMOUS_PLAYER;
}

/** The character block at the top left and the tracker under it, once the session is up. */
export function PlayerHud(props: {
  readonly hud: HudState | undefined;
  readonly world: World | undefined;
  readonly ww: PlayWorkWeek;
  readonly o: ReturnType<typeof useOverlayState>;
  readonly session: { current: GameSession | undefined };
}): JSX.Element | null {
  const { run, setModal } = props.ww;
  const askTeleport = useTeleportAsk();
  if (!props.hud) return null;
  return (
    <>
      <CharacterHud
        player={playerCard(props.world)}
        run={run}
        onOpenSheet={() => {
          props.o.setSheetOpen(true);
        }}
        below={run ? <TrackerToggle {...props.o.tracker} /> : null}
        onComputer={() => {
          props.ww.setComputer(true);
        }}
        onWalkBack={() => {
          props.session.current?.walkToComputer();
        }}
        teleportState={() => {
          const t = props.session.current?.computerTeleport();
          return t
            ? { why: t.why, ticks: t.wait > 0 }
            : { why: "Needs the perk Back to Work or Room Hop.", ticks: false };
        }}
        onTeleport={() => {
          const perk = props.session.current?.computerTeleport()?.perk;
          if (!perk) return;
          askTeleport(perk, () => {
            props.session.current?.teleportToComputer();
          });
        }}
      />
      {run && props.o.tracker.shown ? (
        <Tracker
          run={run}
          onOpen={() => {
            setModal({ t: "tasks" });
          }}
        />
      ) : null}
    </>
  );
}
