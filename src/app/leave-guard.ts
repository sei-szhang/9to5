/** A screen that has unsaved work and wants to be asked about before the page changes. */
export interface LeaveGuard {
  readonly dirty: () => boolean;
  /** Asks the person; resolves true to leave. */
  readonly confirm: () => Promise<boolean>;
}

/** What the guard needs from the browser: put the old hash back, and go to a new one. */
export interface NavigationIo {
  readonly restore: (hash: string) => void;
  readonly go: (hash: string) => void;
}

/**
 * Asks before the hash changes while a screen has unsaved edits (SCR-051). The router calls
 * {@link NavGuard.onChange} on each hash change: it returns true to let the change through; when it
 * returns false the old hash is put back and, if the person confirms, the new one is opened.
 */
export class NavGuard {
  private guard: LeaveGuard | undefined;
  private last: string;
  private asking = false;

  constructor(start: string) {
    this.last = start;
  }

  /** Sets (or with undefined, clears) the screen's guard. */
  set(guard: LeaveGuard | undefined): void {
    this.guard = guard;
  }

  /** True while there are edits a change of page would lose. */
  get dirty(): boolean {
    return this.guard?.dirty() ?? false;
  }

  onChange(next: string, io: NavigationIo): boolean {
    const guard = this.guard;
    if (!guard?.dirty() || next === this.last) {
      this.last = next;
      return true;
    }
    io.restore(this.last);
    if (!this.asking) {
      this.asking = true;
      void guard
        .confirm()
        .then((leave) => {
          if (!leave) return;
          this.guard = undefined;
          io.go(next);
        })
        .finally(() => {
          this.asking = false;
        });
    }
    return false;
  }
}

/** The app's guard, wired to `hashchange` by `createRouter`. */
export const navGuard = new NavGuard(typeof location === "undefined" ? "" : location.hash);
