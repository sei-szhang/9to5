import { useLayoutEffect } from "preact/hooks";

/** A part of the screen, in screen pixels. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Offsets from the screen edges and the width, in screen pixels. */
export interface NoticePlace {
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
}

/** Narrower than this (at zoom 1), a notice is too thin to read. */
export const MIN_NOTICE_WIDTH = 150;

/**
 * Where the notices of the Play screen go (SCR-1460): the bottom right corner, level with the Menu
 * button. When what stands along the bottom (clock, auto play or hint banner, interaction panel)
 * leaves less than
 * `minWidth` of that corner free, notices stand above them instead, clear of the joystick.
 */
export function placeNotices(
  screen: { readonly width: number; readonly height: number },
  menu: Box,
  bars: readonly Box[],
  joystick: Box | null,
  minWidth: number,
): NoticePlace {
  const edge = menu.left;
  const end = Math.max(menu.right, ...bars.map((b) => b.right));
  const room = screen.width - end - 2 * edge;
  if (room >= minWidth) return { right: edge, bottom: screen.height - menu.bottom, width: room };
  const top = Math.min(menu.top, ...bars.map((b) => b.top));
  const left = joystick ? joystick.right + edge : edge;
  return { right: edge, bottom: screen.height - top + edge, width: screen.width - edge - left };
}

/** Upright phones, as in compact.css: there the clock bar fills what the notices leave. */
const UPRIGHT = "(max-width: 40rem) and (orientation: portrait)";
/** The share of an upright phone's width that a notice beside the clock takes, and its most. */
const BESIDE_SHARE = 0.4;
const BESIDE_MAX = 256;
/** Room the clock needs after its time, for the progress bar (at zoom 1). */
const CLOCK_EXTRA = 40;

/** A notice beside the clock on an upright phone, and how wide the clock is up to it. */
export interface Beside extends NoticePlace {
  readonly clockWidth: number;
}

/**
 * On an upright phone (SCR-1596): the notice column takes the bottom right corner and the clock bar
 * ends one margin short of it. Undefined when that would leave the clock less than `minClock`.
 */
export function placeBeside(
  screen: { readonly width: number; readonly height: number },
  menu: Box,
  clockLeft: number,
  minClock: number,
  zoom: number,
): Beside | undefined {
  const edge = menu.left;
  const share = screen.width * BESIDE_SHARE;
  const width = Math.min(Math.max(share, MIN_NOTICE_WIDTH * zoom), BESIDE_MAX * zoom);
  const clockWidth = screen.width - 2 * edge - width - clockLeft;
  if (clockWidth < minClock) return undefined;
  return { right: edge, bottom: screen.height - menu.bottom, width, clockWidth };
}

/** How often the row is measured again, for a change that nothing reported. */
const AGAIN_MS = 1000;

const PROPERTIES = ["--notice-right", "--notice-bottom", "--notice-width"] as const;
/** Set on the Play screen while a notice stands in the clock's row. */
const BESIDE_MARK = "data-notice-beside";

const zoomOf = (el: Element): number => Number(getComputedStyle(el).getPropertyValue("zoom")) || 1;

const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Offsets of a zoomed element are zoomed too, so they are written unzoomed. */
function write(toasts: HTMLElement, at: NoticePlace): void {
  const zoom = zoomOf(toasts);
  const values = [at.right, at.bottom, at.width];
  PROPERTIES.forEach((name, i) => {
    toasts.style.setProperty(name, `${String((values[i] ?? 0) / zoom)}px`);
  });
}

/** Gives the clock bar the whole row again. */
function freeClock(play: HTMLElement): void {
  play.style.removeProperty("--clock-width");
  play.removeAttribute(BESIDE_MARK);
}

/** Ends the clock short of a notice beside it; false when the notice has to go elsewhere. */
function standBeside(play: HTMLElement, toasts: HTMLElement, menu: Element): boolean {
  const clock = play.querySelector(".play__clock");
  const time = play.querySelector(".play__clock-time");
  if (!clock || !time) return false;
  const zoom = zoomOf(clock);
  const at = placeBeside(
    { width: window.innerWidth, height: window.innerHeight },
    menu.getBoundingClientRect(),
    clock.getBoundingClientRect().left,
    time.getBoundingClientRect().width + CLOCK_EXTRA * zoom,
    zoomOf(toasts),
  );
  if (!at) return false;
  play.style.setProperty("--clock-width", `${String(at.clockWidth / zoom)}px`);
  play.setAttribute(BESIDE_MARK, "");
  write(toasts, at);
  // The auto play or hint banner above the clock may reach into the notice's corner.
  const corner = toasts.getBoundingClientRect();
  return ![".play__assist", ".play__hint"].some((s) => {
    const el = play.querySelector(s);
    return el !== null && overlaps(el.getBoundingClientRect(), corner);
  });
}

/**
 * Measures the Play screen's bottom row and tells the toast stack (outside the Play screen) where
 * to stand, again whenever the window, the row or the notices change.
 */
export function useNoticePlacement(scales: string): void {
  useLayoutEffect(() => {
    const play = document.querySelector<HTMLElement>(".play");
    const toasts = document.querySelector<HTMLElement>(".ui-toasts");
    if (!play || !toasts || typeof ResizeObserver !== "function") return;
    const find = (selector: string): Element | null => play.querySelector(selector);
    const place = (): void => {
      freeClock(play);
      const menu = find(".play__start");
      if (!menu) return;
      // Notices a window hides take no room.
      const shown = [...toasts.children].some((t) => t.getClientRects().length > 0);
      if (window.matchMedia(UPRIGHT).matches) {
        if (!shown) return;
        if (standBeside(play, toasts, menu)) return;
        freeClock(play);
      }
      const bars = [".play__clock", ".play__assist", ".play__hint", ".dock"].flatMap((s) => {
        const el = find(s);
        return el ? [el.getBoundingClientRect()] : [];
      });
      const zoom = zoomOf(toasts);
      const at = placeNotices(
        { width: window.innerWidth, height: window.innerHeight },
        menu.getBoundingClientRect(),
        bars,
        find(".play__joystick")?.getBoundingClientRect() ?? null,
        MIN_NOTICE_WIDTH * zoom,
      );
      write(toasts, at);
    };
    const sizes = new ResizeObserver(place);
    const watch = (): void => {
      sizes.disconnect();
      const parts = [".play__start", ".play__clock", ".play__assist", ".play__hint", ".dock"];
      for (const s of [...parts, ".play__joystick"]) {
        const el = find(s);
        if (el) sizes.observe(el);
      }
      place();
    };
    // The bottom row's parts come and go, a window opening hides notices, and a new or closed
    // notice is a reason to measure again.
    const parts = new MutationObserver(watch);
    parts.observe(play, { childList: true, subtree: true });
    parts.observe(toasts, { childList: true });
    window.addEventListener("resize", place);
    const again = window.setInterval(place, AGAIN_MS);
    watch();
    return () => {
      parts.disconnect();
      sizes.disconnect();
      window.removeEventListener("resize", place);
      window.clearInterval(again);
      for (const name of PROPERTIES) toasts.style.removeProperty(name);
      freeClock(play);
    };
  }, [scales]);
}
