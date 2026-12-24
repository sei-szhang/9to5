/**
 * Small popovers that Esc puts away before the window or dialog behind them (SCR-1660). Windows and
 * dialogs listen for Esc first, so they ask here before closing.
 */
const open: (() => void)[] = [];

/** Lists an open popover; call the result once it is gone. */
export function holdPopover(dismiss: () => void): () => void {
  open.push(dismiss);
  return () => {
    const at = open.indexOf(dismiss);
    if (at >= 0) open.splice(at, 1);
  };
}

/** Puts away the latest popover; false when none is open. */
export function dismissPopover(): boolean {
  const last = open.pop();
  last?.();
  return last !== undefined;
}
