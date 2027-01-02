/**
 * Why a button is off (SCR-1731). A `disabled` button gets no tap, so a button with a reason is
 * marked off with `aria-disabled` instead: a press shows the reason in a small popup beside it
 * and reaches nothing else. Spread {@link off} onto the button; {@link watchOff} does the rest.
 */
import { holdPopover } from "./popover";

/** What {@link off} puts on a button. */
export interface OffProps {
  readonly "aria-disabled"?: true;
  readonly "data-why"?: string;
  readonly title?: string;
  readonly "data-ticks"?: true;
}

/**
 * The attributes of a button that is off for `reason`; nothing when there is no reason. A reason
 * that counts down (`ticks`) shows in the popup on hover too, and not as the browser's tooltip,
 * which would stand still.
 */
export function off(reason: string | false | undefined, ticks = false): OffProps {
  if (!reason) return {};
  const props = { "aria-disabled": true, "data-why": reason } as const;
  return ticks ? { ...props, title: "", "data-ticks": true } : { ...props, title: reason };
}

/** How long the popup stays. */
const SHOWN_MS = 4000;
const GAP = 4;

let close: (() => void) | undefined;

/** Puts the popup under the button, above it when there is no room, inside the screen. */
function place(tip: HTMLElement, by: Element): void {
  const b = by.getBoundingClientRect();
  const t = tip.getBoundingClientRect();
  const below = b.bottom + GAP + t.height <= window.innerHeight;
  const top = below ? b.bottom + GAP : Math.max(GAP, b.top - GAP - t.height);
  const middle = b.left + b.width / 2 - t.width / 2;
  const left = Math.max(GAP, Math.min(middle, window.innerWidth - t.width - GAP));
  tip.style.left = `${String(left)}px`;
  tip.style.top = `${String(top)}px`;
}

function show(button: HTMLElement, reason: string, hovered = false): void {
  close?.();
  const tip = document.createElement("div");
  tip.className = "ui-why";
  tip.setAttribute("role", "status");
  tip.textContent = reason;
  // Inside an open dialog, or the dialog would cover it.
  (button.closest("dialog") ?? document.body).append(tip);
  place(tip, button);
  const away = (e: Event): void => {
    if (!button.contains(e.target as Node)) close?.();
  };
  const gone = (): void => close?.();
  const drop = holdPopover(gone);
  // A hovered popup stays as long as the pointer does.
  const timer = hovered ? undefined : setTimeout(gone, SHOWN_MS);
  // The popup follows the reason as it changes, and goes once the button is on again.
  const follow = new MutationObserver(() => {
    const now = button.getAttribute("data-why");
    if (now === null) gone();
    else tip.textContent = now;
  });
  follow.observe(button, { attributes: true, attributeFilter: ["data-why"] });
  document.addEventListener("pointerdown", away, true);
  document.addEventListener("scroll", gone, true);
  close = () => {
    close = undefined;
    clearTimeout(timer);
    follow.disconnect();
    drop();
    document.removeEventListener("pointerdown", away, true);
    document.removeEventListener("scroll", gone, true);
    tip.remove();
  };
}

/** Answers presses on buttons that are off with their reason; returns the way to stop. */
export function watchOff(doc: Document = document): () => void {
  const pressed = (e: Event): void => {
    const button = (e.target as Element).closest<HTMLElement>("[data-why]");
    const reason = button?.getAttribute("data-why");
    if (!button || !reason) return;
    e.preventDefault();
    e.stopPropagation();
    show(button, reason);
  };
  const ticking = (e: Event): HTMLElement | null =>
    (e.target as Element).closest<HTMLElement>("[data-ticks]");
  const over = (e: PointerEvent): void => {
    const button = e.pointerType === "mouse" ? ticking(e) : null;
    const reason = button?.getAttribute("data-why");
    if (button && reason && !button.contains(e.relatedTarget as Node | null))
      show(button, reason, true);
  };
  const out = (e: PointerEvent): void => {
    const button = e.pointerType === "mouse" ? ticking(e) : null;
    if (button && !button.contains(e.relatedTarget as Node | null)) close?.();
  };
  doc.addEventListener("click", pressed, true);
  doc.addEventListener("pointerover", over, true);
  doc.addEventListener("pointerout", out, true);
  return () => {
    doc.removeEventListener("click", pressed, true);
    doc.removeEventListener("pointerover", over, true);
    doc.removeEventListener("pointerout", out, true);
    close?.();
  };
}
