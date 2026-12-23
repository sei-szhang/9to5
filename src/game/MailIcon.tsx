import type { JSX } from "preact";

/**
 * An envelope with a dot while there is unread mail (SCR-1190). It only tells: mail is read at
 * the start computer.
 */
export function MailIcon({ unread }: { readonly unread: number }): JSX.Element {
  const label = unread > 0 ? `${String(unread)} unread mail, check your computer` : "Inbox read";
  return (
    <span class="mailicon" role="img" aria-label={label} title={label} data-unread={String(unread)}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          d="M3 5h18v14H3zM3 6l9 7 9-7"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
        />
      </svg>
      {unread > 0 ? <span class="mailicon__dot" /> : null}
    </span>
  );
}
