import type { JSX } from "preact";
import {
  PERK_THEME_NAMES,
  PERK_THEMES,
  PERK_TIERS,
  type OfferedPerk,
  type PerkTier,
} from "../workweek";
import "./perks.css";

/** What a perk's card can do: buy and refund in the lobby, equip in character select. */
export interface PerkTreeProps {
  readonly perks: readonly OfferedPerk[];
  /** Perks bought (shop, equip) or in force (view), lit on the tree. */
  readonly lit: ReadonlySet<string>;
  /** Equip mode: the perks chosen for the run. */
  readonly chosen?: ReadonlySet<string> | undefined;
  /** Shop mode: the EP to spend, with what buying and refunding do. */
  readonly shop?: {
    readonly ep: number;
    /** What each owned perk was bought for. */
    readonly paid: Readonly<Record<string, number>>;
    readonly onBuy: (perk: OfferedPerk) => void;
    readonly onRefund: (perk: OfferedPerk) => void;
  };
  /** Equip mode: an owned perk was clicked. */
  readonly onToggle?: ((perk: OfferedPerk) => void) | undefined;
}

/**
 * The perk tree (SCR-1291): themes as rows, tiers as columns. One component for buying, equipping
 * and looking, so all three read the same.
 */
export function PerkTree(props: PerkTreeProps): JSX.Element {
  const themes = PERK_THEMES.filter((t) => props.perks.some((p) => p.theme === t));
  return (
    <div class="perks" data-testid="perk-tree">
      {themes.map((theme) => (
        <section key={theme} class={`perks__theme perks__theme--${theme}`}>
          <h4>{PERK_THEME_NAMES[theme]}</h4>
          <div class="perks__tiers">
            {PERK_TIERS.map((tier) => (
              <Tier key={tier} {...props} tier={tier} theme={theme} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function Tier(
  props: PerkTreeProps & { readonly tier: PerkTier; readonly theme: string },
): JSX.Element {
  const here = props.perks.filter((p) => p.theme === props.theme && p.tier === props.tier);
  return (
    <div class={`perks__tier${here.length === 0 ? " is-empty" : ""}`}>
      <span class="perks__tier-name">Tier {String(props.tier)}</span>
      {here.map((p) => (
        <Card key={p.id} {...props} perk={p} />
      ))}
    </div>
  );
}

function Card(props: PerkTreeProps & { readonly perk: OfferedPerk }): JSX.Element {
  const { perk, shop, onToggle } = props;
  const owned = props.lit.has(perk.id);
  const chosen = props.chosen?.has(perk.id) ?? false;
  const on = props.chosen ? chosen : owned;
  const body = (
    <>
      <span class="perks__name">
        <span aria-hidden="true">{perk.icon}</span> {perk.name}
      </span>
      <span class="perks__text">{perk.text}</span>
    </>
  );
  const cls = `perks__card${on ? " is-on" : ""}${owned || shop ? "" : " is-locked"}`;
  if (onToggle) {
    return (
      <button
        type="button"
        class={cls}
        data-perk={perk.id}
        aria-pressed={chosen}
        disabled={!owned}
        onClick={() => {
          onToggle(perk);
        }}
      >
        {body}
      </button>
    );
  }
  return (
    <div class={cls} data-perk={perk.id} data-on={on}>
      {body}
      {shop && owned ? (
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            shop.onRefund(perk);
          }}
        >
          Refund {String(shop.paid[perk.id] ?? 0)} EP
        </button>
      ) : null}
      {shop && !owned ? (
        <button
          type="button"
          class="ui-button ui-button--primary"
          disabled={shop.ep < perk.cost}
          onClick={() => {
            shop.onBuy(perk);
          }}
        >
          Buy for {String(perk.cost)} EP
        </button>
      ) : null}
    </div>
  );
}
