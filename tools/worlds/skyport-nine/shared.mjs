// Short forms for the three weeks. `w` is who brings a task: a person's id, who offers it, or
// [sender, body] for a mail with the task's title as its subject.
import { fetch, game, mail, talk } from "../two-names/tasks.mjs";

const bringing = (w, title, desc) =>
  typeof w === "string"
    ? { giver: w, desc }
    : { mail: mail(w[0], title, w[1]), desc: desc ?? `${title}.` };

export const t = (id, title, to, w, desc) => talk(id, title, to, bringing(w, title, desc));
export const f = (id, title, from, to, item, w, desc) =>
  fetch(id, title, from, to, item, bringing(w, title, desc));
export const g = (id, title, gameType, w, desc) =>
  game(id, title, gameType, bringing(w, title, desc));

/** A late errand (best-practices.md): too far to make before five without perks. */
export const courier = (id, title, from, to, item, sender, body) =>
  fetch(id, title, from, to, item, {
    pp: 20,
    sentAt: "16:38",
    desc: "The courier leaves at five. Fetch it and get it there first.",
    mail: mail(sender, `Before five: ${item.toLowerCase()}`, body),
  });

export const epic = (id, name, description, ending, tasks) => ({
  id,
  name,
  description,
  ending,
  tasks,
});

/** A quiz question whose first choice is right. */
export const q = (question, choices, explanation) => [question, choices, explanation, "extreme"];

/** A meeting with its invitation from `from`; `opinion` is the question and three answers. */
export const meet = (
  id,
  title,
  room,
  start,
  end,
  from,
  invite,
  lines,
  quiz,
  opinion,
  choiceIds,
) => ({
  id,
  title,
  from,
  room,
  start,
  end,
  quizTitle: `${title}: Notes`,
  invite: [`${title}, ${start}`, invite],
  lines,
  quiz,
  opinion,
  ...(choiceIds ? { choiceIds } : {}),
  briefing: ["A short check of what was said.", "Then your view."],
});

export const ORA = "Chief Ora";
export const ZIP = "Zip";
export const LUMI = "Lumi";
export const GEAR = "Gearhart";
export const SABLE = "Sable";
export const TALLY = "Tally";
export const BO = "Bo";
export const YARROW = "Mrs. Yarrow";
export const VESPER = "Vesper";
export const PORT = "The Announcer";

export const social = (axes, mins) =>
  axes.map((axis, i) => ({ kind: "social", axis, min: mins[i] }));
/** A goal to end the day with a color at or below -`by`. */
export const low = (axis, by) => ({ kind: "social-low", axis, max: -by });
export const pp = (min) => ({ kind: "pp", min });
export const rep = (min) => ({ kind: "reputation", min });
