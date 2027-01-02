// What the three weeks share: the senders, the mail that brings a task, and the courier.
import { fetch, mail } from "../parts.mjs";

export const VIC = "Vic";
export const NOVA = "Nova";
export const HEX = "Hex";
export const LUMEN = "Lumen";
export const PARITY = "Parity";
export const DOT = "Daisy Wheel";
export const FACTORY = "The Factory";
export const TAPE = "Tape";

/** A task by mail: `m("Sender", "Subject", "Body")` with its one line of what to do. */
export const m = (sender, subject, body, desc) => ({ mail: mail(sender, subject, body), desc });

// The five o'clock courier: one errand a day that arrives at 16:38, too far to walk in time.
// Taking them all needs perks, so 100 % Completion does too. Nothing else depends on them.
export const courier = (id, title, from, to, item, sender, body) =>
  fetch(id, title, from, to, item, {
    pp: 20,
    sentAt: "16:38",
    desc: "The courier leaves at five. Fetch it and get it there first.",
    mail: mail(sender, `Before five: ${item.toLowerCase()}`, body),
  });
