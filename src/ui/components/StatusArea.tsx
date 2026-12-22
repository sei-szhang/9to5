import type { JSX } from "preact";
import type { StatusStore, ToastKind } from "../status-store";
import { Button } from "./Button";
import { ProgressBar } from "./ProgressBar";

/** Props for {@link StatusArea}. */
export interface StatusAreaProps {
  readonly store: StatusStore;
  /** Text shown at the left of the bar, e.g. the current building. */
  readonly context?: string;
}

/** Symbol before the text of toasts that stand out from plain game notices. */
const TOAST_ICON: Partial<Record<ToastKind, string>> = { mail: "✉", reward: "★" };

/** Persistent status bar plus toast stack (FR-APP-04). Never blocks the page. */
export function StatusArea({ store, context }: StatusAreaProps): JSX.Element {
  const tasks = store.tasks.value;
  return (
    <>
      <footer class="ui-status-area">
        <span>{context ?? "Ready"}</span>
        <div class="ui-status-area__tasks" aria-live="polite">
          {tasks.map((task) => (
            <span key={task.id} class="ui-status-area__task">
              {task.label}
              <ProgressBar value={task.progress} label={task.label} />
            </span>
          ))}
        </div>
      </footer>
      <div class="ui-toasts" role="status" aria-live="polite">
        {store.toasts.value.map((toast) => (
          <div key={toast.id} class={`ui-toast ui-toast--${toast.kind}`}>
            {TOAST_ICON[toast.kind] ? (
              <span class="ui-toast__icon" aria-hidden="true">
                {TOAST_ICON[toast.kind]}
              </span>
            ) : null}
            <span class="ui-toast__text">{toast.text}</span>
            {toast.action ? (
              <Button
                small
                onClick={() => {
                  toast.action?.run();
                  store.dismiss(toast.id);
                }}
              >
                {toast.action.label}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              small
              aria-label="Dismiss message"
              onClick={() => {
                store.dismiss(toast.id);
              }}
            >
              Dismiss
            </Button>
          </div>
        ))}
      </div>
    </>
  );
}
