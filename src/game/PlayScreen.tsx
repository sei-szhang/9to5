import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { BuildingSpec } from "../core";
import type { QualityPreset } from "../render";
import type { FloorChoice } from "../sim";
import { Button, Segmented, Switch } from "../ui";
import "./play.css";
import { FloorMap } from "./FloorMap";
import type { ObjectAction } from "./object-info";
import { ComputerScreen, type ChatPort } from "./ComputerScreen";
import {
  GameSession,
  type DebugInfo,
  type HudState,
  type ObjectMenu,
  type SessionOptions,
<<<<<<< HEAD
  prepareSession,
=======
>>>>>>> origin/main
} from "./session";

/** Graphics settings the Play screen applies (doc 07 §8). */
export interface PlayGraphics {
  readonly quality: QualityPreset;
  readonly lowWalls: boolean;
  readonly minimap: boolean;
}

/** Props for {@link PlayScreen}. */
export interface PlayScreenProps {
  readonly spec: BuildingSpec;
  readonly graphics: PlayGraphics;
  readonly seed: number;
  /** Start room or "random" (see `SessionOptions.start`). */
  readonly start?: SessionOptions["start"];
  /** Real minutes per workday for the 9to5 clock; undefined = no clock (Free Play). */
  readonly dayLengthMinutes?: number | undefined;
  /** The LLM for the computer station's AI Chat app (issue #40). */
  readonly chat?: ChatPort | undefined;
  /** Saves graphics changes made from the pause menu. */
  readonly onGraphics: (graphics: PlayGraphics) => void;
  readonly onQuit: () => void;
  readonly onNotice: (text: string) => void;
}

const MINIMAP_PX = 200;
const QUALITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
] as const;

/**
 * Fullscreen Play mode (doc 08 §8): 3D view, minimap, HUD, floor picker,
 * pause menu (Esc) and the F3 overlay.
 */
export function PlayScreen(props: PlayScreenProps): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const minimap = useRef<HTMLCanvasElement>(null);
  const session = useRef<GameSession | undefined>(undefined);
  const [hud, setHud] = useState<HudState | undefined>(undefined);
  const [paused, setPaused] = useState(false);
  const [graphics, changeGraphics] = useGraphics(props, session);
  const [showMap, setShowMap] = useState(props.graphics.minimap);
  const [menu, setMenu] = useState<ObjectMenu | undefined>(undefined);
  const [bigMap, setBigMap] = useState(false);
  const [computer, setComputer] = usePausingComputer(session, paused);
  const [loading, setLoading] = useState<Loading | undefined>(FIRST_LOADING);
  useGameSession(props, canvas, minimap, session, { setHud, setMenu, setComputer, setLoading });
  usePlayKeys(
    session,
    { menu: menu !== undefined, bigMap },
    { setMenu, setPaused, setShowMap, setBigMap },
  );

  return (
    <div class="play">
      <canvas ref={canvas} class="play__view" aria-label={`3D view of ${props.spec.name}`} />
      {loading ? <LoadingScreen name={props.spec.name} loading={loading} /> : null}
      <Corner hud={hud} minimap={minimap} showMap={showMap} />
      {hud ? <Hud hud={hud} /> : null}
      {paused ? null : (
        <Popups
          spec={props.spec}
          session={session.current}
          bigMap={bigMap}
          menu={menu}
          onCloseMap={() => {
            setBigMap(false);
          }}
          onCloseMenu={() => {
            setMenu(undefined);
          }}
        />
      )}
      <DayAndComputer
        hud={hud}
        computer={computer}
        chat={props.chat}
        onCloseComputer={setComputer}
      />
      <div class="play__fade" style={{ opacity: hud?.fade ?? 1 }} aria-hidden="true" />
      {hud?.choice && !paused ? (
        <FloorPicker
          choice={hud.choice}
          onPick={(floorId) => {
            session.current?.chooseFloor(floorId);
          }}
        />
      ) : null}
      {hud?.debug ? <DebugOverlay info={hud.debug} /> : null}
      <TopButtons
        onMap={() => {
          setMenu(undefined);
          setBigMap(true);
        }}
        onMenu={() => {
          setPaused(true);
        }}
      />
      {paused ? (
        <PauseMenu
          name={props.spec.name}
          graphics={graphics}
          onGraphics={changeGraphics}
          onResume={() => {
            setPaused(false);
          }}
          onQuit={props.onQuit}
        />
      ) : null}
    </div>
  );
}

