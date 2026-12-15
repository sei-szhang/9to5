import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { BuildingSpec } from "../core";
import type { QualityPreset } from "../render";
import type { FloorChoice } from "../sim";
import { Button, Segmented, Switch } from "../ui";
import "./play.css";
import type { ObjectAction } from "./object-info";
import { GameSession, type DebugInfo, type HudState, type ObjectMenu } from "./session";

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
  const [graphics, setGraphics] = useState(props.graphics);
  const [showMap, setShowMap] = useState(props.graphics.minimap);
  const [menu, setMenu] = useState<ObjectMenu | undefined>(undefined);

  useGameSession(props, canvas, minimap, session, setHud, setMenu);

  useEffect(() => {
    session.current?.setPaused(paused);
  }, [paused]);

  usePlayKeys(session, menu !== undefined, setMenu, setPaused, setShowMap);

  const changeGraphics = (next: PlayGraphics): void => {
    setGraphics(next);
    session.current?.applyGraphics(next.quality, next.lowWalls);
    props.onGraphics(next);
  };

  return (
    <div class="play">
      <canvas ref={canvas} class="play__view" aria-label={`3D view of ${props.spec.name}`} />
      {/* Floor and room name sit on top of the minimap as one corner block (D-057). */}
      <div class="play__corner">
        {hud ? <Place hud={hud} /> : null}
        <canvas
          ref={minimap}
          class="play__minimap"
          width={MINIMAP_PX}
          height={MINIMAP_PX}
          hidden={!showMap}
          aria-label="Minimap. Click to walk there."
        />
      </div>
      {hud ? <Hud hud={hud} /> : null}
      {menu && !paused ? (
        <ObjectMenuPopup
          menu={menu}
          onAction={(action) => {
            session.current?.runObjectAction(menu.info, action);
          }}
          onClose={() => {
            setMenu(undefined);
          }}
        />
      ) : null}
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
      <button
        type="button"
        class="play__pause-button"
        onClick={() => {
          setPaused(true);
        }}
      >
        Menu <kbd>Esc</kbd>
      </button>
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

/** Esc closes the object menu, then the floor picker, else toggles pause; M the minimap. */
function usePlayKeys(
  session: { current: GameSession | undefined },
  menuIsOpen: boolean,
  setMenu: (menu: ObjectMenu | undefined) => void,
  setPaused: (update: (p: boolean) => boolean) => void,
  setShowMap: (update: (m: boolean) => boolean) => void,
): void {
  const menuOpen = useRef(menuIsOpen);
  menuOpen.current = menuIsOpen;
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === "Escape") {
        if (menuOpen.current) setMenu(undefined);
        else if (session.current?.sim.choice) session.current.chooseFloor(undefined);
        else setPaused((p) => !p);
      } else if (e.code === "KeyM" && !e.repeat) {
        setShowMap((m) => !m);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

/** Creates the session once the canvases exist and keeps the canvas size in sync. */
function useGameSession(
  props: PlayScreenProps,
  canvas: { current: HTMLCanvasElement | null },
  minimap: { current: HTMLCanvasElement | null },
  session: { current: GameSession | undefined },
  setHud: (hud: HudState) => void,
  setMenu: (menu: ObjectMenu | undefined) => void,
): void {
  useEffect(() => {
    if (!canvas.current || !minimap.current) return undefined;
    const s = new GameSession(props.spec, {
      canvas: canvas.current,
      minimap: minimap.current,
      quality: props.graphics.quality,
      lowWalls: props.graphics.lowWalls,
      seed: props.seed,
      onHud: setHud,
      onNotice: props.onNotice,
      onObjectMenu: setMenu,
    });
    session.current = s;
    const view = canvas.current;
    const observer = new ResizeObserver(() => {
      s.resize(view.clientWidth, view.clientHeight);
    });
    observer.observe(view);
    s.resize(view.clientWidth, view.clientHeight);
    s.start();
    return () => {
      observer.disconnect();
      s.dispose();
      session.current = undefined;
    };
  }, [props.spec]);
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
        WASD or click to walk · Shift hurry · Right-drag turn · Home reset · E use · M map · F3
        stats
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
