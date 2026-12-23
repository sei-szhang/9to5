import { describe, expect, it } from "vitest";
import { leadColor, NEUTRAL_COLOR } from "./personality";
import { nextLead, NO_LEAD, SOCIAL_AXIS_INFO, zeroScores, type CapitalLead } from "./social";

describe("the leading social capital (SCR-977)", () => {
  const scores = (skill: number, vibe: number, power = 0, rules = 0) => ({
    skill,
    vibe,
    power,
    rules,
  });

  it("is neutral until a score changes, then takes the highest", () => {
    expect(leadColor(NO_LEAD)).toBe(NEUTRAL_COLOR);
    const same = nextLead(NO_LEAD, scores(5, 0), scores(5, 0), 1);
    expect(leadColor(same)).toBe(NEUTRAL_COLOR);
    // Skill started highest; Vibe drawing level does not take over.
    const lead = nextLead(NO_LEAD, scores(5, 2), scores(5, 5), 1);
    expect(leadColor(lead)).toBe(SOCIAL_AXIS_INFO.skill.color);
  });

  it("keeps whoever got there first through a tie, until overtaken", () => {
    let lead: CapitalLead = NO_LEAD;
    let now = zeroScores();
    const award = (next: ReturnType<typeof scores>, n: number): string | undefined => {
      lead = nextLead(lead, now, next, n);
      now = next;
      return lead.top;
    };
    expect(award(scores(0, 3), 1)).toBe("vibe");
    expect(award(scores(3, 3), 2)).toBe("vibe");
    expect(award(scores(4, 3), 3)).toBe("skill");
    expect(award(scores(4, 3, 6), 4)).toBe("power");
    // The leader drops: of the two level at the top, Skill reached that score first.
    expect(award(scores(4, 4, 1), 5)).toBe("skill");
    expect(award(scores(-1, -2, -1, -1), 6)).toBe(undefined);
  });
});