/** Which overlays are open, for the play keys. */
interface OpenOverlays {
  readonly menu: boolean;
  readonly bigMap: boolean;
}

/** Setters the play keys use. */
interface PlayKeySetters {
  readonly setMenu: (menu: ObjectMenu | undefined) => void;
  readonly setPaused: (update: (p: boolean) => boolean) => void;
  readonly setShowMap: (update: (m: boolean) => boolean) => void;
  readonly setBigMap: (update: (m: boolean) => boolean) => void;
}

/**
 * Esc closes the full-floor map, then the object menu, then the floor picker, else toggles
 * pause; M toggles the minimap; Tab the full-floor map (issue #23).
 */
function usePlayKeys(
  session: { current: GameSession | undefined },
  open: OpenOverlays,
  set: PlayKeySetters,
): void {
  const current = useRef(open);
  current.current = open;
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === "Escape") {
        if (current.current.bigMap) set.setBigMap(() => false);
        else if (current.current.menu) set.setMenu(undefined);
        else if (session.current?.sim.choice) session.current.chooseFloor(undefined);
        else set.setPaused((p) => !p);
      } else if (e.code === "Tab") {
        e.preventDefault();
        if (e.repeat) return;
        set.setMenu(undefined);
        set.setBigMap((m) => !m);
      } else if (e.code === "KeyM" && !e.repeat && !isTyping(e)) {
        set.setShowMap((m) => !m);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return t?.tagName === "INPUT" || t?.tagName === "TEXTAREA";
}

/** Graphics state that also applies to the running session and is saved. */
function useGraphics(
  props: PlayScreenProps,
  session: { current: GameSession | undefined },
): [PlayGraphics, (next: PlayGraphics) => void] {
  const [graphics, setGraphics] = useState(props.graphics);
  const change = (next: PlayGraphics): void => {
    setGraphics(next);
    session.current?.applyGraphics(next.quality, next.lowWalls);
    props.onGraphics(next);
  };
  return [graphics, change];
}

const FIRST_LOADING: Loading = { fraction: 0.1, label: "Loading…" };

/** Loading progress: a fraction 0–1 and what is happening. */
export interface Loading {
  readonly fraction: number;
  readonly label: string;
}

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

interface SessionSetters {
  readonly setHud: (hud: HudState) => void;
  readonly setMenu: (menu: ObjectMenu | undefined) => void;
  readonly setComputer: (open: boolean) => void;
  readonly setLoading: (loading: Loading | undefined) => void;
}

