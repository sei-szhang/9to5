import type { JSX } from "preact";
import { useId, useRef, useState } from "preact/hooks";
import {
  PERK_THEME_NAMES,
  PERK_THEMES,
  PERK_TIERS,
  tierOpen,
  type OfferedPerk,
  type PerkTier,
} from "../workweek";
import { PerkIcon } from "./PerkIcon";
import { PerkTip } from "./PerkTip";
import "./perks.css";
import { off } from "../ui";

/** Buying and equipping, in the lobby's Customize popup. */
export interface PerkShopActions {
  /** EP to spend. */
  readonly ep: number;
  readonly equipped: ReadonlySet<string>;
  readonly onBuy: (perk: OfferedPerk) => void;
  readonly onRefund: (perk: OfferedPerk) => void;
  readonly onEquip: (perk: OfferedPerk) => void;
}

/** What the tree shows. */
export interface PerkTreeProps {
  readonly perks: readonly OfferedPerk[];
  /** Perks enabled, or in force during a run: in full color, the others grayed. */
  readonly owned: ReadonlySet<string>;
  /** Shop mode; without it the tree is only for looking and the owned perks are bordered. */
  readonly shop?: PerkShopActions | undefined;
}

/** The price every perk of a tier costs; undefined when they differ. */
function tierPrice(perks: readonly OfferedPerk[], tier: PerkTier): number | undefined {
  const prices = new Set(perks.filter((p) => p.tier === tier).map((p) => p.cost));
  return prices.size === 1 ? [...prices][0] : undefined;
}

/**
 * The perk tree (SCR-1400): tiers as columns, themes as rows, each perk an app-like icon. What a
 * perk does pops up beside it (SCR-1660) while a mouse or the keyboard is on it, or once tapped.
 * One component for the shop and the character sheet.
 */
export function PerkTree(props: PerkTreeProps): JSX.Element {
  const [picked, setPicked] = useState<string>();
  const tree = useRef<HTMLDivElement>(null);
  const tipId = useId();
  const themes = PERK_THEMES.filter((t) => props.perks.some((p) => p.theme === t));
  const info = props.perks.find((p) => p.id === picked);
  return (
    <div class="perks" data-testid="perk-tree" ref={tree}>
      <div class="perks__scroll">
        <div class="perks__row perks__head">
          {PERK_TIERS.map((tier) => (
            <div key={tier}>
              <TierName {...props} tier={tier} between=" · " />
            </div>
          ))}
        </div>
        {themes.map((theme) => (
          <section key={theme} class={`perks__theme perks__theme--${theme}`}>
            <h4>{PERK_THEME_NAMES[theme]}</h4>
            <div class="perks__row">
              {PERK_TIERS.map((tier) => (
                <div key={tier} class="perks__cell">
                  <span class="perks__tier">
                    <TierName {...props} tier={tier} between=" " />
                  </span>
                  {props.perks
                    .filter((p) => p.theme === theme && p.tier === tier)
                    .map((p) => (
                      <Perk
                        key={p.id}
                        {...props}
                        perk={p}
                        price={tierPrice(props.perks, tier) === undefined}
                        tip={picked === p.id ? tipId : undefined}
                        onPick={setPicked}
                      />
                    ))}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      {info ? (
        <PerkTip
          id={tipId}
          perk={info}
          tree={tree}
          onClose={() => {
            setPicked(undefined);
          }}
        />
      ) : null}
    </div>
  );
}

/** "Tier 1", with the tier's price in the shop: a column's head, or its own row on a phone. */
function TierName(
  props: PerkTreeProps & { readonly tier: PerkTier; readonly between: string },
): JSX.Element {
  const price = props.shop ? tierPrice(props.perks, props.tier) : undefined;
  return (
    <>
      Tier {String(props.tier)}
      {price === undefined ? null : (
        <strong>
          {props.between}
          {String(price)} EP
        </strong>
      )}
    </>
  );
}

function Perk(
  props: PerkTreeProps & {
    readonly perk: OfferedPerk;
    /** Shows the price on the perk itself: its tier has more than one. */
    readonly price: boolean;
    /** The id of its popup while that is open. */
    readonly tip: string | undefined;
    readonly onPick: (id: string | undefined) => void;
  },
): JSX.Element {
  const { perk, shop } = props;
  const owned = props.owned.has(perk.id);
  const on = shop ? shop.equipped.has(perk.id) : owned;
  const pick = (): void => {
    props.onPick(perk.id);
  };
  return (
    <div
      class={`perk${owned ? " is-owned" : ""}${on ? " is-on" : ""}`}
      data-perk={perk.id}
      data-on={on}
    >
      {shop ? (
        <div class="perk__tools">
          <Step
            shop={shop}
            perk={perk}
            owned={owned}
            open={tierOpen(props.perks, props.owned, perk.id)}
          />
          <input
            type="checkbox"
            class="perk__check"
            aria-label={`Equip ${perk.name}`}
            checked={on}
            disabled={!owned}
            onChange={() => {
              shop.onEquip(perk);
            }}
          />
        </div>
      ) : null}
      <button
        type="button"
        class={`perk__app${props.tip ? " is-picked" : ""}`}
        aria-describedby={props.tip}
        onClick={pick}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") pick();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") props.onPick(undefined);
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) pick();
        }}
        onBlur={() => {
          props.onPick(undefined);
        }}
      >
        <span class="perk__icon" aria-hidden="true">
          <PerkIcon icon={perk.icon} />
        </span>
        <span class="perk__name">{perk.name}</span>
        {shop && props.price ? <span class="perk__price">{String(perk.cost)} EP</span> : null}
      </button>
    </div>
  );
}

/** Why a disabled perk cannot be enabled, a line each; false when it can. */
const stepBlock = (short: boolean, shut: boolean): string | false =>
  [short ? "Not enough EP." : "", shut ? "Requires enabling of perks in earlier tiers." : ""]
    .filter(Boolean)
    .join("\n") || false;

/** One button: + enables a disabled perk, − disables an enabled one and returns its EP. */
function Step(props: {
  readonly shop: PerkShopActions;
  readonly perk: OfferedPerk;
  readonly owned: boolean;
  /** Every perk of an earlier tier in its theme is enabled. */
  readonly open: boolean;
}): JSX.Element {
  const { shop, perk, owned } = props;
  return (
    <button
      type="button"
      class="perk__step"
      aria-label={owned ? `Disable ${perk.name}` : `Enable ${perk.name}`}
      title={owned ? `Disable ${perk.name}` : `Enable ${perk.name}`}
      {...off(!owned && stepBlock(shop.ep < perk.cost, !props.open))}
      onClick={() => {
        if (owned) shop.onRefund(perk);
        else shop.onBuy(perk);
      }}
    >
      {owned ? "−" : "+"}
    </button>
  );
}
