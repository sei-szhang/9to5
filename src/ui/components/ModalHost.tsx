import { dismissPopover } from "../popover";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { JSX } from "preact";
import type { ModalStore, OpenModal } from "../modal-store";
import { CloseButton } from "./CloseButton";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Props for {@link ModalHost}. */
export interface ModalHostProps {
  readonly store: ModalStore;
}

/** Renders the modal stack; only the top modal is interactive (FR-EXT-06). */
export function ModalHost({ store }: ModalHostProps): JSX.Element | null {
  const modals = store.modals.value;
  const top = modals[modals.length - 1];
  return top ? <ModalFrame key={top.id} modal={top} /> : null;
}

function ModalFrame({ modal }: { readonly modal: OpenModal }): JSX.Element {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = `ui-modal-title-${modal.id}`;
  const bars = useBarHeights();
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    // The close button comes first in the DOM; start on the content's first control when there is
    // one. preventScroll: a long dialog opens at its top, not at its buttons.
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    (items.find((el) => !el.classList.contains("ui-close")) ?? items[0])?.focus({
      preventScroll: true,
    });
    return () => previous?.focus();
  }, []);
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      event.stopPropagation();
      if (!dismissPopover()) modal.close(modal.spec.dismissResult);
    } else if (event.key === "Tab") {
      trapFocus(event, dialogRef.current);
    }
  };
  return (
    <div
      class="ui-modal-scrim"
      style={bars}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) modal.close(modal.spec.dismissResult);
      }}
    >
      <div
        ref={dialogRef}
        class="ui-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
      >
        <div class="dialog-head">
          <h2 id={titleId}>{modal.spec.title}</h2>
          <CloseButton
            onClose={() => {
              modal.close(modal.spec.dismissResult);
            }}
          />
        </div>
        {modal.spec.render(modal.close)}
      </div>
    </div>
  );
}

/** The heights of the page's top bar and version bar, which a dialog stays between (SCR-960). */
function useBarHeights(): Record<string, string> {
  const [heights, setHeights] = useState<Record<string, string>>({});
  useLayoutEffect(() => {
    const measure = (): void => {
      const height = (s: string): string =>
        `${String(document.querySelector(s)?.getBoundingClientRect().height ?? 0)}px`;
      setHeights({ "--header-h": height(".app-header"), "--footer-h": height(".ui-status-area") });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
    };
  }, []);
  return heights;
}

/** Keeps Tab focus inside the dialog. */
function trapFocus(event: KeyboardEvent, root: HTMLElement | null): void {
  if (!root) return;
  const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}
