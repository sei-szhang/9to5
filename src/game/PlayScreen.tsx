import type { ComponentChildren, JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { BuildingSpec, LlmMessage } from "../core";
import type { QualityPreset } from "../render";
import type { FloorChoice } from "../sim";
import { Button } from "../ui";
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
  prepareSession,
} from "./session";
import type { SessionScene } from "./workweek-scene";
import type { Scenario } from "../workweek";
import {
  useWorkWeekRun,
  WorkWeekLayer,
  workWeekApps,
  type WorkWeekModal,
  type WorkWeekNotify,
} from "./WorkWeekLayer";
import type { ComputerApp } from "./ComputerScreen";
import { RunStats } from "./run-stats";
import {
  applySave,
  QuitButton,
  SavesList,
  Scorecard,
  useRunSaves,
  type RunSave,
  type RunSaves,
} from "./Scorecard";
import { ChatLayer } from "./ChatLayer";
import type { ChatPerson } from "./chat";

/** Graphics settings the Play screen applies (doc 07 §8). */
export interface PlayGraphics {
  readonly quality: QualityPreset;
  readonly lowWalls: boolean;
  readonly cameraRotationSpeed: number;
  readonly perfStats: boolean;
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
  /** Work Week furnishings, coworkers and start computer (SCR-033). */
  readonly scene?: SessionScene | undefined;
  /** The Work Week scenario whose run this screen plays (Inbox, tasks, coworkers). */
  readonly scenario?: Scenario | undefined;
  /** The full settings form shown in the pause menu (human feedback); saved settings come back as props. */
  readonly settingsPanel?: ComponentChildren;
  /** Version line shown in the pause menu. */
  readonly version?: string;
  readonly onQuit: () => void;
  /** Mail and reward notifications, with the other notifications (bottom right). */
  readonly onNotify?: ((kind: "mail" | "reward", text: string) => void) | undefined;
  readonly onNotice: (text: string) => void;
}

const MINIMAP_PX = 200;

/**
 * Fullscreen Play mode (doc 08 §8): 3D view, minimap, HUD, floor picker,
 * pause menu (Esc) with settings and controls, and the optional performance overlay.
 */
export function PlayScreen(props: PlayScreenProps): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const minimap = useRef<HTMLCanvasElement>(null);
  const session = useRef<GameSession | undefined>(undefined);
  const [hud, setHud] = useState<HudState | undefined>(undefined);
  const [paused, setPaused] = useState(false);
  const [showMap, setShowMap] = useState(true);
  useApplyGraphics(props.graphics, session);
  const [menu, setMenu] = useState<ObjectMenu | undefined>(undefined);
  const [bigMap, setBigMap] = useState(false);
  const ww = usePlayWorkWeek(props, session, paused);
  const [loading, setLoading] = useState<Loading | undefined>(FIRST_LOADING);
  const recap = useRecap(ww, session, () => {
    setMenu(undefined);
    setBigMap(false);
    setPaused(false);
  });
  const openMap = (): void => {
    setMenu(undefined);
    setBigMap(true);
  };
  useGameSession(props, canvas, minimap, session, {
    setHud,
    setMenu,
    setComputer: ww.setComputer,
    setLoading,
    openMap,
    openSpot: (id) => {
      recap.stats.talkedTo(id);
      ww.openSpot(id);
    },
    recap,
  });
  usePlayKeys(
    session,
    { menu: menu !== undefined, bigMap, dayEnd: recap.dayEnd !== undefined },
    { setMenu, setPaused, setShowMap, setBigMap },
  );

  return (
    <div class="play">
      <canvas ref={canvas} class="play__view" aria-label={`3D view of ${props.spec.name}`} />
      <LoadingFor name={props.spec.name} loading={loading} hud={hud} />
      <Corner hud={hud} minimap={minimap} showMap={showMap} setShowMap={setShowMap} />
      {hud ? <Hud hud={hud} /> : null}
      {paused ? null : (
        <Popups
          spec={props.spec}
          session={session.current}
          bigMap={bigMap}
          menu={menu}
          setBigMap={setBigMap}
          setMenu={setMenu}
        />
      )}
      <PlayChat
        props={props}
        session={session}
        ww={ww}
        recap={recap}
        blocked={paused || bigMap || menu !== undefined || hud?.choice !== undefined}
      />
      <DayAndComputer
        hud={hud}
        computer={ww.computer}
        chat={countedChat(props.chat, recap.countAi)}
        ww={ww}
        paused={paused}
        session={session}
        recap={recap}
        notify={props.onNotify}
        onCloseComputer={ww.setComputer}
      />
      <div class="play__fade" style={{ opacity: hud?.fade ?? 1 }} aria-hidden="true" />
      <PickerAndStats hud={hud} paused={paused} session={session} />
      <TopButtons onMap={openMap} setPaused={setPaused} />
      <RecapCard recap={recap} run={ww.run} session={session} onQuit={props.onQuit} />
      {paused ? <PauseFor props={props} setPaused={setPaused} recap={recap} /> : null}
    </div>
  );
}

