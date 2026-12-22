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
import { Button, Segmented } from "../ui";
import { roomAt, type FloorModel, type RoomInfo } from "../world";
import { drawMarkers, markerAt, type MapMarker } from "./discovery";
import { drawMapLabels, drawRoomOutlines, fitPlan, searchRooms, type RoomHit } from "./floor-map";
import { roomTitle } from "./object-info";
import type { GameSession } from "./session";

/** Props for {@link FloorMap}. */
export interface FloorMapProps {
  readonly spec: BuildingSpec;
  readonly session: GameSession;
  readonly onClose: () => void;
}

/** A mouse event's position in the element's own pixels; the UI scale zooms what is on screen. */
function localPoint(el: HTMLElement, e: MouseEvent): [number, number] {
  const rect = el.getBoundingClientRect();
  const k = el.clientWidth / Math.max(rect.width, 1);
  return [(e.clientX - rect.left) * k, (e.clientY - rect.top) * k];
}

/**
 * Large full-floor map (issue #23, SCR-022): every room labelled, stairs and elevators, the
 * player and the view cone, a floor switcher and room search. A click on a room walks there,
 * across floors if needed.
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
  const highlight = useMemo(() => highlighted(model, hits, hover), [model, hits, hover]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const transform = useMapCanvas(canvas, session, model, highlight, symbolRef);
  const go = (target: RoomHit | { floorId: string; point: Vec2 }): void => {
    walkTo(session, target);
    props.onClose();
  };

  const planAt = (e: MouseEvent): Vec2 | undefined => {
    const at = canvas.current && localPoint(canvas.current, e);
    return transform.current && at ? fromMinimap(transform.current, at) : undefined;
  };

  return (
    <div class="play__map-scrim">
      <div class="play__map" role="dialog" aria-modal="true" aria-label="Building map">
        <MapHeader
          floors={floorTabs(spec, session)}
          floorId={floorId}
          query={query}
          onFloor={setFloorId}
          onQuery={setQuery}
          onEnter={() => {
            if (hits[0]) go(hits[0]);
          }}
          onClose={props.onClose}
        />
        <div class="play__map-body">
          <div class="play__map-frame">
            <canvas
              ref={canvas}
              class="play__map-canvas"
              aria-label={`Map of ${model.name}. Click a room to walk there.`}
              onPointerMove={(e) => {
                const p = planAt(e);
                setHover(p ? roomAt(model, p)?.id : undefined);
                const m = p && symbolAt(session, floorId, p, transform.current);
                symbolRef.current = m ? m.id : undefined;
                e.currentTarget.title = m ? m.label : "";
              }}
              onPointerLeave={() => {
                setHover(undefined);
              }}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                const p = planAt(e);
                if (!p) return;
                const room = roomAt(model, p);
                if (room?.interiorPoint) go({ floorId, room, floorName: model.name });
                else go({ floorId, point: p });
              }}
            />
          </div>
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
        <AccessNote session={session} floorId={floorId} />
        <MapHint />
      </div>
    </div>
  );
}

/** The floor buttons, bottom floor first; a floor the player knows is locked says so (SCR-204). */
function floorTabs(spec: BuildingSpec, session: GameSession): { id: string; name: string }[] {
  return [...spec.floors]
    .sort((a, b) => a.level - b.level)
    .map((f) => ({
      id: f.id,
      name: session.floorAccess(f.id)?.locked ? `${f.name} (locked)` : f.name,
    }));
}

/** Why the shown floor is locked, or that it is open now, once the player knows. */
function AccessNote(props: {
  readonly session: GameSession;
  readonly floorId: string;
}): JSX.Element | null {
  const access = props.session.floorAccess(props.floorId);
  if (!access) return null;
  return (
    <p class="play__map-access" data-locked={access.locked}>
      {access.text}
    </p>
  );
}

function MapHint(): JSX.Element {
  return (
    <p class="play__map-hint">
      Click a room to walk there. Symbols mark computers and people in rooms you have explored, and
      every meeting room (purple). A padlock marks a door with a lock you came across: red is
      locked, green is unlocked. Hover a symbol to see what it is. Rooms on other floors are reached
      by stairs or elevator.
    </p>
  );
}

/** The explored-room symbol near plan point `p`, if any. */
function symbolAt(
  session: GameSession,
  floorId: string,
  p: Vec2,
  t: MinimapTransform | undefined,
): MapMarker | undefined {
  return markerAt(session.discoveredMarkers(floorId), p, 10 / (t?.scale ?? 1));
}

/** Walks to a room (its interior point) or, for a click outside rooms, to the point. */
function walkTo(session: GameSession, target: RoomHit | { floorId: string; point: Vec2 }): void {
  if ("room" in target) {
    const point = target.room.interiorPoint ?? target.room.polygon[0];
    if (point) session.goTo(target.floorId, point);
  } else {
    session.goTo(target.floorId, target.point, true);
  }
}

function MapHeader(props: {
  readonly floors: readonly { readonly id: string; readonly name: string }[];
  readonly floorId: string;
  readonly query: string;
  readonly onFloor: (floorId: string) => void;
  readonly onQuery: (query: string) => void;
  readonly onEnter: () => void;
  readonly onClose: () => void;
}): JSX.Element {
  return (
    <header class="play__map-head">
      <h2>Map</h2>
      {props.floors.length > 1 ? (
        <Segmented
          name="map-floor"
          legend="Floor"
          value={props.floorId}
          options={props.floors.map((f) => ({ value: f.id, label: f.name }))}
          onChange={props.onFloor}
        />
      ) : null}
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
      <Button variant="ghost" onClick={props.onClose}>
        Close <kbd>Tab</kbd>
      </Button>
    </header>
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

/** Rooms to outline: the hovered one and search matches on the shown floor. */
function highlighted(
  model: FloorModel,
  hits: readonly RoomHit[],
  hover: string | undefined,
): RoomInfo[] {
  const ids = new Set(hits.filter((h) => h.floorId === model.floorId).map((h) => h.room.id));
  if (hover) ids.add(hover);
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
): { current: MinimapTransform | undefined } {
  const transform = useRef<MinimapTransform | undefined>(undefined);
  const outline = useRef(highlight);
  outline.current = highlight;
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return undefined;
    let base: HTMLCanvasElement | undefined;
    let frame = 0;
    const layout = (): void => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(el.clientWidth, 1);
      const h = Math.max(el.clientHeight, 1);
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      const t = fitPlan(model, w, h);
      transform.current = t;
      base = document.createElement("canvas");
      base.width = el.width;
      base.height = el.height;
      const b = base.getContext("2d");
      if (!b) return;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawMinimapBase(b, model, t);
      drawMapLabels(b, model, t);
    };
    const draw = (): void => {
      frame = requestAnimationFrame(draw);
      const t = transform.current;
      if (!base || !t) return;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(base, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRoomOutlines(ctx, outline.current, t);
      drawMarkers(
        ctx,
        session.discoveredMarkers(model.floorId),
        (p) => toMinimap(t, p),
        7,
        symbol.current,
      );
      const view = session.mapView();
      if (view.floorId === model.floorId) {
        drawMinimapPlayer(ctx, t, view.pos, view.facing, view.viewDir);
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
  }, [model]);
  return transform;
}
