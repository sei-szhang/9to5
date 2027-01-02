/** The weeks of a world: who offers what on which day, and what is locked. */
import { DAYS } from "./common.mjs";
import { addChoice, addEpics, addMeeting, addTask } from "./tasks.mjs";

/**
 * Which tasks of a week must wait for which, by the world's way of working: "epics" takes a path's
 * steps in order, "recipe" a day's main tasks in order, and "sign-off" keeps a day's last main task
 * until the others are done.
 */
function chained(chain, s) {
  const after = new Map();
  const dayOf = new Map();
  s.days.forEach((d, n) => [...d.main, ...d.optional].forEach((t) => dayOf.set(t.id, n)));
  const link = (id, before) => {
    for (const b of before)
      if (dayOf.get(b) > dayOf.get(id)) throw new Error(`${s.id}: ${id} waits for a later ${b}`);
    after.set(id, before);
  };
  if (chain === "epics")
    for (const e of s.epics) e.tasks.slice(1).forEach((t, i) => link(t, [e.tasks[i]]));
  for (const d of s.days) {
    const main = d.main.map((t) => t.id);
    if (chain === "recipe") main.slice(1).forEach((t, i) => link(t, [main[i]]));
    if (chain === "sign-off" && main.length > 1) link(main.at(-1), main.slice(0, -1));
  }
  return after;
}

/** One day being planned: who already offers something, and its mail. */
const openDay = (scenario, n) => ({
  scenario,
  day: DAYS[n],
  busy: new Set(),
  mail: [],
});

/** Puts one task of the day with its giver, or in the mail. */
function offerTask(plan, today, t) {
  const { scenario, day, busy, mail } = today;
  const deadline = { day, at: "17:00" };
  if (t.giver) {
    if (busy.has(t.giver)) throw new Error(`${scenario.id} ${day}: two offers for ${t.giver}`);
    busy.add(t.giver);
    plan.npcDays.get(t.giver).push({
      day,
      scenarios: [scenario.id],
      offer: { type: "task", taskId: t.id, deadline },
    });
    return;
  }
  const [sender, subject, body] = t.mail;
  const emailId = `mail-${t.id}`;
  plan.bank.emails.push({ id: emailId, sender, subject, body });
  mail.push({
    id: `${day}-${emailId}`,
    emailId,
    at: t.sentAt ?? "09:00",
    offers: [{ id: `${day}-${t.id}`, taskId: t.id, deadline }],
  });
}

/** Mail that only tells something. */
function sendNews(plan, { scenario, day, mail }, news) {
  for (const [k, [sender, subject, body, at = "09:00"]] of news.entries()) {
    const id = `${scenario.id}-${day}-news-${String(k)}`;
    plan.bank.emails.push({ id, sender, subject, body });
    mail.push({ id, emailId: id, at });
  }
}

/** Invites to the day's meeting. Returns it as the day's candidates. */
function inviteTo(plan, { scenario, day, busy, mail }, m) {
  if (!m) return [];
  const emailId = addMeeting(plan.bank, plan.world, m, scenario.gameDifficulty);
  mail.push({ id: `${day}-${emailId}`, emailId, at: "09:00", meetingCandidateId: m.id });
  busy.add(m.from);
  return [{ id: m.id, meetingId: m.id, start: m.start, end: m.end, roomKey: m.room }];
}

/** Everyone has an entry for every day: a work talk when they have nothing else to offer. */
function fillWithTalks(plan, { scenario, day, busy }, choice) {
  for (const p of plan.world.people) {
    const list = plan.npcDays.get(p.id);
    if (list.some((x) => x.day === day && x.scenarios[0] === scenario.id)) continue;
    const promptId = choice?.person === p.id ? { promptId: choice.id } : {};
    list.push({
      day,
      scenarios: [scenario.id],
      ...(busy.has(p.id) ? {} : { offer: { type: "conversation", ep: 2, ...promptId } }),
    });
  }
}

/** Plans one scenario's week into the bank. Returns its days. */
function planWeek(plan, scenario) {
  const after = chained(plan.world.chain, scenario);
  const epicOf = addEpics(plan.bank, scenario);
  return scenario.days.map((d, n) => {
    const today = openDay(scenario, n);
    const { day, busy, mail } = today;
    for (const t of [...d.main, ...d.optional]) {
      const requires = after.get(t.id) ?? t.requires;
      addTask(plan.bank, { ...t, requires }, scenario.gameDifficulty, epicOf.get(t.id));
      offerTask(plan, today, t);
    }
    sendNews(plan, today, d.news ?? []);
    const choice = scenario.choice?.day === day ? scenario.choice : undefined;
    if (choice && busy.has(choice.person))
      throw new Error(`${scenario.id} ${day}: the choice needs its person`);
    if (choice) addChoice(plan.bank, choice);
    const candidates = inviteTo(plan, today, d.meeting);
    fillWithTalks(plan, today, choice);
    return {
      day,
      emails: mail,
      meetingsToSelect: candidates.length,
      meetingCandidates: candidates,
    };
  });
}

/**
 * Plans every scenario's week into `bank` and writes the player's schedule. Returns what each
 * person offers on each day.
 */
export function writeWeeks({ world, write, head }, bank) {
  const npcDays = new Map(world.people.map((p) => [p.id, []]));
  const weeks = world.scenarios.map((s) => [s.id, planWeek({ world, bank, npcDays }, s)]);
  const [[, days], ...rest] = weeks;
  write("cfg/player-schedule-setup.json", {
    ...head("player-schedule-setup", "Schedule"),
    days,
    scenarios: Object.fromEntries(rest.map(([id, own]) => [id, { days: own }])),
  });
  return npcDays;
}

/** Writes what is locked in each scenario. */
export function writeAccess({ world, write, head }) {
  const locksOf = (s) => ({
    doors: (s.locks ?? []).map((l) => ({ state: "closed", access: "locked", ...l })),
    floors: (s.floorLocks ?? []).map((l) => ({ accessible: false, ...l })),
  });
  const [first, ...rest] = world.scenarios;
  write("cfg/access.json", {
    ...head("access", "Access"),
    buildingId: world.building.id,
    ...locksOf(first),
    scenarios: Object.fromEntries(rest.map((s) => [s.id, locksOf(s)])),
  });
}
