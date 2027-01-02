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
const MIN_NOTICE_WIDTH = 150;

/**
 * Where the notices of the Play screen go (SCR-1460): the bottom right corner, level with the Menu
 * button. When what stands along the bottom (clock, auto play or hint banner, interaction panel)
 * leaves less than
 * `minWidth` of that corner free, notices stand above them instead.
 */
export function placeNotices(
  screen: { readonly width: number; readonly height: number },
  menu: Box,
  bars: readonly Box[],
  minWidth: number,
): NoticePlace {
  const edge = menu.left;
  const end = Math.max(menu.right, ...bars.map((b) => b.right));
  const room = screen.width - end - 2 * edge;
  if (room >= minWidth) return { right: edge, bottom: screen.height - menu.bottom, width: room };
  const top = Math.min(menu.top, ...bars.map((b) => b.top));
  return { right: edge, bottom: screen.height - top + edge, width: screen.width - 2 * edge };
}

/** How often the row is measured again, for a change that nothing reported. */
const AGAIN_MS = 1000;

const PROPERTIES = ["--notice-right", "--notice-bottom", "--notice-width"] as const;

const zoomOf = (el: Element): number => Number(getComputedStyle(el).getPropertyValue("zoom")) || 1;

/** Offsets of a zoomed element are zoomed too, so they are written unzoomed. */
function write(toasts: HTMLElement, at: NoticePlace): void {
  const zoom = zoomOf(toasts);
  const values = [at.right, at.bottom, at.width];
  PROPERTIES.forEach((name, i) => {
    toasts.style.setProperty(name, `${String((values[i] ?? 0) / zoom)}px`);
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
    if (!play || !toasts || typeof ResizeObserver !== "function") return undefined;
    const find = (selector: string): Element | null => play.querySelector(selector);
    const place = (): void => {
      const menu = find(".play__start");
      if (!menu) return;
      const bars = [".play__clock", ".play__assist", ".play__hint", ".dock"].flatMap((s) => {
        const el = find(s);
        return el ? [el.getBoundingClientRect()] : [];
      });
      const zoom = zoomOf(toasts);
      // The chat window counts only where it reaches into the notices' corner, as on a phone.
      const chat = find(".chatwin:not(.chatwin--faded)")?.getBoundingClientRect();
      if (chat && chat.right > window.innerWidth - MIN_NOTICE_WIDTH * zoom) bars.push(chat);
      const at = placeNotices(
        { width: window.innerWidth, height: window.innerHeight },
        menu.getBoundingClientRect(),
        bars,
        MIN_NOTICE_WIDTH * zoom,
      );
      write(toasts, at);
    };
    const sizes = new ResizeObserver(place);
    const watch = (): void => {
      sizes.disconnect();
      const parts = [".play__start", ".play__clock", ".play__assist", ".play__hint", ".dock"];
      for (const s of parts) {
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
    };
  }, [scales]);
}
