import { isKey } from "./keybindings";
import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { off } from "../ui";

/**
 * One line of the in-game start menu (the Menu button, bottom left). Other windows plug in by
 * adding an entry (PlayScreen's `menuEntries` prop); a hotkey shows beside the label and, when the
 * entry has a `code`, the menu itself listens for that key.
 */
export interface StartMenuEntry {
  readonly id: string;
  readonly label: string;
  /** Puts a "!" after the label and on the Menu button; says what is new. */
  readonly mark?: string | undefined;
  /** Hotkey text shown in the menu, e.g. "L". Optional. */
  readonly key?: string;
  /** `KeyboardEvent.code` the menu listens for (e.g. "KeyL"). Leave out when a window handles its own key. */
  readonly code?: string;
  /** False greys the entry out. Default true. */
  readonly enabled?: boolean;
  readonly run: () => void;
}

/** Runs the entry whose `code` matches the key, unless typing in a field or `blocked`. */
export function useEntryHotkeys(entries: readonly StartMenuEntry[], blocked: boolean): void {
  const latest = useRef({ entries, blocked });
  latest.current = { entries, blocked };
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.tagName === "INPUT" || t?.tagName === "TEXTAREA" || t?.tagName === "SELECT") return;
      const { entries: list, blocked: off } = latest.current;
      if (off) return;
      const hit = list.find((x) => x.code === e.code && x.enabled !== false);
      if (!hit) return;
      e.preventDefault();
      hit.run();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

/** The red "!" of something to do: on the Menu, then on the thing itself. */
export function Mark(props: { readonly says: string }): JSX.Element {
  return (
    <strong class="play__mark" title={props.says}>
      !<span class="visually-hidden"> {props.says}</span>
    </strong>
  );
}

/** The Menu button and its launcher, in the style of a start menu. Esc closes it. */
export function StartMenu(props: {
  readonly entries: readonly StartMenuEntry[];
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}): JSX.Element {
  const open = props.open;
  const setOpen = props.onOpenChange;
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent): void => {
      if (!isKey(e, "cancel")) return;
      e.stopImmediatePropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, [open]);
  const marked = props.entries.find((x) => x.mark)?.mark;
  return (
    <div class="play__start">
      {open ? (
        <ul class="play__start-list" role="menu" aria-label="Menu">
          {props.entries.map((x) => (
            <li key={x.id} role="none">
              <button
                type="button"
                role="menuitem"
                class="play__start-item"
                {...off(x.enabled === false && "Not available in this world.")}
                onClick={() => {
                  setOpen(false);
                  x.run();
                }}
              >
                <span>
                  {x.label}
                  {x.mark ? <Mark says={x.mark} /> : null}
                </span>
                {x.key ? <kbd>{x.key}</kbd> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        class="play__pause-button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
      >
        Menu
        {!open && marked ? <Mark says={marked} /> : null}
      </button>
    </div>
  );
}
