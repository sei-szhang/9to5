import { signal, type ReadonlySignal } from "@preact/signals";
import { navGuard } from "./leave-guard";

/** Top-level screens. */
export type Route = "menu" | "play" | "plans" | "settings" | "about" | "diagnostics";

/** A parsed location: the screen and an optional parameter such as `#/play/<buildingId>`. */
export interface RouteState {
  readonly route: Route;
  readonly param: string | undefined;
}

const ROUTES: readonly Route[] = ["menu", "play", "plans", "settings", "about", "diagnostics"];

/** Parses a location hash such as `#/settings`; unknown hashes go to the menu. */
export function parseRoute(hash: string): Route {
  return parseLocation(hash).route;
}

/** Parses a location hash into route and parameter (`#/play/preset-floor-1`). */
export function parseLocation(hash: string): RouteState {
  const [name = "", rawParam] = hash.replace(/^#\/?/, "").split("?")[0]?.split("/") ?? [];
  if (!(ROUTES as readonly string[]).includes(name)) return { route: "menu", param: undefined };
  const param = rawParam ? decodeURIComponent(rawParam) : undefined;
  return { route: name as Route, param };
}

/** Play mode in a play hash (issue #39): `?mode=free` is Free Play, anything else Timed (9to5). */
export type PlayMode = "timed" | "free";

/** Reads the play mode from a location hash such as `#/play/preset-floor-1?mode=free`. */
export function playModeOf(hash: string): PlayMode {
  const query = hash.split("?")[1] ?? "";
  return new URLSearchParams(query).get("mode") === "free" ? "free" : "timed";
}

/** The hash that plays a building in a mode (issue #39), optionally from a room (`floor/room`). */
export function playHref(
  buildingId: string,
  mode: PlayMode,
  start?: { readonly floorId: string; readonly roomId: string },
): string {
  const room = start ? `&start=${encodeURIComponent(`${start.floorId}/${start.roomId}`)}` : "";
  return `${hrefFor("play", buildingId)}?mode=${mode}${room}`;
}

/** The variant in a play hash (`variant=bob`, SCR-050), or undefined for the first one. */
export function playVariantOf(hash: string): string | undefined {
  return new URLSearchParams(hash.split("?")[1] ?? "").get("variant") ?? undefined;
}

/** The start room in a play hash (`start=floor/room`), or undefined. */
export function playStartOf(hash: string): { floorId: string; roomId: string } | undefined {
  const value = new URLSearchParams(hash.split("?")[1] ?? "").get("start");
  const slash = value?.indexOf("/") ?? -1;
  if (!value || slash <= 0) return undefined;
  return { floorId: value.slice(0, slash), roomId: value.slice(slash + 1) };
}

/** Builds the hash for a route. Hash routing works from `file://`. */
export function hrefFor(route: Route, param?: string): string {
  if (route === "menu") return "#/";
  return param ? `#/${route}/${encodeURIComponent(param)}` : `#/${route}`;
}

/** Current route and parameter, kept in sync with `location.hash`. */
export function createRouter(): ReadonlySignal<RouteState> {
  const current = signal<RouteState>(parseLocation(location.hash));
  window.addEventListener("hashchange", () => {
    const allowed = navGuard.onChange(location.hash, {
      restore: (hash) => {
        history.replaceState(null, "", hash || "#/");
      },
      go: (hash) => {
        location.hash = hash;
      },
    });
    if (allowed) current.value = parseLocation(location.hash);
  });
  return current;
}
