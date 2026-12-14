import { signal, type ReadonlySignal } from "@preact/signals";
import type { ComponentChildren } from "preact";

/** Content of an open modal. `close` resolves the promise returned by `open`. */
export interface ModalSpec {
  readonly title: string;
  readonly render: (close: (result: unknown) => void) => ComponentChildren;
  /** Result reported when the user presses Escape or clicks the backdrop. */
  readonly dismissResult?: unknown;
}

/** An open modal in the stack. */
export interface OpenModal {
  readonly id: number;
  readonly spec: ModalSpec;
  readonly close: (result: unknown) => void;
}

/** Stack of in-app modals; replaces browser dialogs (FR-APP-04, FR-EXT-06). */
export class ModalStore {
  private readonly stack = signal<readonly OpenModal[]>([]);
  private nextId = 1;

  /** Open modals, bottom first. */
  get modals(): ReadonlySignal<readonly OpenModal[]> {
    return this.stack;
  }

  /** Opens a modal and resolves with the value passed to `close`. */
  open<T>(spec: ModalSpec): Promise<T> {
    return new Promise<T>((resolve) => {
      const id = this.nextId++;
      const close = (result: unknown): void => {
        this.stack.value = this.stack.value.filter((m) => m.id !== id);
        resolve(result as T);
      };
      this.stack.value = [...this.stack.value, { id, spec, close }];
    });
  }
}