/** End-of-day state: the counters, the saves, the day whose scorecard is up (SCR-039). */
interface Recap {
  readonly stats: RunStats;
  readonly saves: RunSaves;
  readonly dayEnd: number | undefined;
  readonly onDayEnd: (day: number) => void;
  readonly setDayEnd: (day: number | undefined) => void;
  /** Resumes a save, or the start of the run with undefined. */
  readonly resume: (save: RunSave | undefined) => void;
  /** Counts one AI reply (AI Chat or a coworker's chat answer) on the run and today's column. */
  readonly countAi: () => void;
}

/** Counters, saves and the end-of-day scorecard of the run on screen (human feedback 26). */
function useRecap(
  ww: PlayWorkWeek,
  session: { current: GameSession | undefined },
  closeAll: () => void,
): Recap {
  const stats = useMemo(() => new RunStats(), []);
  const saves = useRunSaves(ww.run, stats, () => session.current?.discovery.toJSON());
  const [dayEnd, setDayEnd] = useState<number | undefined>(undefined);
  const run = useRef(ww.run);
  run.current = ww.run;
  return {
    stats,
    saves,
    dayEnd,
    setDayEnd,
    countAi: () => {
      run.current?.countAiMessage();
      stats.aiReplies(1);
    },
    onDayEnd: (day) => {
      stats.endDay(run.current?.reputation);
      closeAll();
      setDayEnd(day);
    },
    resume: (save) => {
      const target = save ?? saves.start;
      applySave(target, ww.run, stats);
      if (target.discovery) session.current?.restoreDiscovery(target.discovery);
      session.current?.restartAt(target.day);
      setDayEnd(undefined);
      ww.setModal(undefined);
      ww.setComputer(false);
      closeAll();
    },
  };
}

/** The scorecard while a day has ended. */
function RecapCard(props: {
  readonly recap: Recap;
  readonly run: PlayWorkWeek["run"];
  readonly session: { current: GameSession | undefined };
  readonly onQuit: () => void;
}): JSX.Element | null {
  const { recap } = props;
  const day = recap.dayEnd;
  if (day === undefined) return null;
  return (
    <Scorecard
      day={day}
      stats={recap.stats}
      run={props.run}
      saved={recap.saves.list.some((x) => x.day === day + 1)}
      saveCount={recap.saves.list.length}
      onSave={() => {
        recap.saves.save(day);
      }}
      onNextDay={() => {
        recap.setDayEnd(undefined);
        props.session.current?.nextDay();
      }}
      onRestart={() => {
        recap.resume(undefined);
      }}
      onQuit={props.onQuit}
    />
  );
}

