/**
 * The page itself never zooms on a phone (SCR-2430). Views with a zoom of their own (the camera,
 * the maps, a picture) handle their two fingers themselves and are not affected.
 *
 * Three layers, since no browser honors all of them: the viewport tag (index.html; iPhone ignores
 * it for pinches), `touch-action` (theme.css), and here the gesture events of iPhone Safari and a
 * cancelled two-finger move. A page that is zoomed all the same is left alone, and `page-zoomed` on
 * the root lifts every `touch-action`, so the player can pinch back out.
 */
export function holdPageZoom(win: ZoomWindow): () => void {
  const doc = win.document;
  const viewport = win.visualViewport;
  const zoomed = (): boolean => (viewport?.scale ?? 1) > ZOOMED;
  const block = (e: Event): void => {
    // A desktop trackpad sends gesture events too; its zoom is the browser's own business.
    if (win.navigator.maxTouchPoints > 0 && !zoomed() && e.cancelable) e.preventDefault();
  };
  const move = (e: Event): void => {
    if ((e as TouchEvent).touches.length > 1) block(e);
  };
  const mark = (): void => {
    doc.documentElement.classList.toggle("page-zoomed", zoomed());
  };
  // Not passive, or the browser ignores preventDefault.
  const options = { passive: false };
  doc.addEventListener("gesturestart", block, options);
  doc.addEventListener("gesturechange", block, options);
  doc.addEventListener("touchmove", move, options);
  viewport?.addEventListener("resize", mark);
  mark();
  return () => {
    doc.removeEventListener("gesturestart", block);
    doc.removeEventListener("gesturechange", block);
    doc.removeEventListener("touchmove", move);
    viewport?.removeEventListener("resize", mark);
  };
}

/** Above this the page counts as zoomed; browsers report 1 with rounding noise. */
const ZOOMED = 1.01;

/** What {@link holdPageZoom} uses of the window. */
export interface ZoomWindow {
  readonly document: Pick<Document, "addEventListener" | "removeEventListener"> & {
    readonly documentElement: { readonly classList: Pick<DOMTokenList, "toggle"> };
  };
  readonly navigator: { readonly maxTouchPoints: number };
  readonly visualViewport:
    | (Pick<VisualViewport, "addEventListener" | "removeEventListener"> & {
        readonly scale: number;
      })
    | null;
}
