import { stationWords, type StartingPoint } from "../../workweek";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { PerkTree, type UiSound, type Volumes } from "../../game";
import { HelpMark, off } from "../../ui";
import {
  epCap,
  offeredPerks,
  type OfferedPerk,
  type PerksConfig,
  type WorldPackage,
} from "../../workweek";
import {
  buyAllPerks,
  buyPerk,
  canBuyAll,
  ownedPerks,
  refundAllPerks,
  refundPerk,
  reprice,
  toggleEquip,
  type WorldProgress,
} from "../worlds";
import { playUiSound } from "../ui-sound";

/**
 * The perks element of a scenario, when it sells perks; without a scenario, of the first one that
 * does.
 */
export function perksConfigOf(
  pkg: WorldPackage | undefined,
  file: (name: string) => unknown,
  scenarioId?: string,
): PerksConfig | undefined {
  const scenarios =
    pkg?.scenarios.filter((v) => scenarioId === undefined || v.id === scenarioId) ?? [];
  for (const v of scenarios) {
    const path = v.config.perks;
    const config = path === undefined ? undefined : (file(path) as PerksConfig | undefined);
    if (config?.enabled) return config;
  }
  return undefined;
}

/** Equips or unequips a perk: the others of its tier come off. */
function equip(
  progress: WorldProgress,
  perk: OfferedPerk,
  offered: readonly OfferedPerk[],
): WorldProgress {
  const peers = offered.filter((p) => p.tier === perk.tier).map((p) => p.id);
  return toggleEquip(progress, perk.id, peers);
}

/** The lobby's Perks popup (SCR-1291, SCR-1400): the EP to spend and the tree. */
export function PerkShop(props: {
  readonly config: PerksConfig;
  readonly progress: WorldProgress;
  /** The world's starting point, for perk texts (SCR-2000). */
  readonly startingPoint?: StartingPoint | undefined;
  readonly onChange: (next: WorldProgress) => void;
  /** Opens the help page; it gets the most EP the pool holds. */
  readonly onHelp: (max: number) => void;
  /** Settings' volumes, for the perk sounds (SCR-2610). */
  readonly volumes: () => Volumes;
}): JSX.Element {
  const offered = offeredPerks(props.config, stationWords(props.startingPoint));
  // A pool saved before tiers asked for the earlier ones gives those perks back (SCR-1961).
  const [progress, setProgress] = useState(() => reprice(props.progress, offered));
  const apply = (next: WorldProgress, sound: UiSound): void => {
    playUiSound(sound, props.volumes());
    setProgress(next);
    props.onChange(next);
  };
  const max = epCap(props.config) ?? 0;
  const owned = ownedPerks(progress);
  return (
    <div class="perk-shop">
      <div class="perk-shop__top">
        <strong data-testid="perk-ep">
          EP: {String(progress.ep)} / {String(max)}
        </strong>
        <span class="perk-shop__tools">
          {canBuyAll(progress, offered) ? (
            <button
              type="button"
              class="ui-button"
              title="Enable every perk"
              onClick={() => {
                apply(buyAllPerks(progress, offered), "perk-enable");
              }}
            >
              + All
            </button>
          ) : null}
          <button
            type="button"
            class="ui-button"
            title="Disable every perk"
            {...off(owned.size === 0 && "No perk is enabled.")}
            onClick={() => {
              apply(refundAllPerks(progress), "perk-disable");
            }}
          >
            - All
          </button>
          <HelpMark
            onClick={() => {
              props.onHelp(max);
            }}
          />
        </span>
      </div>
      <PerkTree
        perks={offered}
        owned={owned}
        shop={{
          ep: progress.ep,
          equipped: new Set(progress.perks?.equipped),
          onBuy: (p) => {
            apply(buyPerk(progress, p.id, p.cost), "perk-enable");
          },
          onRefund: (p) => {
            // The later tiers that needed it go with it.
            apply(reprice(refundPerk(progress, p.id), offered), "perk-disable");
          },
          onEquip: (p) => {
            const wasOn = progress.perks?.equipped.includes(p.id) === true;
            apply(equip(progress, p, offered), wasOn ? "perk-unequip" : "perk-equip");
          },
        }}
      />
    </div>
  );
}