/** Creates the session once the canvases exist and keeps the canvas size in sync. */
function useGameSession(
  props: PlayScreenProps,
  canvas: { current: HTMLCanvasElement | null },
  minimap: { current: HTMLCanvasElement | null },
  session: { current: GameSession | undefined },
  set: SessionSetters,
): void {
  useEffect(() => {
<<<<<<< HEAD
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const report = (fraction: number, label: string): void => {
      if (!cancelled) set.setLoading({ fraction, label });
    };
    void prepareSession(props.spec, { seed: props.seed, start: props.start }, report).then(
      (prepared) => {
        if (cancelled || !canvas.current || !minimap.current) return;
        const s = new GameSession(
          props.spec,
          {
            canvas: canvas.current,
            minimap: minimap.current,
            quality: props.graphics.quality,
            lowWalls: props.graphics.lowWalls,
            seed: props.seed,
            start: props.start,
            dayLengthMinutes: props.dayLengthMinutes,
            onHud: set.setHud,
            onNotice: props.onNotice,
            onObjectMenu: set.setMenu,
            onComputer: () => {
              set.setComputer(true);
            },
          },
          prepared,
        );
        session.current = s;
        const view = canvas.current;
        const observer = new ResizeObserver(() => {
          s.resize(view.clientWidth, view.clientHeight);
        });
        observer.observe(view);
        s.resize(view.clientWidth, view.clientHeight);
        s.start();
        set.setLoading(undefined);
        cleanup = () => {
          observer.disconnect();
          s.dispose();
          session.current = undefined;
        };
=======
    if (!canvas.current || !minimap.current) return undefined;
    const s = new GameSession(props.spec, {
      canvas: canvas.current,
      minimap: minimap.current,
      quality: props.graphics.quality,
      lowWalls: props.graphics.lowWalls,
      seed: props.seed,
      start: props.start,
      dayLengthMinutes: props.dayLengthMinutes,
      onHud: setHud,
      onNotice: props.onNotice,
      onObjectMenu: setMenu,
      onComputer: () => {
        setComputer(true);
>>>>>>> origin/main
      },
    );
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [props.spec]);
}

/** Floor and room name sit on top of the minimap as one corner block (D-057). */
function Corner(props: {
  readonly hud: HudState | undefined;
  readonly minimap: { current: HTMLCanvasElement | null };
  readonly showMap: boolean;
}): JSX.Element {
  return (
    <div class="play__corner">
      {props.hud ? <Place hud={props.hud} /> : null}
      <canvas
        ref={props.minimap}
        class="play__minimap"
        width={MINIMAP_PX}
        height={MINIMAP_PX}
        hidden={!props.showMap}
        aria-label="Minimap. Click to walk there."
      />
    </div>
  );
}

/** The full-floor map and the object info menu, while not paused. */
function Popups(props: {
  readonly spec: BuildingSpec;
  readonly session: GameSession | undefined;
  readonly bigMap: boolean;
  readonly menu: ObjectMenu | undefined;
  readonly onCloseMap: () => void;
  readonly onCloseMenu: () => void;
}): JSX.Element | null {
  const { session, menu } = props;
  if (!session) return null;
  if (props.bigMap) {
    return <FloorMap spec={props.spec} session={session} onClose={props.onCloseMap} />;
  }
  if (!menu) return null;
  return (
    <ObjectMenuPopup
      menu={menu}
      onAction={(action) => {
        session.runObjectAction(menu.info, action);
      }}
      onClose={props.onCloseMenu}
    />
  );
}

/** Map and Menu buttons in the top-right corner. */
function TopButtons(props: { readonly onMap: () => void; readonly onMenu: () => void }) {
  return (
    <div class="play__top-buttons">
      <button type="button" class="play__pause-button" onClick={props.onMap}>
        Map <kbd>Tab</kbd>
      </button>
      <button type="button" class="play__pause-button" onClick={props.onMenu}>
        Menu <kbd>Esc</kbd>
      </button>
    </div>
  );
}

function Place({ hud }: { readonly hud: HudState }): JSX.Element {
  return (
    <div class="play__place" aria-live="polite">
      <span class="play__floor">{hud.floorName}</span>
      {hud.roomLabel ? <span class="play__room">{hud.roomLabel}</span> : null}
    </div>
  );
}

function Hud({ hud }: { readonly hud: HudState }): JSX.Element {
  return (
    <div class="play__hud" aria-live="polite">
      {hud.hint ? <div class="play__hint">{hud.hint}</div> : null}
      <div class="play__keys">
        WASD or click to walk · Shift hurry · Right-drag turn · Home reset · E use · M minimap · Tab
        map · F3 stats
      </div>
    </div>
  );
}

/** Info menu of a clicked object (SCR-020): what it is, where, its state, then actions. */
function ObjectMenuPopup(props: {
  readonly menu: ObjectMenu;
  readonly onAction: (action: ObjectAction["id"]) => void;
  readonly onClose: () => void;
}): JSX.Element {
  const { info, x, y } = props.menu;
  // Keep the 240 px wide menu inside the window.
  const left = Math.max(8, Math.min(x + 12, window.innerWidth - 248));
  const top = Math.max(8, Math.min(y + 12, window.innerHeight - 220));
  return (
    <div
      class="play__menu"
      role="dialog"
      aria-label={info.title}
      style={{ left: `${String(left)}px`, top: `${String(top)}px` }}
    >
      <h2 class="play__menu-title">{info.title}</h2>
      <ul class="play__menu-lines">
        {info.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div class="play__menu-actions">
        {info.actions.map((a, i) => (
          <Button
            key={a.id}
            variant={i === 0 ? "primary" : "secondary"}
            autoFocus={i === 0}
            onClick={() => {
              props.onAction(a.id);
            }}
          >
            {a.label}
          </Button>
        ))}
        <Button variant="ghost" onClick={props.onClose}>
          Close <kbd>Esc</kbd>
        </Button>
      </div>
    </div>
  );
}

function FloorPicker({
  choice,
  onPick,
}: {
  readonly choice: FloorChoice;
  readonly onPick: (floorId: string | undefined) => void;
}): JSX.Element {
  const title = choice.kind === "elevator" ? "Which floor?" : `${choice.name}: up or down?`;
  return (
    <div class="play__dialog" role="dialog" aria-modal="true" aria-label={title}>
      <h2>{title}</h2>
      <div class="play__floors">
        {[...choice.options]
          .sort((a, b) => b.level - a.level)
          .map((o) => (
            <Button
              key={o.floorId}
              variant="primary"
              disabled={o.floorId === choice.currentFloorId}
              onClick={() => {
                onPick(o.floorId);
              }}
            >
              {o.direction === "up" ? "↑ " : o.direction === "down" ? "↓ " : ""}
              {o.name}
            </Button>
          ))}
      </div>
      <Button
        variant="ghost"
        onClick={() => {
          onPick(undefined);
        }}
      >
        Stay here <kbd>Esc</kbd>
      </Button>
    </div>
  );
}

function PauseMenu(props: {
  readonly name: string;
  readonly graphics: PlayGraphics;
  readonly onGraphics: (g: PlayGraphics) => void;
  readonly onResume: () => void;
  readonly onQuit: () => void;
}): JSX.Element {
  const g = props.graphics;
  return (
    <div class="play__scrim">
      <div
        class="play__dialog play__dialog--pause"
        role="dialog"
        aria-modal="true"
        aria-label="Paused"
      >
        <h2>Paused</h2>
        <p class="play__dialog-sub">{props.name}</p>
        <Segmented
          name="play-quality"
          legend="Graphics quality"
          value={g.quality}
          options={QUALITY_OPTIONS}
          onChange={(quality) => {
            props.onGraphics({ ...g, quality });
          }}
        />
        <Switch
          id="play-low-walls"
          label="Low walls everywhere"
          checked={g.lowWalls}
          onChange={(lowWalls) => {
            props.onGraphics({ ...g, lowWalls });
          }}
        />
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onResume} autoFocus>
            Resume
          </Button>
          <Button variant="secondary" onClick={props.onQuit}>
            Quit to menu
          </Button>
        </div>
      </div>
    </div>
  );
}

function DebugOverlay({ info }: { readonly info: DebugInfo }): JSX.Element {
  return (
    <pre class="play__debug" aria-label="Performance overlay">
      {[
        `fps    ${info.fps.toFixed(0)}`,
        `frame  ${info.frameMs.toFixed(1)} ms`,
        `tick   ${info.tickMs.toFixed(2)} ms`,
        `draws  ${String(info.drawCalls)}`,
        `tris   ${String(info.triangles)}`,
        `cell   ${info.cellFlags}`,
      ].join("\n")}
    </pre>
  );
}

/** The 9to5 clock at the bottom: day, ticking digital time and the workday's progress (#29). */
function DayClock({ clock }: { readonly clock: NonNullable<HudState["clock"]> }): JSX.Element {
  const pct = Math.floor(clock.progress * 100);
  return (
    <div class="play__clock" role="timer" aria-label={`${clock.dayName} ${clock.label}`}>
      <span class="play__clock-time">
        {clock.dayName} {clock.label}
      </span>
      <span class="play__clock-bar" aria-hidden="true">
        <span class="play__clock-fill" style={{ width: `${pct}%` }} />
      </span>
      <span class="play__clock-pct">{pct}%</span>
    </div>
  );
}

/** The 9to5 clock and, when open, the computer station's screen (issues #29, #40). */
function DayAndComputer(props: {
  readonly hud: HudState | undefined;
  readonly computer: boolean;
  readonly chat: ChatPort | undefined;
  readonly onCloseComputer: (open: boolean) => void;
}): JSX.Element {
  return (
    <>
      {props.hud?.clock ? <DayClock clock={props.hud.clock} /> : null}
      {props.computer ? (
        <ComputerScreen
          chat={props.chat}
          onClose={() => {
            props.onCloseComputer(false);
          }}
        />
      ) : null}
    </>
  );
}

/** Computer screen state; the simulation holds while it or the pause menu is open (#40). */
function usePausingComputer(
  session: { current: GameSession | undefined },
  paused: boolean,
): [boolean, (open: boolean) => void] {
  const [computer, setComputer] = useState(false);
  useEffect(() => {
    session.current?.setPaused(paused || computer);
  }, [paused, computer]);
  return [computer, setComputer];
}