/** Enter-to-chat: bubbles, the chat log and coworker replies. */
function PlayChat(props: {
  readonly props: PlayScreenProps;
  readonly session: { current: GameSession | undefined };
  readonly ww: PlayWorkWeek;
  /** Counts each coworker LLM reply; no chat while its scorecard is up. */
  readonly recap: Recap;
  /** The pause menu, full map, object menu or floor choice is open. */
  readonly blocked: boolean;
}): JSX.Element {
  const { ww, recap } = props;
  const { chat, scene } = props.props;
  const people = useMemo(() => chatPeople(scene), [scene]);
  return (
    <ChatLayer
      llm={chat}
      people={people}
      spot={() => props.session.current?.chatSpot()}
      speak={(who, text) => {
        props.session.current?.setSpeech(who, text);
      }}
      onAiMessage={recap.countAi}
      busy={props.blocked || recap.dayEnd !== undefined || ww.modal !== undefined || ww.computer}
    />
  );
}

/** The coworkers chat can reach: who they are and where they stand. */
function chatPeople(scene: SessionScene | undefined): ChatPerson[] {
  return (scene?.decor.coworkers ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    personality: c.personality.label,
    floorId: c.floorId,
    roomId: c.roomId,
    position: c.position,
  }));
}

/** The AI Chat port, counting each reply as an AI message (run and scorecard). */
function countedChat(chat: ChatPort | undefined, count: () => void): ChatPort | undefined {
  if (!chat) return chat;
  return {
    ...chat,
    send: async (messages, signal) => {
      const reply = await chat.send(messages, signal);
      count();
      return reply;
    },
  };
}

/** The pause menu for this screen. */
function PauseFor(p: {
  readonly props: PlayScreenProps;
  readonly setPaused: (on: boolean) => void;
  readonly recap: Recap;
}): JSX.Element {
  return (
    <PauseMenu
      name={p.props.spec.name}
      version={p.props.version}
      settings={p.props.settingsPanel}
      saves={p.recap.saves.list}
      onLoad={p.recap.resume}
      onResume={() => {
        p.setPaused(false);
      }}
      onQuit={p.props.onQuit}
    />
  );
}

/** The floor picker (stairs/elevator) and the performance overlay. */
function PickerAndStats(props: {
  readonly hud: HudState | undefined;
  readonly paused: boolean;
  readonly session: { current: GameSession | undefined };
}): JSX.Element {
  const { hud } = props;
  return (
    <>
      {hud?.choice && !props.paused ? (
        <FloorPicker
          choice={hud.choice}
          onPick={(floorId) => {
            props.session.current?.chooseFloor(floorId);
          }}
        />
      ) : null}
      {hud?.debug ? <DebugOverlay info={hud.debug} /> : null}
    </>
  );
}

