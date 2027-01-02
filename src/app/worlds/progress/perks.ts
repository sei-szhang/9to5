import { epCap, offeredPerks, tierOpen, type PerksConfig } from "../../../workweek";
import type { WorldProgress } from "./record";
import { capEp } from "./bank";

/**
 * A saved pool as the world sells perks now: what {@link reprice} gives back, then the pool held
 * to its limit. Untouched for a world where nobody enables perks.
 */
export function settlePool(p: WorldProgress, config: PerksConfig | undefined): WorldProgress {
  if (!config?.enabled) return p;
  return capEp(reprice(p, offeredPerks(config)), epCap(config));
}

/** Gives back every enabled perk the world no longer sells, such as a retired one (SCR-2370). */
function dropUnsold(p: WorldProgress, offered: readonly { readonly id: string }[]): WorldProgress {
  const sold = new Set(offered.map((o) => o.id));
  // Nothing listed means nothing is known about the world's perks, not that every one is gone.
  if (sold.size === 0) return p;
  return [...ownedPerks(p)].filter((id) => !sold.has(id)).reduce(refundPerk, p);
}

/**
 * Perks now priced below what was paid give the difference back, so that a perk moved to a
 * cheaper tier neither keeps the old price nor costs EP under the lower limit (SCR-1750). A perk
 * without every earlier tier of its theme is given back too (SCR-1961), and so is one no longer
 * offered (SCR-2370).
 */
export function reprice(
  p: WorldProgress,
  offered: readonly { readonly id: string; readonly cost: number }[],
): WorldProgress {
  const had = dropUnsold(p, offered);
  if (!had.perks) return had;
  const owned = { ...had.perks.owned };
  let back = 0;
  for (const { id, cost } of offered) {
    const paid = owned[id];
    if (paid === undefined || paid <= cost) continue;
    back += paid - cost;
    owned[id] = cost;
  }
  const priced = back === 0 ? had : { ...had, ep: had.ep + back, perks: { ...had.perks, owned } };
  return closeTiers(priced, offered);
}

/** Gives back every enabled perk that lacks a perk of an earlier tier in its theme. */
function closeTiers(p: WorldProgress, offered: readonly { readonly id: string }[]): WorldProgress {
  const open = ownedPerks(p);
  const shut = [...open].find((id) => !tierOpen(offered, open, id));
  return shut === undefined ? p : closeTiers(refundPerk(p, shut), offered);
}

/** The ids of the perks owned. */
export function ownedPerks(p: WorldProgress): ReadonlySet<string> {
  return new Set(Object.keys(p.perks?.owned ?? {}));
}

/**
 * True when the banked EP can enable a perk now, earlier tiers included, while a perk slot (one a
 * tier) stands empty: what the Play list marks on Customize (SCR-2363).
 */
export function perkWaiting(
  p: WorldProgress,
  offered: readonly { readonly id: string; readonly tier: number; readonly cost: number }[],
): boolean {
  const owned = ownedPerks(p);
  const equipped = new Set(p.perks?.equipped);
  const emptySlot = offered.some(
    (perk) => !offered.some((o) => o.tier === perk.tier && equipped.has(o.id)),
  );
  return (
    emptySlot &&
    offered.some((o) => !owned.has(o.id) && o.cost <= p.ep && tierOpen(offered, owned, o.id))
  );
}

/** Buys a perk with banked EP; nothing changes when it is owned or too dear. */
export function buyPerk(p: WorldProgress, id: string, cost: number): WorldProgress {
  if (ownedPerks(p).has(id) || p.ep < cost) return p;
  return {
    ...p,
    ep: p.ep - cost,
    perks: {
      owned: { ...p.perks?.owned, [id]: cost },
      equipped: p.perks?.equipped ?? [],
    },
  };
}

/** Gives a perk back for what was paid; it is unequipped. */
export function refundPerk(p: WorldProgress, id: string): WorldProgress {
  const paid = p.perks?.owned[id];
  if (paid === undefined) return p;
  const { [id]: _dropped, ...owned } = p.perks?.owned ?? {};
  const { perks: _old, ...rest } = p;
  const equipped = (p.perks?.equipped ?? []).filter((x) => x !== id);
  return {
    ...rest,
    ep: p.ep + paid,
    ...(Object.keys(owned).length > 0 ? { perks: { owned, equipped } } : {}),
  };
}

/**
 * Buys every offered perk not yet owned, when the unspent EP covers them all; otherwise unchanged
 * (SCR-1401).
 */
export function buyAllPerks(
  p: WorldProgress,
  offered: readonly { readonly id: string; readonly cost: number }[],
): WorldProgress {
  if (!canBuyAll(p, offered)) return p;
  return offered.reduce((next, perk) => buyPerk(next, perk.id, perk.cost), p);
}

/** Some offered perk is not owned, and the unspent EP covers all of them. */
export function canBuyAll(
  p: WorldProgress,
  offered: readonly { readonly id: string; readonly cost: number }[],
): boolean {
  const missing = offered.filter((perk) => p.perks?.owned[perk.id] === undefined);
  return missing.length > 0 && missing.reduce((sum, perk) => sum + perk.cost, 0) <= p.ep;
}

/** Gives every perk back. */
export function refundAllPerks(p: WorldProgress): WorldProgress {
  return Object.keys(p.perks?.owned ?? {}).reduce(refundPerk, p);
}

/** Equips an owned perk in place of any in `tierPeers`, or takes it off when it is on. */
export function toggleEquip(
  p: WorldProgress,
  id: string,
  tierPeers: readonly string[],
): WorldProgress {
  if (!p.perks || !(id in p.perks.owned)) return p;
  const on = p.perks.equipped.includes(id);
  const others = p.perks.equipped.filter((x) => x !== id && !tierPeers.includes(x));
  return { ...p, perks: { ...p.perks, equipped: on ? others : [...others, id] } };
}
