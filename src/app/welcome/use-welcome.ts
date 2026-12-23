import { useState } from "preact/hooks";
import type { Route } from "../router";
import { showsWelcome } from "./welcome";

/**
 * The welcome screen's start action while it is up, or undefined. It is up once per load, before
 * the main menu; returning to the menu does not show it (SCR-1380).
 */
export function useWelcome(route: Route): (() => void) | undefined {
  const [waiting, setWaiting] = useState(() => showsWelcome(location.hash));
  if (!waiting || route !== "menu") return undefined;
  return () => {
    setWaiting(false);
  };
}
