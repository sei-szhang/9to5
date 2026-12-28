/**
 * The drawing of a reward (SCR-2300): dots fly from where it was won to its bar at the top left,
 * which swells as they land; a bar that fell shakes. With reduced motion the bar only lights up.
 */
import { SOCIAL_AXIS_INFO } from "../../workweek";
import type { Bar, Moves } from "./values";
import "./rewards.css";

const DOTS = 4;
const FLY_MS = 650;
const STAGGER_MS = 70;
const MARK_MS = 700;

const TARGETS: Readonly<Record<"pp" | "ep" | "reputation", string>> = {
  pp: '.characterhud [data-testid="hud-pp"]',
  ep: '.characterhud [data-testid="hud-ep"]',
  reputation: ".characterhud__main .statbar",
};

function target(bar: Bar): HTMLElement | null {
  const selector =
    bar === "pp" || bar === "ep" || bar === "reputation"
      ? TARGETS[bar]
      : `.characterhud [data-testid="social-hud"] [data-axis="${bar}"]`;
  const el = document.querySelector<HTMLElement>(selector);
  return el && el.getBoundingClientRect().width > 0 ? el : null;
}

function middle(el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Where rewards come from: the person or thing in the panel, else the open window, else you. */
function origin(): { x: number; y: number } {
  for (const s of [".dock:not(.dock--strip) .dock__picture", ".computer__screen"]) {
    const el = document.querySelector(s);
    if (el && el.getBoundingClientRect().width > 0) return middle(el);
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function reducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Plays `name` on a bar, from the start even when it is still playing. */
function mark(el: HTMLElement, name: "fx-gain" | "fx-loss"): void {
  el.classList.remove("fx-gain", "fx-loss");
  // Reading a size starts the animation over.
  el.getBoundingClientRect();
  el.classList.add(name);
  window.setTimeout(() => {
    el.classList.remove(name);
  }, MARK_MS);
}

/** One dot from `from` to the bar, on a curve of its own. */
function dot(bar: Bar, from: { x: number; y: number }, el: HTMLElement, n: number): void {
  const node = document.createElement("span");
  if (typeof node.animate !== "function") return;
  node.className = "fx-dot";
  node.dataset.bar = bar;
  if (bar !== "pp" && bar !== "ep" && bar !== "reputation")
    node.style.background = SOCIAL_AXIS_INFO[bar].color;
  node.setAttribute("aria-hidden", "true");
  document.body.append(node);
  const to = middle(el);
  // Burst out around the start, then close in on the bar.
  const angle = (n / DOTS) * 2 * Math.PI + 0.6;
  const burst = { x: from.x + Math.cos(angle) * 40, y: from.y + Math.sin(angle) * 40 };
  const at = (p: { x: number; y: number }, scale: number): string =>
    `translate(${String(p.x)}px, ${String(p.y)}px) scale(${String(scale)})`;
  const flight = node.animate(
    [
      { transform: at(from, 0.4), opacity: 0 },
      { transform: at(burst, 1.2), opacity: 1, offset: 0.3 },
      { transform: at(to, 0.7), opacity: 1 },
    ],
    { duration: FLY_MS, delay: n * STAGGER_MS, easing: "ease-in", fill: "both" },
  );
  const land = (): void => {
    node.remove();
    if (n === 0) mark(el, "fx-gain");
  };
  flight.onfinish = land;
  flight.oncancel = () => {
    node.remove();
  };
}

/** Shows what moved. */
export function showMoves(m: Moves): void {
  const still = reducedMotion();
  const from = origin();
  for (const bar of m.up) {
    const el = target(bar);
    if (!el) continue;
    if (still) mark(el, "fx-gain");
    else for (let n = 0; n < DOTS; n += 1) dot(bar, from, el, n);
  }
  for (const bar of m.down) {
    const el = target(bar);
    if (el) mark(el, "fx-loss");
  }
}

/** A short buzz for a gain, two for a loss; nothing where the device cannot (iPhone). */
export function buzz(m: Moves): void {
  if (typeof navigator.vibrate !== "function") return;
  if (m.up.length > 0) navigator.vibrate(35);
  else if (m.down.length > 0) navigator.vibrate([60, 60, 60]);
}
