import type { JSX } from "preact";

const ENVELOPE = "M3 5h18v14H3zM3 6l9 7 9-7";
const COMPUTER = "M3 4h18v12H3zM9 20h6M12 16v4";

/**
 * An envelope with a dot while there is unread mail (SCR-1190). It only tells: mail is read at
 * the start computer. With Remote Work (SCR-1401) it is a computer that opens it from anywhere.
 */
export function MailIcon(props: {
  readonly unread: number;
  /** Opens the computer; set only with Remote Work. */
  readonly onOpen?: (() => void) | undefined;
}): JSX.Element {
  const { unread, onOpen } = props;
  const inbox = unread > 0 ? `${String(unread)} unread mail` : "Inbox read";
  const face = (
    <>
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
      {unread > 0 ? <span class="mailicon__dot" /> : null}
    </>
  );
  if (onOpen) {
    const label = `Open your computer (${inbox})`;
    return (
      <button
        type="button"
        class="mailicon mailicon--open"
        aria-label={label}
        title={label}
        data-testid="remote-computer"
        data-unread={String(unread)}
        onClick={onOpen}
      >
        {face}
      </button>
    );
  }
  const label = unread > 0 ? `${inbox}, check your computer` : inbox;
  return (
    <span class="mailicon" role="img" aria-label={label} title={label} data-unread={String(unread)}>
      {face}
    </span>
  );
}