/** Which overlays are open, for the play keys. */
interface OpenOverlays {
  readonly menu: boolean;
  readonly bigMap: boolean;
  /** The end-of-day scorecard is up: Esc and Tab do nothing. */
  readonly dayEnd: boolean;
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
      if (current.current.dayEnd) return;
      if (e.code === "Escape") {
        if (isTyping(e)) return;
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

/** Applies saved display settings to the running session whenever they change. */
function useApplyGraphics(g: PlayGraphics, session: { current: GameSession | undefined }): void {
  useEffect(() => {
    session.current?.applyGraphics(g);
  }, [g.quality, g.lowWalls, g.cameraRotationSpeed, g.perfStats]);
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
  readonly openMap: () => void;
  readonly openSpot: (id: string) => void;
  readonly recap: Pick<Recap, "stats" | "onDayEnd">;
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
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const report = (fraction: number, label: string): void => {
      if (!cancelled) set.setLoading({ fraction, label });
    };
    const options = { seed: props.seed, start: props.start, scene: props.scene };
    void prepareSession(props.spec, options, report).then((prepared) => {
      if (cancelled || !canvas.current || !minimap.current) return;
      const s = new GameSession(
        props.spec,
        {
          canvas: canvas.current,
          minimap: minimap.current,
          quality: props.graphics.quality,
          lowWalls: props.graphics.lowWalls,
          cameraRotationSpeed: props.graphics.cameraRotationSpeed,
          perfStats: props.graphics.perfStats,
          seed: props.seed,
          start: props.start,
          scene: props.scene,
          onSpot: set.openSpot,
          stats: set.recap.stats,
          onDayEnd: set.recap.onDayEnd,
          dayLengthMinutes: props.dayLengthMinutes,
          onHud: set.setHud,
          onNotice: props.onNotice,
          onObjectMenu: set.setMenu,
          onComputer: () => {
            set.setComputer(true);
          },
          onOpenMap: set.openMap,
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
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [props.spec]);
}

/** The loading screen: the building at start, then each floor on its first visit (SCR-040). */
function LoadingFor(props: {
  readonly name: string;
  readonly loading: Loading | undefined;
  readonly hud: HudState | undefined;
}): JSX.Element | null {
  if (props.loading) return <LoadingScreen name={props.name} loading={props.loading} />;
  const floor = props.hud?.loadingFloor;
  if (floor === undefined) return null;
  return (
    <LoadingScreen name={props.name} loading={{ fraction: 0.6, label: `Loading ${floor}…` }} />
  );
}

/** Floor and room name sit on top of the minimap as one corner block (D-057). */
function Corner(props: {
  readonly hud: HudState | undefined;
  readonly minimap: { current: HTMLCanvasElement | null };
  readonly showMap: boolean;
  readonly setShowMap: (update: (m: boolean) => boolean) => void;
}): JSX.Element {
  return (
    <div class="play__corner">
      {props.hud ? <Place hud={props.hud} /> : null}
      <button
        type="button"
        class="play__minimap-toggle"
        aria-pressed={props.showMap}
        onClick={() => {
          props.setShowMap((m) => !m);
        }}
      >
        {props.showMap ? "Hide minimap" : "Show minimap"} <kbd>M</kbd>
      </button>
      <canvas
        ref={props.minimap}
        class="play__minimap"
        width={MINIMAP_PX}
        height={MINIMAP_PX}
        hidden={!props.showMap}
        aria-label="Minimap. Click to open the floor map."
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
  readonly setBigMap: (open: boolean) => void;
  readonly setMenu: (menu: ObjectMenu | undefined) => void;
}): JSX.Element | null {
  const { session, menu } = props;
  if (!session) return null;
  if (props.bigMap) {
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
  if (!menu) return null;
  return (
    <ObjectMenuPopup
      menu={menu}
      onAction={(action) => {
        session.runObjectAction(menu.info, action);
      }}
      onClose={() => {
        props.setMenu(undefined);
      }}
    />
  );
}

/** Map and Menu buttons in the bottom-left corner. */
function TopButtons(props: {
  readonly onMap: () => void;
  readonly setPaused: (on: boolean) => void;
}) {
  return (
    <div class="play__top-buttons">
      <button type="button" class="play__pause-button" onClick={props.onMap}>
        Map <kbd>Tab</kbd>
      </button>
      <button
        type="button"
        class="play__pause-button"
        onClick={() => {
          props.setPaused(true);
        }}
      >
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
    <>
      {/* Top left: EP, PP and needs (Work Week 1.2 fills this). */}
      <div class="play__stats" aria-live="polite" />
      {hud.hint ? (
        <div class="play__hint" aria-live="polite">
          {hud.hint}
        </div>
      ) : null}
    </>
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

/** Every control, shown on the pause menu's Controls page (human feedback). */
export const CONTROLS: readonly (readonly [string, string])[] = [
  ["WASD or arrow keys", "Move (relative to the camera)"],
  ["Click or tap", "Walk there"],
  ["Click", "Use what you click: computer, coworker, stairs or elevator"],
  ["Right-drag, or press and drag (touch)", "Turn the camera"],
  ["Mouse wheel, or pinch (touch)", "Zoom"],
  ["Home", "Reset the camera"],
  ["Tab, or click the minimap", "Open the floor map"],
  ["Q", "Open or close the task list"],
  ["M, or the minimap button", "Show or hide the minimap"],
  ["Enter", "Chat: type a line, Enter sends, Esc cancels"],
  ["Esc", "Close a map or dialog, else open this menu"],
];

type PauseTab = "game" | "settings" | "controls";

function PauseMenu(props: {
  readonly name: string;
  readonly version: string | undefined;
  readonly settings: ComponentChildren;
  readonly saves: readonly RunSave[];
  readonly onLoad: (save: RunSave | undefined) => void;
  readonly onResume: () => void;
  readonly onQuit: () => void;
}): JSX.Element {
  const [tab, setTab] = useState<PauseTab>("game");
  const tabs: readonly (readonly [PauseTab, string])[] = [
    ["game", "Game"],
    ...(props.settings ? ([["settings", "Settings"]] as const) : []),
    ["controls", "Controls"],
  ];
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
        <div class="play__pause-tabs" role="tablist">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              class={`play__pause-tab${tab === id ? " play__pause-tab--active" : ""}`}
              onClick={() => {
                setTab(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === "game" ? <SavesList saves={props.saves} onResume={props.onLoad} /> : null}
        {tab === "settings" ? <div class="play__pause-body">{props.settings}</div> : null}
        {tab === "controls" ? (
          <dl class="play__controls">
            {CONTROLS.map(([keys, what]) => (
              <div key={keys}>
                <dt>{keys}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onResume} autoFocus>
            Resume
          </Button>
          <QuitButton saves={props.saves.length} onQuit={props.onQuit} />
        </div>
        {props.version ? <p class="play__version muted">{props.version}</p> : null}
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
        `floor  ${info.floorLoadMs === undefined ? "–" : `${info.floorLoadMs.toFixed(0)} ms load`}`,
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

/** Work Week state of the Play screen: the run, its open panel and the computer. */
interface PlayWorkWeek {
  readonly run: ReturnType<typeof useWorkWeekRun>;
  readonly modal: WorkWeekModal | undefined;
  readonly setModal: (m: WorkWeekModal | undefined) => void;
  readonly computer: boolean;
  readonly setComputer: (open: boolean) => void;
  /** Opens a coworker's panel. */
  readonly openSpot: (id: string) => void;
}

/** The run, the open Work Week panel, and the computer; the clock holds while either is open. */
function usePlayWorkWeek(
  props: PlayScreenProps,
  session: { current: GameSession | undefined },
  paused: boolean,
): PlayWorkWeek {
  const run = useWorkWeekRun(props.scenario, props.seed);
  const [modal, setModal] = useState<WorkWeekModal | undefined>(undefined);
  const [computer, setComputer] = usePausingComputer(session, paused || modal !== undefined);
  const openSpot = (id: string): void => {
    setModal({ t: "coworker", id });
  };
  return { run, modal, setModal, computer, setComputer, openSpot };
}

/** The 9to5 clock, the computer station's screen (issues #29, #40) and the Work Week layer. */
function DayAndComputer(props: {
  readonly hud: HudState | undefined;
  readonly computer: boolean;
  readonly chat: ChatPort | undefined;
  readonly ww: PlayWorkWeek;
  readonly paused: boolean;
  readonly session: { current: GameSession | undefined };
  /** While a scorecard is up the task-list key does nothing. */
  readonly recap: Recap;
  readonly notify: WorkWeekNotify | undefined;
  readonly onCloseComputer: (open: boolean) => void;
}): JSX.Element {
  const { run, setModal } = props.ww;
  const [history, setHistory] = useState<LlmMessage[]>([]);
  const apps: ComputerApp[] = workWeekApps(run, (id) => {
    props.onCloseComputer(false);
    setModal({ t: "task", id });
  });
  return (
    <>
      {props.hud?.clock ? <DayClock clock={props.hud.clock} /> : null}
      {run ? (
        <WorkWeekLayer
          run={run}
          hud={props.hud}
          modal={props.ww.modal}
          setModal={setModal}
          paused={props.paused}
          keysBusy={
            props.computer || props.recap.dayEnd !== undefined || props.hud?.choice !== undefined
          }
          notify={(kind, text) => {
            props.notify?.(kind, text);
          }}
          setBadges={(b) => {
            props.session.current?.setCoworkerBadges(b);
          }}
        />
      ) : null}
      {props.computer ? (
        <ComputerScreen
          chat={props.chat}
          apps={apps}
          history={history}
          onHistory={setHistory}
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
