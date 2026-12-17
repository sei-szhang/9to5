import { signal, type ReadonlySignal } from "@preact/signals";

/** Top-level screens. */
export type Route = "menu" | "play" | "plans" | "editor" | "settings" | "about" | "diagnostics";

/** A parsed location: the screen and an optional parameter such as `#/play/<buildingId>`. */
export interface RouteState {
  readonly route: Route;
  readonly param: string | undefined;
}

const ROUTES: readonly Route[] = [
  "menu",
  "play",
  "plans",
  "editor",
  "settings",
  "about",
  "diagnostics",
];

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

/** The hash that plays a building in a mode (issue #39). */
export function playHref(buildingId: string, mode: PlayMode): string {
  return `${hrefFor("play", buildingId)}?mode=${mode}`;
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
    current.value = parseLocation(location.hash);
  });
  return current;
}
