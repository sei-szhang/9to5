import { signal, type ReadonlySignal } from "@preact/signals";

/** Toast severity. */
export type ToastKind = "info" | "success" | "warning" | "error" | "mail" | "reward";

/** A transient message in the status area (FR-APP-04). */
export interface Toast {
  readonly id: number;
  readonly kind: ToastKind;
  readonly text: string;
  /** A button on the toast; using it also dismisses the toast. */
  readonly action?: { readonly label: string; readonly run: () => void } | undefined;
}

/** A long-running task shown in the status bar. */
export interface StatusTask {
  readonly id: number;
  readonly label: string;
  /** 0..1, or undefined when progress is unknown. */
  readonly progress: number | undefined;
}

/** Handle for updating or finishing a task. */
export interface TaskHandle {
  update(progress: number | undefined, label?: string): void;
  done(): void;
}

/** Timer functions, injectable for tests. */
export interface StatusTimers {
  setTimeout(fn: () => void, ms: number): unknown;
}

/** Durations for automatic toast dismissal. */
export interface StatusDurations {
  readonly toastMs: number;
  readonly errorToastMs: number;
}

/** Non-blocking status area state: toasts and task progress (FR-APP-04). */
export class StatusStore {
  private readonly toastList = signal<readonly Toast[]>([]);
  private readonly taskList = signal<readonly StatusTask[]>([]);
  private nextId = 1;

  constructor(
    private readonly durations: StatusDurations,
    private readonly timers: StatusTimers = { setTimeout: (fn, ms) => setTimeout(fn, ms) },
  ) {}

  /** Visible toasts, oldest first. */
  get toasts(): ReadonlySignal<readonly Toast[]> {
    return this.toastList;
  }

  /** Running tasks. */
  get tasks(): ReadonlySignal<readonly StatusTask[]> {
    return this.taskList;
  }

  /** Shows a toast that dismisses itself; errors stay longer. */
  notify(kind: ToastKind, text: string, action?: Toast["action"]): number {
    const id = this.nextId++;
    this.toastList.value = [...this.toastList.value, { id, kind, text, action }];
    const ms = kind === "error" ? this.durations.errorToastMs : this.durations.toastMs;
    this.timers.setTimeout(() => {
      this.dismiss(id);
    }, ms);
    return id;
  }

  /** Removes a toast. */
  dismiss(id: number): void {
    this.toastList.value = this.toastList.value.filter((t) => t.id !== id);
  }

  /** Starts a task in the status bar. */
  startTask(label: string): TaskHandle {
    const id = this.nextId++;
    this.taskList.value = [...this.taskList.value, { id, label, progress: undefined }];
    return {
      update: (progress, newLabel) => {
        this.taskList.value = this.taskList.value.map((t) =>
          t.id === id ? { id, label: newLabel ?? t.label, progress } : t,
        );
      },
      done: () => {
        this.taskList.value = this.taskList.value.filter((t) => t.id !== id);
      },
    };
  }
}
