import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { PerkTree } from "../../game";
import {
  epCap,
  offeredPerks,
  type OfferedPerk,
  type PerksConfig,
  type ScenarioPackage,
} from "../../workweek";
import {
  buyAllPerks,
  buyPerk,
  canBuyAll,
  ownedPerks,
  refundAllPerks,
  refundPerk,
  toggleEquip,
  type ScenarioProgress,
} from "../scenarios";

/**
 * The perks element of a variant, when it sells perks; without a variant, of the first one that
 * does.
 */
export function perksConfigOf(
  pkg: ScenarioPackage | undefined,
  file: (name: string) => unknown,
  variantId?: string,
): PerksConfig | undefined {
  const variants = pkg?.variants.filter((v) => variantId === undefined || v.id === variantId) ?? [];
  for (const v of variants) {
    const path = v.config.perks;
    const config = path === undefined ? undefined : (file(path) as PerksConfig | undefined);
    if (config?.enabled) return config;
  }
  return undefined;
}

/** Equips or unequips a perk: the others of its tier come off. */
export function equip(
  progress: ScenarioProgress,
  perk: OfferedPerk,
  offered: readonly OfferedPerk[],
): ScenarioProgress {
  const peers = offered.filter((p) => p.tier === perk.tier).map((p) => p.id);
  return toggleEquip(progress, perk.id, peers);
}

/** The lobby's Perks popup (SCR-1291, SCR-1400): the EP to spend and the tree. */
export function PerkShop(props: {
  readonly config: PerksConfig;
  readonly progress: ScenarioProgress;
  readonly onChange: (next: ScenarioProgress) => void;
  /** Opens the help page; it gets the most EP the pool holds. */
  readonly onHelp: (max: number) => void;
}): JSX.Element {
  const [progress, setProgress] = useState(props.progress);
  const apply = (next: ScenarioProgress): void => {
    setProgress(next);
    props.onChange(next);
  };
  const offered = offeredPerks(props.config);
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
                apply(buyAllPerks(progress, offered));
              }}
            >
              + All
            </button>
          ) : null}
          <button
            type="button"
            class="ui-button"
            title="Disable every perk"
            disabled={owned.size === 0}
            onClick={() => {
              apply(refundAllPerks(progress));
            }}
          >
            - All
          </button>
          <button
            type="button"
            class="ui-button"
            aria-label="Help"
            title="How perks work"
            onClick={() => {
              props.onHelp(max);
            }}
          >
            ?
          </button>
        </span>
      </div>
      <PerkTree
        perks={offered}
        owned={owned}
        shop={{
          ep: progress.ep,
          equipped: new Set(progress.perks?.equipped),
          onBuy: (p) => {
            apply(buyPerk(progress, p.id, p.cost));
          },
          onRefund: (p) => {
            apply(refundPerk(progress, p.id));
          },
          onEquip: (p) => {
            apply(equip(progress, p, offered));
          },
        }}
      />
    </div>
  );
}
