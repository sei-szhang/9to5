import { useEffect, useRef } from "preact/hooks";
import type { JSX } from "preact";
import type { ModalStore, OpenModal } from "../modal-store";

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
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    // preventScroll: a long dialog opens at its top, not at its buttons.
    dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });
    return () => previous?.focus();
  }, []);
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      event.stopPropagation();
      modal.close(modal.spec.dismissResult);
    } else if (event.key === "Tab") {
      trapFocus(event, dialogRef.current);
    }
  };
  return (
    <div
      class="ui-modal-scrim"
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
        <h2 id={titleId}>{modal.spec.title}</h2>
        {modal.spec.render(modal.close)}
      </div>
    </div>
  );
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
