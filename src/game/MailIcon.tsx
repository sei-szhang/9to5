import { useStationWords } from "./station-words";
import { APP_NAMES, type StationWords } from "../workweek";
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Button } from "../ui";
import { isKey } from "./keybindings";

const ENVELOPE = "M3 5h18v14H3zM3 6l9 7 9-7";
const COMPUTER = "M3 4h18v12H3zM9 20h6M12 16v4";

/** The popup's teleport to the computer: why it is off, or what a press does. */
export interface MailTeleport {
  readonly why: string | undefined;
  readonly go: () => void;
}

/**
 * An envelope with a dot while there is unread mail (SCR-1190). It opens a small popup with the
 * unread count and the teleport to the computer (SCR-1782); mail itself is read at the computer.
 * With Remote Work (SCR-1401) it is a computer that opens it from anywhere.
 */
export function MailIcon(props: {
  readonly unread: number;
  /** Opens the computer; set only with Remote Work. */
  readonly onOpen?: (() => void) | undefined;
  readonly teleport: MailTeleport;
  /** Walks back to the computer (SCR-2494). */
  readonly onWalk: () => void;
}): JSX.Element {
  const { unread, onOpen } = props;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useDismiss(open, box, () => {
    setOpen(false);
  });
  const words = useStationWords();
  const inbox = mailLine(unread, words);
  const label = onOpen ? `Open your ${words.name} (${inbox})` : inbox;
  return (
    <span class="mailbox" ref={box}>
      <button
        type="button"
        class="mailicon mailicon--open"
        aria-label={label}
        title={label}
        aria-expanded={onOpen ? undefined : open}
        data-testid={onOpen ? "remote-computer" : "mail"}
        data-unread={String(unread)}
        onClick={
          onOpen ??
          (() => {
            setOpen(!open);
          })
        }
      >
        {onOpen && words.mark !== undefined ? (
          <span aria-hidden="true">{words.mark}</span>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d={onOpen ? COMPUTER : ENVELOPE}
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
          </svg>
        )}
        {unread > 0 ? <span class="mailicon__dot" /> : null}
      </button>
      {open && !onOpen ? (
        <div class="mailpop" role="dialog" aria-label={ownInbox(words) ? words.apps.inbox : "Mail"}>
          <p>{inbox}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setOpen(false);
              props.onWalk();
            }}
          >
            Go here
          </Button>
          <Button
            variant="secondary"
            why={props.teleport.why}
            onClick={() => {
              setOpen(false);
              props.teleport.go();
            }}
          >
            {words.renamed ? `Teleport to the ${words.name}` : "Teleport to computer"}
          </Button>
        </div>
      ) : null}
    </span>
  );
}

/** The world calls its Inbox something else (SCR-2000). */
const ownInbox = (words: StationWords): boolean => words.apps.inbox !== APP_NAMES.inbox;

/** "2 unread mail" or "Inbox read", in the world's words. */
function mailLine(unread: number, words: StationWords): string {
  if (!ownInbox(words)) return unread > 0 ? `${String(unread)} unread mail` : "Inbox read";
  return unread > 0 ? `${words.apps.inbox}: ${String(unread)} unread` : `${words.apps.inbox} read`;
}

/** Esc or a press elsewhere puts the popup away. */
function useDismiss(
  open: boolean,
  box: { readonly current: HTMLElement | null },
  close: () => void,
): void {
  const shut = useRef(close);
  shut.current = close;
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent): void => {
      if (!isKey(e, "cancel")) return;
      e.stopImmediatePropagation();
      shut.current();
    };
    const onPress = (e: Event): void => {
      if (e.target instanceof Node && !box.current?.contains(e.target)) shut.current();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPress, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPress, true);
    };
  }, [open]);
}
