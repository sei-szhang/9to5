// The five o'clock courier: one errand a day that arrives at 16:36, too far to walk in time. Taking
// them all needs perks, so 100 % Completion does too. Nothing else depends on them.
import { fetch, mail } from "../parts.mjs";

export const courier = (id, title, from, to, item, sender, body) =>
  fetch(id, title, from, to, item, {
    pp: 20,
    sentAt: "16:36",
    desc: "The courier leaves at five. Fetch it and get it there first.",
    mail: mail(sender, `Late wire: ${item.toLowerCase()}`, body),
  });

/** Appends the five couriers to a week. */
export function addCouriers(scenario, prefix, list) {
  const days = ["mon", "tue", "wed", "thu", "fri"];
  list.forEach(([from, to, item, sender, body], n) =>
    scenario.days[n].optional.push(
      courier(`${prefix}-courier-${days[n]}`, "Late Wire", from, to, item, sender, body),
    ),
  );
}
