import { defaultSettings, type Settings } from "../../core";
import { Button, type TabSpec } from "../../ui";
import type { AppServices } from "../composition-root";

/** "Restore defaults" for the open tab, once the player has confirmed it. */
export async function restoreAfterConfirm(
  services: AppServices,
  tabs: readonly TabSpec[],
  tab: string,
  setDraft: (change: (draft: Settings) => Settings) => void,
): Promise<void> {
  const label = tabs.find((t) => t.id === tab)?.label ?? tab;
  if (await confirmRestore(services, label)) setDraft((d) => restoreTab(d, tab));
}

/** Asks before "Restore defaults" replaces what the player set on the open tab. */
function confirmRestore(services: AppServices, tabLabel: string): Promise<boolean> {
  return services.modals.open<boolean>({
    title: "Restore defaults?",
    dismissResult: false,
    render: (close) => (
      <>
        <p>
          The {tabLabel.toLowerCase()} settings go back to their defaults. Nothing is stored until
          you press Save settings.
        </p>
        <div class="button-row">
          <Button
            onClick={() => {
              close(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              close(true);
            }}
          >
            Restore
          </Button>
        </div>
      </>
    ),
  });
}

/** Restores the defaults of the settings the tab shows; the change stays a draft until saved. */
export function restoreTab(draft: Settings, tab: string): Settings {
  const defaults = defaultSettings();
  const next = structuredClone(draft);
  if (tab === "llm") next.llm = defaults.llm;
  else if (tab === "graphics") next.graphics = defaults.graphics;
  else if (tab === "ui") next.ui = defaults.ui;
  else if (tab === "audio") next.audio = defaults.audio;
  else if (tab === "game") next.game = defaults.game;
  return next;
}
