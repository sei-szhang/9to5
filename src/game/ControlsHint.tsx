import type { JSX } from "preact";
import { controlsKind, type ControlsKind } from "./device-text";
import { useStartPopupKeys } from "./start-popup";
import { HelpSwitch, type HelpSetting } from "./GameHelp";

type Icon = "keys" | "click" | "turn" | "zoom" | "tap" | "drag" | "pinch" | "walk" | "look";

const MOUSE =
  "M24 8c8 0 12 6 12 14v8c0 8-5 12-12 12s-12-4-12-12v-8c0-8 4-14 12-14zM24 8v14M12 22h24";
const HAND = "M20 40l-8-12q-1-4 4-2l4 4V14q3-4 6 0v12l10 2q3 1 2 4l-2 10z";

/** The drawing of each control: an outline, and what is done with it. */
const ICONS: Readonly<Record<Icon, { readonly line: string; readonly mark?: string }>> = {
  keys: {
    line: "M18 6h12v12H18zM4 22h12v12H4zM18 22h12v12H18zM32 22h12v12H32z",
    mark: "M24 9l-3 5h6zM24 31l-3-5h6zM7 28l5-3v6zM41 28l-5-3v6z",
  },
  click: { line: MOUSE, mark: "M23 9c-6 0-10 5-10 12h10z" },
  turn: { line: MOUSE, mark: "M25 9c6 0 10 5 10 12H25zM1 25l7-5v10zM47 25l-7-5v10z" },
  zoom: { line: MOUSE, mark: "M22 11h4v9h-4zM42 6l5 8H37zM42 30l5-8H37z" },
  tap: { line: `${HAND}M15 14a8 8 0 0116 0` },
  drag: { line: HAND, mark: "M2 14l8-6v12zM46 14l-8-6v12z" },
  // A thumb stick with its four ways, and an eye.
  walk: {
    line: "M24 12a12 12 0 100 24 12 12 0 000-24z",
    mark: "M24 18a6 6 0 100 12 6 6 0 000-12zM24 2l-5 7h10zM24 46l-5-7h10zM2 24l7-5v10zM46 24l-7-5v10z",
  },
  look: {
    line: "M3 24q9-13 21-13t21 13q-9 13-21 13T3 24z",
    mark: "M24 17a7 7 0 100 14 7 7 0 000-14z",
  },
  pinch: { line: HAND, mark: "M4 4h11l-4 3 6 6-3 3-6-6-4 4zM44 4H33l4 3-6 6 3 3 6-6 4 4z" },
};

const STEPS: Readonly<Record<ControlsKind, readonly (readonly [Icon, string, string])[]>> = {
  mouse: [
    ["keys", "Move", "WASD or arrow keys"],
    ["click", "Walk or use", "Click the floor, a person, or a thing"],
    ["turn", "Turn the camera", "Drag with the right button"],
    ["zoom", "Zoom", "Mouse wheel"],
  ],
  touch: [
    ["tap", "Move", "Tap the floor to walk there"],
    ["tap", "Use", "Tap a person or a thing"],
    ["drag", "Turn the camera", "Drag with one finger"],
    ["pinch", "Zoom", "Pinch with two fingers"],
    ["walk", "Move (First person)", "Drag on the left half"],
    ["look", "Look (First person)", "Drag on the right half"],
  ],
};

/** The picture of the basic controls, shown as a run starts and on Settings → Controls. */
export function ControlsCard({ kind }: { readonly kind: ControlsKind }): JSX.Element {
  return (
    <ul class="controls-card">
      {STEPS[kind].map(([icon, what, how]) => (
        <li key={what}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path class="controls-card__line" d={ICONS[icon].line} />
            {ICONS[icon].mark === undefined ? null : (
              <path class="controls-card__mark" d={ICONS[icon].mark} />
            )}
          </svg>
          <strong>{what}</strong>
          <span>{how}</span>
        </li>
      ))}
    </ul>
  );
}

/** Over the office as a run starts: any click or tap off the switch, or Esc, removes it. */
export function ControlsOverlay(props: {
  readonly help: HelpSetting;
  readonly onClose: () => void;
}): JSX.Element {
  const dialog = useStartPopupKeys(props.onClose);
  return (
    <div
      ref={dialog}
      tabIndex={-1}
      class="controls-hint"
      role="dialog"
      aria-modal="true"
      aria-label="Basic controls"
      onClick={props.onClose}
    >
      <ControlsCard kind={controlsKind()} />
      <p>{controlsKind() === "touch" ? "Tap" : "Click"} anywhere to start</p>
      <div
        class="controls-hint__switch"
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <HelpSwitch help={props.help} />
      </div>
    </div>
  );
}
