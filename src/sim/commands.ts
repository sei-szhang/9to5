import type { Vec2 } from "../core";

/**
 * Player commands, stamped with the tick they apply to (doc 08 §3). `MoveTo.interact` names a
 * connector to use on arrival (click on an interactable, D-036).
 */
export type Command =
  | {
      readonly t: "MoveTo";
      readonly tick: number;
      readonly target: Vec2;
      readonly interact?: string;
    }
  | { readonly t: "MoveDir"; readonly tick: number; readonly dir: Vec2; readonly hurry: boolean }
  | { readonly t: "Interact"; readonly tick: number; readonly connectorId?: string }
  | {
      readonly t: "ChooseFloor";
      readonly tick: number;
      readonly connectorId: string;
      readonly floorId: string;
    }
  | { readonly t: "CancelChoice"; readonly tick: number };

/** Commands in tick order; the replay log of a session (doc 08 §2). */
export class CommandQueue {
  private pending: Command[] = [];
  readonly log: Command[] = [];

  /** Queues a command. */
  push(command: Command): void {
    this.pending.push(command);
  }

  /** Drops what has not run yet. The log keeps only what did. */
  clear(): void {
    this.pending = [];
  }

  /** Removes and returns the commands due at or before `tick`, recording them in the log. */
  drain(tick: number): Command[] {
    const due = this.pending.filter((c) => c.tick <= tick);
    this.pending = this.pending.filter((c) => c.tick > tick);
    this.log.push(...due);
    return due;
  }
}
