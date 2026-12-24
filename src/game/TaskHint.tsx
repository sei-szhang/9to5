import type { JSX, RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { TaskHint } from "./AssistBar";
import { overlayEsc } from "./close-lock";

/**
 * A hint asked for in the task list (SCR-1563): it pops up over the list, and the rows it is about
 * flash until the list is closed. `showRows` resets the filters, so that the rows can be seen.
 */
export function useTaskHint(showRows: () => void): {
  readonly give: (hint: TaskHint) => void;
  readonly popup: string | undefined;
  readonly dismiss: () => void;
  readonly ids: ReadonlySet<string>;
  readonly list: RefObject<HTMLDivElement | null>;
} {
  const [hint, setHint] = useState<TaskHint>();
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector(".is-hinted")?.scrollIntoView({ block: "nearest" });
  }, [hint]);
  return {
    give: (next) => {
      setHint(next);
      setOpen(true);
      if (next.taskIds.length > 0) showRows();
    },
    popup: open ? hint?.text : undefined,
    dismiss: () => {
      setOpen(false);
    },
    ids: new Set(hint?.taskIds),
    list,
  };
}

/** The hint itself, over the task list; OK or Esc puts it away and leaves the list. */
export function HintPopup(props: {
  readonly text: string;
  readonly onClose: () => void;
}): JSX.Element {
  const close = useRef(props.onClose);
  close.current = props.onClose;
  const ok = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const esc = (): void => {
      close.current();
    };
    overlayEsc.current = esc;
    ok.current?.focus();
    return () => {
      if (overlayEsc.current === esc) overlayEsc.current = undefined;
    };
  }, []);
  return (
    <div class="ww-hintpop">
      <div class="ww-hintpop__card" role="alertdialog" aria-label="Hint">
        <p data-testid="task-hint">
          <strong>Hint</strong> {props.text}
        </p>
        <button
          ref={ok}
          type="button"
          class="computer__button ww-offer__accept"
          onClick={props.onClose}
        >
          OK
        </button>
      </div>
    </div>
  );
}
