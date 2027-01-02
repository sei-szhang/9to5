/** What happens around making the session: the loading steps, held music and a lost 3D view. */
import { type SessionSound } from "../session/types";
import { type PlayScreenProps } from "./types";

/** How long the office must run before loading it counts as done: the first seconds still load. */
const SETTLE_MS = 5000;

/** Tells the app how far loading is, so that a crash can be placed (SCR-2380). */
export function loadSteps(props: { readonly current: PlayScreenProps }): {
  readonly at: (step: string) => void;
  readonly settle: () => void;
  readonly end: () => void;
} {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let over = false;
  const end = (): void => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    props.current.onLoadStep?.(undefined);
  };
  return {
    at: (step) => {
      if (!over) props.current.onLoadStep?.(step);
    },
    settle: () => {
      if (over) return;
      props.current.onLoadStep?.("The first seconds");
      timer = setTimeout(end, SETTLE_MS);
    },
    end,
  };
}

/**
 * Keeps the floor's music back until the office is on screen: a decoded song takes 30 to 60 MB,
 * which should not come on top of building the scene (SCR-2382).
 */
export function heldMusic(hear: (sound: SessionSound) => void): {
  readonly hear: (sound: SessionSound) => void;
  readonly start: () => void;
} {
  let started = false;
  let floor: SessionSound | undefined;
  return {
    hear: (sound) => {
      if (started || sound.t !== "floor") hear(sound);
      else floor = sound;
    },
    start: () => {
      started = true;
      if (floor) hear(floor);
    },
  };
}

/**
 * A browser can take the graphics away from a page, which leaves the office frozen or blank: that
 * is said and logged (SCR-2324). Returns how to stop listening, before the session lets it go.
 */
export function watchGraphics(
  canvas: HTMLCanvasElement,
  props: { readonly current: PlayScreenProps },
): () => void {
  const lost = (): void => {
    props.current.onDiagnostic?.("The browser took the graphics context away.");
    props.current.onNotice("The 3D view stopped. If it stays that way, exit and play again.");
  };
  canvas.addEventListener("webglcontextlost", lost);
  return () => {
    canvas.removeEventListener("webglcontextlost", lost);
  };
}
