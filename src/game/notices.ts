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
 * button. When the bars along the bottom (clock, auto play or hint banner) leave less than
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

const PROPERTIES = ["--notice-right", "--notice-bottom", "--notice-width"] as const;

/**
 * Measures the Play screen's bottom row and tells the toast stack (outside the Play screen) where
 * to stand, again whenever the window, the row or the notices change.
 */
export function useNoticePlacement(scales: string): void {
  useLayoutEffect(() => {
    const play = document.querySelector(".play");
    const toasts = document.querySelector<HTMLElement>(".ui-toasts");
    if (!play || !toasts || typeof ResizeObserver !== "function") return;
    const find = (selector: string): Element | null => play.querySelector(selector);
    const place = (): void => {
      const menu = find(".play__start");
      if (!menu) return;
      const bars = [".play__clock", ".play__assist", ".play__hint"].flatMap((s) => {
        const el = find(s);
        return el ? [el.getBoundingClientRect()] : [];
      });
      // Offsets of a zoomed element are zoomed too, so they are written unzoomed.
      const zoom = Number(getComputedStyle(toasts).getPropertyValue("zoom")) || 1;
      const at = placeNotices(
        { width: window.innerWidth, height: window.innerHeight },
        menu.getBoundingClientRect(),
        bars,
        find(".play__joystick")?.getBoundingClientRect() ?? null,
        MIN_NOTICE_WIDTH * zoom,
      );
      const values = [at.right, at.bottom, at.width];
      PROPERTIES.forEach((name, i) => {
        toasts.style.setProperty(name, `${String((values[i] ?? 0) / zoom)}px`);
      });
    };
    const sizes = new ResizeObserver(place);
    const watch = (): void => {
      sizes.disconnect();
      const parts = [".play__start", ".play__clock", ".play__assist", ".play__hint"];
      for (const s of [...parts, ".play__joystick"]) {
        const el = find(s);
        if (el) sizes.observe(el);
      }
      place();
    };
    // The bottom row's parts come and go; a new notice is a reason to measure again.
    const parts = new MutationObserver(watch);
    parts.observe(play, { childList: true });
    parts.observe(toasts, { childList: true });
    window.addEventListener("resize", place);
    watch();
    return () => {
      parts.disconnect();
      sizes.disconnect();
      window.removeEventListener("resize", place);
      for (const name of PROPERTIES) toasts.style.removeProperty(name);
    };
  }, [scales]);
}
