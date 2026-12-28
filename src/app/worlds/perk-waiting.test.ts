import { describe, expect, it } from "vitest";
import { buyPerk, emptyProgress, perkWaiting, toggleEquip } from "./progress";
import { offeredPerks } from "../../workweek";

describe("perkWaiting (SCR-2363)", () => {
  const offered = offeredPerks({ enabled: true } as Parameters<typeof offeredPerks>[0]);
  const bank = (ep: number) => ({ ...emptyProgress(), ep });

  it("needs the EP for a perk that can be enabled now", () => {
    expect(perkWaiting(bank(24), offered)).toBe(false);
    expect(perkWaiting(bank(25), offered)).toBe(true);
    expect(perkWaiting(bank(1000), [])).toBe(false);
  });

  it("needs a tier with no perk equipped", () => {
    let p = bank(1000);
    for (const tier of [1, 2, 3]) {
      const perk = offered.find((o) => o.theme === "movement" && o.tier === tier);
      if (!perk) throw new Error(`no movement perk in tier ${String(tier)}`);
      expect(perkWaiting(p, offered)).toBe(true);
      p = toggleEquip(buyPerk(p, perk.id, perk.cost), perk.id, []);
    }
    expect(p.ep).toBeGreaterThan(0);
    expect(perkWaiting(p, offered)).toBe(false);
  });
});
