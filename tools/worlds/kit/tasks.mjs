/** The bank of a world: tasks, emails, meetings, epics and quiz questions, filled week by week. */
import { EP, PP, shuffle } from "./common.mjs";
import { riskyChoices } from "./people.mjs";

/** An empty bank for the world called `name`. */
export function createBank(name) {
  return { name, tasks: [], epics: [], emails: [], meetings: [], prompts: [], trivia: [] };
}

/** Adds quiz questions, their first choice being the right one. Returns their ids. */
function addQuestions(bank, taskId, list) {
  return list.map(([question, choices, explanation, difficulty = "medium"], i) => {
    const id = `${taskId}-q${String(i + 1)}`;
    const marked = choices.map((text, k) => ({ text, right: k === 0 }));
    const mixed = shuffle(marked, id).map((c, k) => ({ ...c, id: "abcde"[k] }));
    bank.trivia.push({
      id,
      categoryId: bank.name,
      subcategoryId: "week",
      difficulty,
      question,
      choices: mixed.map(({ id: cid, text }) => ({ id: cid, text })),
      correctChoiceId: mixed.find((c) => c.right).id,
      explanation,
    });
    return id;
  });
}

/** What the player does for a task, by its kind. */
const ACTIVITY = {
  talk: (bank, t) => ({ type: "talk", personKey: t.to }),
  fetch: (bank, t) => ({
    type: "fetch",
    pickupKey: t.from,
    recipientKey: t.to,
    itemLabel: t.item,
  }),
  quiz: (bank, t) => ({
    type: "trivia",
    selection: { mode: "fixed", questionIds: addQuestions(bank, t.id, t.q) },
  }),
  game: (bank, t, difficulty) => ({
    type: "minigame",
    gameType: t.game,
    selection: { mode: "draw", count: 1, difficulty },
  }),
};

/** Adds one task; its offer is placed by the day. */
export function addTask(bank, t, usual, epicId) {
  const difficulty = t.difficulty ?? usual;
  bank.tasks.push({
    id: t.id,
    title: t.title,
    description: t.desc,
    difficulty,
    activity: ACTIVITY[t.kind](bank, t, difficulty),
    reward: {
      ep: EP[t.kind] + (t.difficulty === "hard" ? 1 : 0),
      ppMin: 0,
      ppMax: t.pp ?? PP[t.kind],
    },
    ...(epicId ? { epicId } : {}),
    ...(t.at ? { placeKey: t.at } : {}),
    ...(t.requires ? { requires: t.requires } : {}),
  });
}

/** Adds the epics of a scenario. Returns the epic of each task. */
export function addEpics(bank, scenario) {
  const epicOf = new Map();
  for (const e of scenario.epics) {
    bank.epics.push({
      id: e.id,
      name: e.name,
      description: e.description,
      reward: { ep: e.ep ?? 2, pp: 0 },
    });
    for (const t of e.tasks) epicOf.set(t, e.id);
  }
  return epicOf;
}

/** Adds the week's choice made in a talk, for a world whose week has no meeting. */
export function addChoice(bank, choice) {
  bank.prompts.push({
    id: choice.id,
    personId: choice.person,
    question: choice.question,
    choices: choice.answers.map(([id, text]) => ({
      id,
      text: `“${text}”`,
      reward: { reputation: 3, percent: 100 },
      penalty: { reputation: -1, percent: 0 },
    })),
    followUpPoolId: `${choice.person}-follow-up`,
  });
}

/** The answers of a meeting's opinion step: the week's choice (`choiceIds`) or the usual risks. */
function opinionChoices(world, { choiceIds }, answers) {
  const risky = riskyChoices(world, answers);
  if (!choiceIds) return risky;
  return risky.map((choice, k) => ({
    ...choice,
    id: choiceIds[k],
    reward: { reputation: 3, percent: 100 },
    penalty: { reputation: -1, percent: 0 },
  }));
}

/** Adds a meeting, an opening with a quiz step and an opinion step. Returns its invitation's id. */
export function addMeeting(bank, world, m, gameDifficulty) {
  const quizId = `${m.id}-quiz`;
  const opinionId = `${m.id}-opinion`;
  const [opinion, ...answers] = m.opinion;
  addTask(
    bank,
    {
      id: quizId,
      title: m.quizTitle,
      kind: "quiz",
      desc: `${m.title}: what was said.`,
      q: m.quiz,
    },
    gameDifficulty,
  );
  // The meeting step pays the meeting's points.
  bank.tasks.at(-1).reward = { ep: EP.meeting, ppMin: 0, ppMax: PP.meeting };
  bank.prompts.push({
    id: opinionId,
    personId: m.from,
    question: opinion,
    choices: opinionChoices(world, m, answers),
    followUpPoolId: `${m.from}-follow-up`,
  });
  bank.meetings.push({
    id: m.id,
    title: m.title,
    dialogue: m.lines.map(([speaker, text]) => ({ speaker, text })),
    taskIds: [quizId],
    promptIds: [opinionId],
    briefing: { [quizId]: m.briefing[0], [opinionId]: m.briefing[1] },
  });
  const sender = world.people.find((p) => p.id === m.from).name;
  const emailId = `mail-${m.id}`;
  bank.emails.push({ id: emailId, sender, subject: m.invite[0], body: m.invite[1] });
  return emailId;
}

/** Writes the tasks, emails, meetings and quiz questions. */
export function writeBank({ world, write, head }, bank) {
  write("lib/task-bank.json", {
    ...head("task-bank", "Tasks"),
    epics: bank.epics,
    tasks: bank.tasks,
  });
  write("lib/schedule-bank.json", {
    ...head("schedule-bank", "Events"),
    ...(world.images.some((i) => i.id === "meeting-room")
      ? { meetingImageId: "meeting-room" }
      : {}),
    emails: bank.emails,
    meetings: bank.meetings,
  });
  write("lib/trivia-bank.json", {
    ...head("trivia-bank", "Trivia"),
    categories: [
      {
        id: bank.name,
        label: world.meta.name,
        subcategories: [{ id: "week", label: "This week" }],
      },
    ],
    questions: bank.trivia,
  });
}
