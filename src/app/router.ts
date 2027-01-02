import { signal, type ReadonlySignal } from "@preact/signals";
import { navGuard } from "./leave-guard";

/** Top-level screens. */
export type Route =
  "menu" | "play" | "plans" | "studio" | "manual" | "settings" | "about" | "diagnostics";

/** A parsed location: the screen and an optional parameter such as `#/play/<buildingId>`. */
export interface RouteState {
  readonly route: Route;
  readonly param: string | undefined;
}

const ROUTES: readonly Route[] = [
  "menu",
  "play",
  "plans",
  "studio",
  "manual",
  "settings",
  "about",
  "diagnostics",
];

/** Parses a location hash into route and parameter (`#/play/preset-floor-1`). */
export function parseLocation(hash: string): RouteState {
  const [name = "", rawParam] = hash.replace(/^#\/?/, "").split("?")[0]?.split("/") ?? [];
  if (!(ROUTES as readonly string[]).includes(name)) return { route: "menu", param: undefined };
  const param = rawParam ? decodeURIComponent(rawParam) : undefined;
  return { route: name as Route, param };
}

/** The hash that plays a world, optionally as a scenario and from a room (`floor/room`). */
export function playHref(
  buildingId: string,
  start?: { readonly floorId: string; readonly roomId: string },
  scenarioId?: string,
  characterId?: string,
): string {
  const query = new URLSearchParams();
  if (start) query.set("start", `${start.floorId}/${start.roomId}`);
  if (scenarioId !== undefined) query.set("scenario", scenarioId);
  if (characterId !== undefined) query.set("character", characterId);
  const q = query.toString();
  return `${hrefFor("play", buildingId)}${q ? `?${q}` : ""}`;
}

/** The scenario in a play hash (`scenario=bob`, SCR-050), or undefined for the first one. */
export function playScenarioOf(hash: string): string | undefined {
  return new URLSearchParams(hash.split("?")[1] ?? "").get("scenario") ?? undefined;
}

/** The character in a play hash (`character=alice`, SCR-620), or undefined for the scenario's own. */
export function playCharacterOf(hash: string): string | undefined {
  return new URLSearchParams(hash.split("?")[1] ?? "").get("character") ?? undefined;
}

/** The hash that plays a blueprint on its own from a room, as its Test tab does. */
export function testHref(
  buildingId: string,
  start: { readonly floorId: string; readonly roomId: string },
): string {
  return `${playHref(buildingId, start)}&test=blueprint`;
}

/** True in a play hash that tests a blueprint. */
export function playTestOf(hash: string): boolean {
  return new URLSearchParams(hash.split("?")[1] ?? "").get("test") === "blueprint";
}

/** The start room in a play hash (`start=floor/room`), or undefined. */
export function playStartOf(hash: string): { floorId: string; roomId: string } | undefined {
  const value = new URLSearchParams(hash.split("?")[1] ?? "").get("start");
  const slash = value?.indexOf("/") ?? -1;
  if (!value || slash <= 0) return undefined;
  return { floorId: value.slice(0, slash), roomId: value.slice(slash + 1) };
}

/** The hash that opens a world on Library → Audio → Preview, as the Studio links do. */
export function soundsHref(buildingId: string): string {
  return `${hrefFor("plans", buildingId)}?view=sounds`;
}

/** True in an editor hash that opens on the world's sounds. */
export function soundsViewOf(hash: string): boolean {
  return new URLSearchParams(hash.split("?")[1] ?? "").get("view") === "sounds";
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
      restore: (hash, push) => {
        if (push) history.pushState(null, "", hash || "#/");
        else history.replaceState(null, "", hash || "#/");
      },
      back: () => {
        history.back();
      },
      go: (hash) => {
        location.hash = hash;
      },
    });
    if (allowed) current.value = parseLocation(location.hash);
  });
  return current;
}
