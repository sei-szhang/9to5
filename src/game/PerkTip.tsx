import type { JSX } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { holdPopover } from "../ui";
import { PerkIcon } from "./PerkIcon";
import type { OfferedPerk } from "../workweek";

/** The nearest ancestor that cuts off what is inside it. */
function clip(of: Element): DOMRect {
  for (let e = of.parentElement; e; e = e.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight) {
      return e.getBoundingClientRect();
    }
  }
  return new DOMRect(0, 0, window.innerWidth, window.innerHeight);
}

/**
 * Where the popup goes, in the tree's own pixels (it may be zoomed): under the icon, above it when
 * there is no room below, and never past a side of the tree or the screen.
 */
function place(tree: HTMLElement, icon: Element, tip: HTMLElement): { left: number; top: number } {
  const t = tree.getBoundingClientRect();
  const i = icon.getBoundingClientRect();
  const scale = t.width / tree.offsetWidth || 1;
  const seen = clip(tree);
  const bottom = Math.min(seen.bottom, window.innerHeight) - 4;
  const height = tip.offsetHeight * scale;
  const below = i.bottom + height <= bottom || i.top - height < Math.max(seen.top, 0);
  const top = below ? i.bottom - t.top : i.top - t.top - height;
  const middle = (i.left + i.width / 2 - t.left) / scale;
  const left = Math.max(
    0,
    Math.min(middle - tip.offsetWidth / 2, t.width / scale - tip.offsetWidth),
  );
  return { left, top: top / scale };
}

/**
 * What a perk does, in a small popup beside its icon (SCR-1660). Not a dialog: a press elsewhere,
 * scrolling or Esc puts it away.
 */
export function PerkTip(props: {
  readonly id: string;
  readonly perk: OfferedPerk;
  readonly tree: { readonly current: HTMLElement | null };
  readonly onClose: () => void;
}): JSX.Element {
  const { perk, tree } = props;
  const tip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number }>();
  const close = useRef(props.onClose);
  close.current = props.onClose;
  useLayoutEffect(() => {
    const icon = tree.current?.querySelector(`[data-perk="${perk.id}"] .perk__app`);
    if (tree.current && icon && tip.current) setAt(place(tree.current, icon, tip.current));
  }, [perk.id]);
  useEffect(() => {
    const drop = holdPopover(() => {
      close.current();
    });
    const away = (e: Event): void => {
      const on = e.target as Element;
      if (!on.closest(".perk__app, .perks__tip")) close.current();
    };
    const scrolled = (e: Event): void => {
      if (e.target !== tip.current) close.current();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("scroll", scrolled, { capture: true });
    return () => {
      drop();
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("scroll", scrolled, { capture: true });
    };
  }, [perk.id]);
  return (
    <div
      ref={tip}
      id={props.id}
      class="perks__tip"
      role="tooltip"
      data-testid="perk-info"
      style={
        at ? { left: `${String(at.left)}px`, top: `${String(at.top)}px` } : { top: 0, left: 0 }
      }
    >
      <strong>
        <PerkIcon icon={perk.icon} /> {perk.name}
      </strong>{" "}
      {perk.text}
    </div>
  );
}
