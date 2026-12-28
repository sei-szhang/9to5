import { useStationWords } from "./station-words";
import { fillStation } from "../workweek";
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
import { MapLegend, type MapSymbol, MapZoom } from "../ui";
import { mapLegend } from "./perks-in-play";
import { AppWindow } from "./AppWindow";
import { roomAt, type FloorModel, type RoomInfo } from "../world";
import { drawMarkers } from "./discovery";
import {
  drawFloorSilhouette,
  drawMapLabels,
  drawRoomOutlines,
  MAP_FILL,
  MAP_MAX_ZOOM,
  searchRooms,
  type RoomHit,
} from "./floor-map";
import { mapInfo, mapPoiAt, type MapInfo, type MapPoi, type MapSources } from "./map-info";
import { MapPopup } from "./MapPopup";
import { useTeleportAsk } from "./TeleportConfirm";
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

/** The legend, with the world's own name and mark for its starting point. */
function MapKey({ session }: { readonly session: GameSession }): JSX.Element {
  const words = useStationWords();
  const station = { label: fillStation("{Station}", words), mark: words.mark };
  return <MapLegend {...mapLegend(MAP_SYMBOLS, session.perks)} station={station} />;
}

/**
 * Large full-floor map (issue #23, SCR-022): every room labelled, stairs and elevators, the
 * player and the view cone, a floor switcher and room search. A click or tap on a point of
 * interest opens its info popup, whose commands walk there, across floors if needed (SCR-230).
 */
export function FloorMap(props: FloorMapProps): JSX.Element {
  const words = useStationWords();
  const { spec, session } = props;
  const [floorId, setFloorId] = useState(() => session.mapView().floorId);
  const [query, setQuery] = useState("");
  const symbolRef = useRef<string | undefined>(undefined);
  const [hover, setHover] = useState<string>();
  const model = session.floorModel(floorId);
  const hits = useRoomSearch(spec, session, query);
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
    <AppWindow
      title={words.apps.map}
      label="Building map"
      class="app-window--map"
      onClose={props.onClose}
    >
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
            if (hits[0]) go(hits[0]);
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
              onShow={(hit) => {
                setFloorId(hit.floorId);
                setHover(hit.room.id);
              }}
              onGo={go}
            />
          ) : null}
        </div>
        <Discovered session={session} floorId={floorId} />
        <MapKey session={session} />
      </div>
    </AppWindow>
  );
}

/** The rooms that match the search, of those the player has discovered (SCR-1770). */
function useRoomSearch(spec: BuildingSpec, session: GameSession, query: string): RoomHit[] {
  return useMemo(
    () =>
      searchRooms(
        spec,
        (id) => session.floorModel(id),
        query,
        12,
        (floor, roomId) =>
          session.floorDiscovered(floor) && session.mapSources(floor).named(roomId),
      ),
    [spec, query],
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
          aria-label={`${model.name}: undiscovered.`}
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
        onWheel={viewing.onWheel}
        onClick={(e) => {
          if (viewing.dragged()) return;
          const p = planAt(e);
          if (p) picking.pickAtPoint(p, transform.current);
        }}
      />
      <MapZoom
        zoom={viewing.zoom}
        max={MAP_MAX_ZOOM}
        onZoom={viewing.zoomTo}
        onReset={viewing.showAll}
        atReset={viewing.zoom <= 1.01 && "Already showing the whole floor."}
      />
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

/** How many of the floor's rooms are discovered (SCR-1770). */
function Discovered(props: {
  readonly session: GameSession;
  readonly floorId: string;
}): JSX.Element | null {
  const seen = props.session.exploredOn(props.floorId);
  if (!seen) return null;
  return (
    <div class="play__map-explored" data-testid="explored">
      Discovered: {seen.seen} / {seen.total}
    </div>
  );
}

/** The floors to switch between, bottom floor first; a flag marks one with a task goal. */
function floorTabs(spec: BuildingSpec, session: GameSession) {
  const goals = new Set(session.taskGoals().map((g) => g.floorId));
  return [...spec.floors]
    .sort((a, b) => a.level - b.level)
    .map((f) => ({ id: f.id, name: f.name, goal: goals.has(f.id) }));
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
  const askTeleport = useTeleportAsk();
  if (!info) return null;
  return (
    <MapPopup
      key={`${info.poi.floorId}/${info.poi.kind}/${info.poi.id}`}
      info={info}
      anchor={() => anchorOf(props.transform.current, info.position)}
      onCommand={(c) => {
        const run = (): void => {
          props.session.runMapCommand(c);
          props.onWalk();
        };
        if (c.teleport) askTeleport(c.teleport, run);
        else run();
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
          {f.name}
          {f.goal ? " ⚑" : ""}
        </option>
      ))}
    </select>
  );
}

function SearchResults(props: {
  readonly hits: readonly RoomHit[];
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
            <span class="play__map-floor">{hit.floorName}</span>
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

/** What the map knows of the floor, and a key that changes when a room is discovered. */
function discoveredRooms(session: GameSession, model: FloorModel) {
  const sources = session.mapSources(model.floorId);
  const key = model.rooms
    .map((r) => (sources.known(r.id) ? "k" : sources.named(r.id) ? "n" : "-"))
    .join("");
  return { sources, key };
}

/** The floor's rooms and names; only its shape while the floor itself is undiscovered. */
function drawBase(
  ctx: CanvasRenderingContext2D,
  model: FloorModel,
  t: MinimapTransform,
  sources: MapSources | undefined,
): void {
  if (!sources) {
    drawFloorSilhouette(ctx, model, t);
    return;
  }
  drawMinimapBase(ctx, model, t, { known: sources.known, fill: MAP_FILL });
  drawMapLabels(ctx, model, t, sources.named);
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
    // Which rooms are discovered and named; the base layer is drawn again when it changes.
    let known = "";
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
      const { sources, key } = discoveredRooms(session, model);
      known = key;
      drawBase(b, model, t, shown ? sources : undefined);
    };
    const draw = (): void => {
      frame = requestAnimationFrame(draw);
      const { sources, key } = discoveredRooms(session, model);
      if (drawn !== view.current.version.current || (shown && key !== known)) layout();
      const t = transform.current;
      if (!base || !t) return;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shown) drawRoomOutlines(ctx, outline.current, t);
      const { markers } = sources;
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
