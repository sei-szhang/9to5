// A late errand (docs/world-designs/best-practices.md): too far to make before five without perks.
import { fetch, mail } from "../two-names/tasks.mjs";

export const courier = (id, title, from, to, item, sender, body) =>
  fetch(id, title, from, to, item, {
    pp: 20,
    sentAt: "16:44",
    desc: "The courier leaves at five. Fetch it and get it there first.",
    mail: mail(sender, `Before five: ${item.toLowerCase()}`, body),
  });
