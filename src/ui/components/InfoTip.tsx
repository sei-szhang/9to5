import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

/**
 * A small "i" that shows lines of detail on hover or keyboard focus, and on tap for a phone. A tap
 * elsewhere or Esc puts it away.
 */
export function InfoTip(props: {
  /** Accessible name of the button. */
  readonly label: string;
  readonly lines: readonly string[];
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e: Event): void => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <span class="ui-infotip" ref={root} data-open={open}>
      <button
        type="button"
        class="ui-infotip__button"
        aria-label={props.label}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
      >
        i
      </button>
      <span class="ui-infotip__body" role="tooltip">
        {props.lines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </span>
    </span>
  );
}
