import { signal, type ReadonlySignal } from "@preact/signals";

/** Top-level screens. */
export type Route = "menu" | "play" | "editor" | "settings" | "about" | "diagnostics";

const ROUTES: readonly Route[] = ["menu", "play", "editor", "settings", "about", "diagnostics"];

/** Parses a location hash such as `#/settings`; unknown hashes go to the menu. */
export function parseRoute(hash: string): Route {
  const name = hash.replace(/^#\/?/, "").split(/[/?]/)[0] ?? "";
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : "menu";
}

/** Builds the hash for a route. Hash routing works from `file://`. */
export function hrefFor(route: Route): string {
  return route === "menu" ? "#/" : `#/${route}`;
}

/** Current route, kept in sync with `location.hash`. */
export function createRouter(): ReadonlySignal<Route> {
  const current = signal<Route>(parseRoute(location.hash));
  window.addEventListener("hashchange", () => {
    current.value = parseRoute(location.hash);
  });
  return current;
}
