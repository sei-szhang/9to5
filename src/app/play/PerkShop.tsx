import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { PerkTree } from "../../game";
import {
  offeredPerks,
  type OfferedPerk,
  type PerksConfig,
  type ScenarioPackage,
} from "../../workweek";
import {
  buyPerk,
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

/** The lobby's Perks popup (SCR-1291): the scenario's EP and the tree to buy from. */
export function PerkShop(props: {
  readonly config: PerksConfig;
  readonly progress: ScenarioProgress;
  readonly onChange: (next: ScenarioProgress) => void;
}): JSX.Element {
  const [progress, setProgress] = useState(props.progress);
  const apply = (next: ScenarioProgress): void => {
    setProgress(next);
    props.onChange(next);
  };
  const owned = ownedPerks(progress);
  return (
    <div class="perk-shop">
      <p>
        <strong data-testid="perk-ep">{String(progress.ep)} EP</strong> to spend. Equip perks when
        you start a run.{" "}
        {owned.size > 0 ? (
          <button
            type="button"
            class="ui-button"
            onClick={() => {
              apply(refundAllPerks(progress));
            }}
          >
            Refund all
          </button>
        ) : null}
      </p>
      <PerkTree
        perks={offeredPerks(props.config)}
        lit={owned}
        shop={{
          ep: progress.ep,
          paid: progress.perks?.owned ?? {},
          onBuy: (p) => {
            apply(buyPerk(progress, p.id, p.cost));
          },
          onRefund: (p) => {
            apply(refundPerk(progress, p.id));
          },
        }}
      />
    </div>
  );
}
