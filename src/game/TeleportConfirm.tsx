import { createContext, type ComponentChildren, type JSX } from "preact";
import { useContext, useLayoutEffect, useState } from "preact/hooks";
import { Button, holdPopover } from "../ui";
import type { PerkId, WorkWeekRun } from "../workweek";
import { isKey } from "./keybindings";

/** Asks before a perk's teleport, then does `go`. */
export type TeleportAsk = (perk: PerkId, go: () => void) => void;

const Ask = createContext<TeleportAsk>((_perk, go) => {
  go();
});

/** The screen's way to ask before a teleport. */
export const useTeleportAsk = (): TeleportAsk => useContext(Ask);

/**
 * Every teleport by a perk asks first and says how long the recharge is (SCR-1911). Provides
 * {@link useTeleportAsk} to the screen inside it.
 */
export function TeleportGate(props: {
  readonly run: WorkWeekRun | undefined;
  readonly children: ComponentChildren;
}): JSX.Element {
  const [asked, setAsked] = useState<{ readonly go: () => void }>();
  const ask: TeleportAsk = (_perk, go) => {
    setAsked({ go });
  };
  return (
    <Ask.Provider value={ask}>
      {props.children}
      {asked && props.run ? (
        <TeleportDialog
          minutes={props.run.teleportRecharge}
          onCancel={() => {
            setAsked(undefined);
          }}
          onConfirm={() => {
            setAsked(undefined);
            asked.go();
          }}
        />
      ) : null}
    </Ask.Provider>
  );
}

/** "4 h", or "90 min" when the hours are not whole. */
export function rechargeText(minutes: number): string {
  return minutes % 60 === 0 ? `${String(minutes / 60)} h` : `${String(minutes)} min`;
}

function TeleportDialog(props: {
  readonly minutes: number;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  // It takes every key while up, so nothing behind it acts on one.
  useLayoutEffect(() => {
    const release = holdPopover(props.onCancel);
    const onKey = (e: KeyboardEvent): void => {
      e.stopImmediatePropagation();
      if (isKey(e, "cancel")) props.onCancel();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      release();
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  return (
    <div class="play__scrim play__scrim--teleport">
      <div class="play__dialog" role="alertdialog" aria-modal="true" aria-label="Teleport?">
        <h2>Teleport?</h2>
        <p>Recharges in {rechargeText(props.minutes)}.</p>
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onConfirm} autoFocus>
            Teleport
          </Button>
          <Button variant="ghost" onClick={props.onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
