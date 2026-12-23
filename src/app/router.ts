import { signal, type ReadonlySignal } from "@preact/signals";
import { navGuard } from "./leave-guard";

/** Top-level screens. */
export type Route = "menu" | "play" | "plans" | "manual" | "settings" | "about" | "diagnostics";

/** A parsed location: the screen and an optional parameter such as `#/play/<buildingId>`. */
export interface RouteState {
  readonly route: Route;
  readonly param: string | undefined;
}

const ROUTES: readonly Route[] = [
  "menu",
  "play",
  "plans",
  "manual",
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

/** The hash that plays a scenario, optionally as a variant and from a room (`floor/room`). */
export function playHref(
  buildingId: string,
  start?: { readonly floorId: string; readonly roomId: string },
  variantId?: string,
  avatarId?: string,
): string {
  const query = new URLSearchParams();
  if (start) query.set("start", `${start.floorId}/${start.roomId}`);
  if (variantId !== undefined) query.set("variant", variantId);
  if (avatarId !== undefined) query.set("avatar", avatarId);
  const q = query.toString();
  return `${hrefFor("play", buildingId)}${q ? `?${q}` : ""}`;
}

/** The variant in a play hash (`variant=bob`, SCR-050), or undefined for the first one. */
export function playVariantOf(hash: string): string | undefined {
  return new URLSearchParams(hash.split("?")[1] ?? "").get("variant") ?? undefined;
}

/** The avatar in a play hash (`avatar=alice`, SCR-620), or undefined for the variant's own. */
export function playAvatarOf(hash: string): string | undefined {
  return new URLSearchParams(hash.split("?")[1] ?? "").get("avatar") ?? undefined;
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
