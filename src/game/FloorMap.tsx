import type { JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { BuildingSpec, Vec2 } from "../core";
import {
  drawMinimapBase,
  drawMinimapPlayer,
  fromMinimap,
  toMinimap,
  type MinimapTransform,
} from "../render";
import { MapLegend, type MapSymbol, off } from "../ui";
import { mapLegend } from "./perks-in-play";
import { AppWindow } from "./AppWindow";
import { roomAt, type FloorModel, type RoomInfo } from "../world";
import { CountBar } from "./CountBar";
import { drawMarkers } from "./discovery";
import {
  drawFloorSilhouette,
  drawMapLabels,
  drawRoomOutlines,
  searchRooms,
  type RoomHit,
} from "./floor-map";
import { mapInfo, mapPoiAt, type MapInfo, type MapPoi } from "./map-info";
import { MapPopup } from "./MapPopup";
import { localPoint, useMapView, type MapViewing } from "./map-view";
import { roomTitle } from "./room-title";
import type { GameSession } from "./session";

/** Props for {@link FloorMap}. */
export interface FloorMapProps {
  readonly spec: BuildingSpec;
  readonly session: GameSession;
  readonly onClose: () => void;
  /** A command or search hit sent the player walking; the map's close when left out. */
  readonly onWalk?: () => void;
}

/** What the legend under the map explains. */
const MAP_SYMBOLS: readonly MapSymbol[] = [
  "you",
  "person",
  "computer",
  "item",
  "goal",
  "meeting",
  "stairs",
  "elevator",
  "locked",
  "unlocked",
];

/**
 * Large full-floor map (issue #23, SCR-022): every room labelled, stairs and elevators, the
 * player and the view cone, a floor switcher and room search. A click or tap on a point of
 * interest opens its info popup, whose commands walk there, across floors if needed (SCR-230).
 */
export function FloorMap(props: FloorMapProps): JSX.Element {
  const { spec, session } = props;
  const [floorId, setFloorId] = useState(() => session.mapView().floorId);
  const [query, setQuery] = useState("");
  const symbolRef = useRef<string | undefined>(undefined);
  const [hover, setHover] = useState<string>();
  const model = session.floorModel(floorId);
  const hits = useMemo(
    () => searchRooms(spec, (id) => session.floorModel(id), query),
    [spec, query],
  );
  const picking = usePicking(session, floorId);
  const { picked } = picking;
  symbolRef.current =
    picked?.kind === "person" || picked?.kind === "computer" || picked?.kind === "item"
      ? picked.id
      : undefined;
  const room = picked?.kind === "room" && picked.floorId === floorId ? picked.id : undefined;
  const highlight = useMemo(
    () => highlighted(model, hits, [hover, room]),
    [model, hits, hover, room],
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = session.floorDiscovered(floorId);
  const viewing = useMapView(model, () => session.mapView(), shown, picking.unpick);
  const transform = useMapCanvas(canvas, session, model, highlight, symbolRef, shown, viewing);
  const onWalk = props.onWalk ?? props.onClose;
  const go = (target: RoomHit): void => {
    walkTo(session, target);
    onWalk();
  };
  useTestHook(canvas, transform);

  return (
    <AppWindow title="Map" label="Building map" class="app-window--map" onClose={props.onClose}>
      <div class="play__map">
        <MapHeader
          building={spec.floors.find((f) => f.id === floorId)?.description ?? spec.name}
          floors={floorTabs(spec, session)}
          floorId={floorId}
          query={query}
          onFloor={setFloorId}
          onQuery={(q) => {
            setQuery(q);
            if (q.trim()) viewing.showAll();
          }}
          onEnter={() => {
            const first = hits.find((h) => session.floorDiscovered(h.floorId));
            if (first) go(first);
          }}
        />
        <div class="play__map-body">
          <MapFrame
            session={session}
            model={model}
            canvas={canvas}
            transform={transform}
            picking={picking}
            viewing={viewing}
            onHover={setHover}
            onWalk={onWalk}
          />
          {query.trim() ? (
            <SearchResults
              hits={hits}
              discovered={(id) => session.floorDiscovered(id)}
              onShow={(hit) => {
                setFloorId(hit.floorId);
                setHover(hit.room.id);
              }}
              onGo={go}
            />
          ) : null}
        </div>
        <FloorStatusNote session={session} floorId={floorId} />
        <Explored session={session} floorId={floorId} />
        <MapLegend {...mapLegend(MAP_SYMBOLS, session.perks)} />
      </div>
    </AppWindow>
  );
}

/** The map canvas and the popup of the picked point. */
function MapFrame(props: {
  readonly session: GameSession;
  readonly model: FloorModel;
  readonly canvas: { current: HTMLCanvasElement | null };
  readonly transform: { current: MinimapTransform | undefined };
  readonly picking: ReturnType<typeof usePicking>;
  readonly viewing: MapViewing;
  readonly onHover: (roomId: string | undefined) => void;
  readonly onWalk: () => void;
}): JSX.Element {
  const { model, canvas, transform, picking, viewing } = props;
  const planAt = (e: MouseEvent): Vec2 | undefined => planPoint(e, canvas, transform.current);
  const { info } = picking;
  if (!props.session.floorDiscovered(model.floorId)) {
    // Only the shape and the task goals; nothing here can be picked (SCR-1041).
    return (
      <div class="play__map-frame">
        <canvas
          ref={canvas}
          class="play__map-canvas play__map-canvas--unvisited"
          role="img"
          aria-label={`Outline of ${model.name}, not visited yet.`}
        />
      </div>
    );
  }
  return (
    <div class="play__map-frame">
      <canvas
        ref={canvas}
        class="play__map-canvas"
        aria-label={`Map of ${model.name}. Click or tap a point of interest for details.`}
        onPointerUp={viewing.gestures.onPointerUp}
        onPointerCancel={viewing.gestures.onPointerCancel}
        onPointerMove={(e) => {
          viewing.gestures.onPointerMove(e);
          const p = planAt(e);
          props.onHover(p ? roomAt(model, p)?.id : undefined);
        }}
        onPointerLeave={() => {
          props.onHover(undefined);
        }}
        onPointerDown={(e) => {
          picking.pointer.current = e.pointerType;
          viewing.gestures.onPointerDown(e);
        }}
        onClick={(e) => {
          if (viewing.dragged()) return;
          const p = planAt(e);
          if (p) picking.pickAtPoint(p, transform.current);
        }}
      />
      {viewing.canToggle ? (
        <button type="button" class="play__map-zoom" onClick={viewing.toggle}>
          {viewing.zoomed ? "Whole floor" : "Zoom in"}
        </button>
      ) : null}
      <Popup
        session={props.session}
        info={info?.poi.floorId === model.floorId ? info : undefined}
        transform={transform}
        onWalk={props.onWalk}
        onClose={picking.unpick}
      />
    </div>
  );
}

/** How much of the floor has been visited; the rooms still to visit are shaded (SCR-1076). */
function Explored(props: {
  readonly session: GameSession;
  readonly floorId: string;
}): JSX.Element | null {
  const seen = props.session.exploredOn(props.floorId);
  if (!seen) return null;
  return (
    <div class="play__map-explored" data-testid="explored">
      <CountBar label="Explored" value={seen.seen} total={seen.total} />
    </div>
  );
}

const STATUS_TONE = { unlocked: "ok", unknown: "warn", locked: "danger" } as const;
const STATUS_TEXT = { unlocked: "Unlocked", unknown: "Unknown", locked: "Locked" } as const;
/** An option cannot show the buttons' colored dot, so it says the status; unlocked is normal. */
const STATUS_SUFFIX = { ok: "", warn: " (unknown)", danger: " (locked)" } as const;

/** The floors to switch between, bottom floor first, each with the color of its status (SCR-351). */
function floorTabs(spec: BuildingSpec, session: GameSession) {
  const goals = new Set(session.taskGoals().map((g) => g.floorId));
  return [...spec.floors]
    .sort((a, b) => a.level - b.level)
    .map((f) => ({
      id: f.id,
      name: f.name,
      tone: STATUS_TONE[session.floorStatus(f.id)],
      goal: goals.has(f.id),
    }));
}

/** The shown floor's status in words, with why it is locked or that it is open now. */
function FloorStatusNote(props: {
  readonly session: GameSession;
  readonly floorId: string;
}): JSX.Element {
  const status = props.session.floorStatus(props.floorId);
  const access = props.session.floorAccess(props.floorId);
  return (
    <p class="play__map-access" data-status={status}>
      <strong>Floor status: {STATUS_TEXT[status]}.</strong> {access?.text}
    </p>
  );
}

/** The picked point of interest, its popup content, and how the pointer that picks it is read. */
function usePicking(session: GameSession, floorId: string) {
  const [picked, setPicked] = useState<MapPoi>();
  const pointer = useRef("mouse");
  return {
    picked,
    info: useMapInfo(session, picked),
    pointer,
    pickAtPoint: (p: Vec2, t: MinimapTransform | undefined): void => {
      setPicked(pickAt(session, floorId, p, pointer.current, t));
    },
    unpick: (): void => {
      setPicked(undefined);
    },
  };
}

function planPoint(
  e: MouseEvent,
  canvas: { current: HTMLCanvasElement | null },
  t: MinimapTransform | undefined,
): Vec2 | undefined {
  const at = canvas.current && localPoint(canvas.current, e);
  return t && at ? fromMinimap(t, at) : undefined;
}

/** The popup of the picked point; a command walks there and closes the map. */
function Popup(props: {
  readonly session: GameSession;
  readonly info: MapInfo | undefined;
  readonly transform: { current: MinimapTransform | undefined };
  readonly onWalk: () => void;
  readonly onClose: () => void;
}): JSX.Element | null {
  const { info } = props;
  if (!info) return null;
  return (
    <MapPopup
      key={`${info.poi.floorId}/${info.poi.kind}/${info.poi.id}`}
      info={info}
      anchor={() => anchorOf(props.transform.current, info.position)}
      onCommand={(c) => {
        props.session.runMapCommand(c);
        props.onWalk();
      }}
      onClose={props.onClose}
    />
  );
}

/** How near (CSS pixels) a click or a finger must land to a symbol, stairs or door. */
const PICK_PX = { mouse: 10, touch: 22 } as const;
const PICK_MAX_M = 2;
/** How often the open popup reads the game again, so it follows a walking NPC. */
const POPUP_REFRESH_MS = 200;

/** The content of the open popup, kept current; undefined when nothing is picked. */
function useMapInfo(session: GameSession, picked: MapPoi | undefined): MapInfo | undefined {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!picked) return undefined;
    const timer = window.setInterval(() => {
      setTick((n) => n + 1);
    }, POPUP_REFRESH_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [picked]);
  return picked && mapInfo(session.mapSources(picked.floorId), picked);
}

/** The point of interest under a click; a finger gets a wider reach than the mouse. */
function pickAt(
  session: GameSession,
  floorId: string,
  p: Vec2,
  pointerType: string,
  t: MinimapTransform | undefined,
): MapPoi | undefined {
  const px = PICK_PX[pointerType === "touch" ? "touch" : "mouse"];
  const radius = Math.min(px / (t?.scale ?? 1), PICK_MAX_M);
  return mapPoiAt(session.mapSources(floorId), p, radius);
}

function anchorOf(t: MinimapTransform | undefined, p: Vec2): Vec2 {
  return t ? toMinimap(t, p) : [0, 0];
}

/** Under browser automation only: lets the smoke test click a plan point of the map. */
function useTestHook(
  canvas: { current: HTMLCanvasElement | null },
  transform: { current: MinimapTransform | undefined },
): void {
  useEffect(() => {
    if (!navigator.webdriver) return undefined;
    const g = globalThis as Record<string, unknown>;
    g.__nineToFiveMap = (p: Vec2): Vec2 | undefined => {
      const el = canvas.current;
      if (!el || !transform.current) return undefined;
      const rect = el.getBoundingClientRect();
      // The UI scale zooms what is on screen, as in localPoint.
      const k = rect.width / Math.max(el.clientWidth, 1);
      const px = toMinimap(transform.current, p);
      return [rect.left + px[0] * k, rect.top + px[1] * k];
    };
    return () => {
      delete g.__nineToFiveMap;
    };
  }, []);
}

/** A grey wash over the rooms the player has not been in. */
function shadeRooms(
  ctx: CanvasRenderingContext2D,
  model: FloorModel,
  roomIds: readonly string[],
  t: MinimapTransform,
): void {
  ctx.fillStyle = "rgba(90, 90, 110, 0.28)";
  for (const room of model.rooms) {
    if (!roomIds.includes(room.id)) continue;
    ctx.beginPath();
    for (const p of room.polygon) ctx.lineTo(...toMinimap(t, p));
    ctx.closePath();
    ctx.fill();
  }
}

/** Walks to a room (its interior point). */
function walkTo(session: GameSession, target: RoomHit): void {
  const point = target.room.interiorPoint ?? target.room.polygon[0];
  if (point) session.goTo(target.floorId, point);
}

function MapHeader(props: {
  readonly building: string;
  readonly floors: ReturnType<typeof floorTabs>;
  readonly floorId: string;
  readonly query: string;
  readonly onFloor: (floorId: string) => void;
  readonly onQuery: (query: string) => void;
  readonly onEnter: () => void;
}): JSX.Element {
  return (
    <header class="play__map-head">
      <p class="dialog-head__sub">{props.building}</p>
      <FloorSwitcher floors={props.floors} floorId={props.floorId} onFloor={props.onFloor} />
      <input
        class="play__map-search"
        type="search"
        placeholder="Find a room"
        aria-label="Find a room"
        value={props.query}
        onInput={(e) => {
          props.onQuery(e.currentTarget.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") props.onEnter();
        }}
      />
    </header>
  );
}

/** A dropdown of the floors, however many there are (SCR-1091). */
function FloorSwitcher(props: {
  readonly floors: ReturnType<typeof floorTabs>;
  readonly floorId: string;
  readonly onFloor: (floorId: string) => void;
}): JSX.Element | null {
  if (props.floors.length < 2) return null;
  return (
    <select
      class="ui-input play__map-floors"
      aria-label="Floor"
      value={props.floorId}
      onChange={(e) => {
        props.onFloor(e.currentTarget.value);
      }}
    >
      {props.floors.map((f) => (
        <option key={f.id} value={f.id}>
          {`${f.name}${STATUS_SUFFIX[f.tone]}${f.goal ? " ?" : ""}`}
        </option>
      ))}
    </select>
  );
}

function SearchResults(props: {
  readonly hits: readonly RoomHit[];
  /** Rooms of a floor the player has not been on are listed but cannot be picked (SCR-350). */
  readonly discovered: (floorId: string) => boolean;
  readonly onShow: (hit: RoomHit) => void;
  readonly onGo: (hit: RoomHit) => void;
}): JSX.Element {
  return (
    <ul class="play__map-results" aria-label="Rooms found">
      {props.hits.length === 0 ? <li class="play__map-none">No room matches.</li> : null}
      {props.hits.map((hit) => (
        <li key={`${hit.floorId}/${hit.room.id}`}>
          <button
            type="button"
            {...off(!props.discovered(hit.floorId) && "Not discovered yet.")}
            onMouseEnter={() => {
              props.onShow(hit);
            }}
            onFocus={() => {
              props.onShow(hit);
            }}
            onClick={() => {
              props.onGo(hit);
            }}
          >
            <span>{roomTitle(hit.room)}</span>
            <span class="play__map-floor">
              {hit.floorName}
              {props.discovered(hit.floorId) ? "" : " (undiscovered)"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Rooms to outline: the hovered and picked ones and search matches on the shown floor. */
function highlighted(
  model: FloorModel,
  hits: readonly RoomHit[],
  extra: readonly (string | undefined)[],
): RoomInfo[] {
  const ids = new Set(hits.filter((h) => h.floorId === model.floorId).map((h) => h.room.id));
  for (const id of extra) if (id !== undefined) ids.add(id);
  return model.rooms.filter((r) => ids.has(r.id));
}

/**
 * Keeps the canvas sized to its box, caches the floor's base layer and labels, and redraws the
 * outlines and the live player each frame. Returns the current plan → CSS pixel transform.
 */
function useMapCanvas(
  canvas: { current: HTMLCanvasElement | null },
  session: GameSession,
  model: FloorModel,
  highlight: readonly RoomInfo[],
  symbol: { current: string | undefined },
  /** False while the floor is undiscovered: only its outline and task goals are drawn. */
  shown: boolean,
  viewing: MapViewing,
): { current: MinimapTransform | undefined } {
  const transform = useRef<MinimapTransform | undefined>(undefined);
  const outline = useRef(highlight);
  outline.current = highlight;
  const view = useRef(viewing);
  view.current = viewing;
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return undefined;
    let base: HTMLCanvasElement | undefined;
    let frame = 0;
    let drawn = 0;
    const layout = (): void => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(el.clientWidth, 1);
      const h = Math.max(el.clientHeight, 1);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      const t = view.current.transformFor(w, h);
      drawn = view.current.version.current;
      transform.current = t;
      base = document.createElement("canvas");
      base.width = el.width;
      base.height = el.height;
      const b = base.getContext("2d");
      if (!b) return;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!shown) {
        drawFloorSilhouette(b, model, t);
        return;
      }
      drawMinimapBase(b, model, t);
      drawMapLabels(b, model, t);
    };
    const draw = (): void => {
      frame = requestAnimationFrame(draw);
      if (drawn !== view.current.version.current) layout();
      const t = transform.current;
      if (!base || !t) return;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shown) shadeRooms(ctx, model, session.exploredOn(model.floorId)?.left ?? [], t);
      if (shown) drawRoomOutlines(ctx, outline.current, t);
      const markers = session.discoveredMarkers(model.floorId);
      drawMarkers(
        ctx,
        shown ? markers : markers.filter((m) => m.goal === true),
        (p) => toMinimap(t, p),
        7,
        symbol.current,
      );
      const me = session.mapView();
      if (me.floorId === model.floorId) {
        drawMinimapPlayer(ctx, t, me.pos, me.facing, me.viewDir);
      }
    };
    const observer = new ResizeObserver(layout);
    observer.observe(el);
    layout();
    frame = requestAnimationFrame(draw);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [model, shown]);
  return transform;
}
