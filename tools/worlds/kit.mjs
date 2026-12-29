/**
 * Builds a story world from a compact description (tools/worlds/<name>/), so a world is written
 * once as rooms, people and a table of days, and every JSON file of the world follows from it.
 * See docs/world-designs/best-practices.md ("Building a story world with the kit").
 *
 *   node tools/build-world.mjs two-names
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { errandPickup, favorTask } from "./favor-rules.mjs";
import { FAVORS, FAVORS_LOW } from "./favors.mjs";
import { between, polyOf, wallsOf } from "./geometry.mjs";
import { glb } from "./glb.mjs";
import { scaleBlueprint, spread } from "./scale.mjs";

/** PP each kind of work pays (docs/world-designs/story/story-worlds.md). */
const PP = { talk: 4, fetch: 6, quiz: 8, game: 10, meeting: 12 };
const EP = { talk: 3, fetch: 3, quiz: 4, game: 4, meeting: 4 };
/** EP for a day's extra PP, by how hard the scenario is (story-worlds.md, "Bonus goals"). */
const BONUS_EP = { easy: 5, medium: 10, hard: 15, extreme: 20 };

/**
 * What the world's own bonus pays: a step under the extra PP, which asks for more, except for a
 * whole story cleared.
 */
const ownBonusEp = (goal, difficulty) =>
  goal.kind === "epic" ? BONUS_EP[difficulty] : Math.max(BONUS_EP.easy, BONUS_EP[difficulty] - 5);
export const DAYS = ["mon", "tue", "wed", "thu", "fri"];

/** A seeded shuffle, so a rebuild writes the same files. */
function shuffle(list, seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const next = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const round = (n) => Math.round(n * 100) / 100;

/**
 * One floor of rooms off corridors. A room is `{ id, label, type, kind?, rect: [x, y, w, h], poly?,
 * door?: { to, at?, width?, kind? } }`; `rect` places its furniture, `poly` gives it angled walls.
 * `door.at` is meters along the shared wall from its west or north end, the middle when left out.
 */
function blueprint(world) {
  const { building, floor } = world;
  const id = (s) => `f1-${s}`;
  const rooms = floor.rooms;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const walls = wallsOf(rooms, id);
  const connections = [];
  for (const r of rooms) {
    if (!r.door) continue;
    connections.push({
      id: id(`door-${r.id}`),
      kind: r.door.kind ?? "door",
      at: between(r, byId.get(r.door.to), r.door.at),
      width: r.door.width ?? 1.1,
      connects: [id(r.id), id(r.door.to)],
    });
  }
  for (const e of floor.exits ?? [])
    connections.push({
      id: id(e.id),
      kind: "double-door",
      at: e.at,
      width: 1.8,
      connects: [id(e.room), "outside"],
    });
  return {
    format: "9to5-blueprint",
    version: 3,
    simplename: "Blueprint",
    building: {
      id: building.id,
      name: world.meta.name,
      units: "m",
      scale: { method: "known-measurement", estimated: false, notes: building.notes },
      wallHeightM: 3,
      floorToFloorM: 3.6,
    },
    floors: [
      {
        id: "f1-floor",
        label: floor.label,
        description: floor.description,
        level: 1,
        elevationM: 0,
        wallHeightM: 3,
        walls,
        spaces: rooms.map((r) => ({
          id: id(r.id),
          kind: r.kind ?? "room",
          label: r.label,
          type: r.type,
          polygon: polyOf(r),
        })),
        connections,
        obstacles: [],
        voids: [],
        pois: (floor.pois ?? []).map((p, i) => ({
          id: id(`poi-${String(i)}`),
          kind: p.kind,
          at: p.at,
          space: id(p.room),
        })),
      },
    ],
    connectors: [],
    starts: [{ floor: "f1-floor", at: floor.start }],
    uncertain: [],
  };
}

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

/** Meters from a room's top left corner to plan coordinates. */
function place(world, room, [dx, dy]) {
  const r = world.floor.rooms.find((x) => x.id === room);
  if (!r) throw new Error(`no room ${room}`);
  return [round(r.rect[0] + dx), round(r.rect[1] + dy)];
}

/**
 * Where a room is. A room of a building with several floors says its `level` (1 when left out);
 * such a world brings its own `blueprint` with the same ids.
 */
function spots(world) {
  const level = (room) => world.floor.rooms.find((r) => r.id === room)?.level ?? 1;
  return {
    at: (room) => ({ floorId: `f${level(room)}-floor`, spaceId: `f${level(room)}-${room}` }),
    door: (room) => `f${level(room)}-door-${room}`,
  };
}

/**
 * Writes content/story/<name>/. `world` is what tools/worlds/<name>/world.mjs exports, with its
 * scenarios.
 */
/**
 * One line of a greeting or small talk pool. A string is said any time; `{ mon: text }` on that
 * day; `{ "task-id": text }` once that task is finished (several ids with commas).
 */
function lineOf(line, i) {
  const id = `line-${String(i + 1)}`;
  if (typeof line === "string") return { id, text: line };
  if (line.text !== undefined) return { id, ...line };
  const [[key, text]] = Object.entries(line);
  const keys = key.split(",");
  return DAYS.includes(key) || keys.every((k) => DAYS.includes(k))
    ? { id, text, days: keys }
    : { id, text, after: keys };
}

/**
 * The greeting and small talk pools of one person. A scenario with its own lines in
 * `world.lines` (tools/worlds/<name>/lines.mjs) gets a pool of its own; the others share the
 * person's.
 */
function voicePools(world, sids, p, use, own, shared) {
  const pool = (lines, scenarios) => ({
    id: `${p.id}-${use}`,
    personId: p.id,
    use,
    lines: lines.map(lineOf),
    ...(scenarios.length === sids.length ? {} : { scenarios }),
  });
  // Small talk is found by its pool id (`ambientPoolId`), so that one stays the same.
  const id = (sid) => (use === "ambient" ? `${p.id}-ambient` : `${p.id}-${sid}-greeting`);
  const written = sids.filter((sid) => world.lines?.[sid]?.[p.id]?.[own]);
  const rest = sids.filter((sid) => !written.includes(sid));
  return [
    ...written.map((sid) => ({ ...pool(world.lines[sid][p.id][own], [sid]), id: id(sid) })),
    ...(rest.length > 0 ? [pool(shared, rest)] : []),
  ];
}

/**
 * The questions of one kind (`talk` or `ask`) a person asks: theirs from people.mjs, with the
 * ones a scenario tells its own way in their place. `world.lines` holds them as `[number, ...]`,
 * counted from 1, under the scenario's id, or under "all" to replace one for every scenario.
 */
function questionsOf(world, sids, p, kind, shared) {
  const find = (key, n) => world.lines?.[key]?.[p.id]?.[kind]?.find(([k]) => k === n)?.slice(1);
  return shared.flatMap((base, i) => {
    const own = sids.filter((sid) => find(sid, i + 1));
    const rest = sids.filter((sid) => !own.includes(sid));
    const scoped = (entry, scenarios) => ({
      i,
      entry,
      ...(scenarios.length === sids.length ? {} : { scenarios }),
    });
    return [
      ...own.map((sid) => scoped(find(sid, i + 1), [sid])),
      ...(rest.length > 0 ? [scoped(find("all", i + 1) ?? base, rest)] : []),
    ];
  });
}

/** A line can only wait for a task of the scenario that says it. */
function checkAfter(scenarios, pools) {
  const tasksOf = new Map(
    scenarios.map((s) => [
      s.id,
      new Set(s.days.flatMap((d) => [...d.main, ...d.optional].map((t) => t.id))),
    ]),
  );
  for (const pool of pools)
    for (const sid of pool.scenarios ?? tasksOf.keys())
      for (const id of pool.lines.flatMap((l) => l.after ?? []))
        if (!tasksOf.get(sid).has(id)) throw new Error(`${pool.id}: ${sid} has no task ${id}`);
  return pools;
}

/** The line about tomorrow: every day but the last has one. */
function teaserOf(s, d, n) {
  if (n === s.days.length - 1) return {};
  if (!d.teaser) throw new Error(`${s.id}: day ${String(n + 1)} has no teaser`);
  return { teaser: d.teaser };
}

export function buildWorld(name, world) {
  const out = new URL(`../../content/story/${name}/`, import.meta.url);
  // All is written again but the songs in lib/audio/, which tools/make-world-music.mjs makes.
  for (const dir of ["", "lib/"]) {
    const path = new URL(dir || ".", out);
    for (const entry of existsSync(path) ? readdirSync(path) : [])
      if (!["lib", "lib/audio"].includes(dir + entry))
        rmSync(new URL(dir + entry, out), { recursive: true, force: true });
  }
  for (const d of ["bp", "cfg", "lib/assets"])
    mkdirSync(new URL(`${d}/`, out), { recursive: true });
  const write = (path, data) =>
    writeFileSync(new URL(path, out), JSON.stringify(data, null, 1) + "\n");
  const head = (format, simplename, extra = {}) => ({
    format: `9to5-${format}`,
    version: 1,
    simplename,
    id: `${name}-${format}`,
    ...extra,
  });
  const buildingId = world.building.id;
  const { people, scenarios } = world;
  const sids = scenarios.map((s) => s.id);

  const k = world.scale ?? 1;
  write("bp/blueprint.json", scaleBlueprint(world.blueprint ?? blueprint(world), k));
  const spot = spots(world);

  // Furnishings: base library and drawn models, then placements.
  const definitions = world.furnishings.map(({ copy, model, ...def }) => {
    if (copy) {
      // The base library's model, in the world's own tint (SCR-2200).
      def.modelKey = `base-${copy === "toy-crates" ? "crates" : copy}`;
      if (world.tint) def.tint = world.tint;
    } else if (model) {
      writeFileSync(new URL(`lib/assets/${def.id}.glb`, out), glb(def.id, model().tris));
      def.assetPath = `assets/${def.id}.glb`;
    }
    return def;
  });
  write("lib/furnishing-bank.json", {
    ...head("furnishing-bank", "Objects"),
    version: 2,
    definitions,
  });
  // Where everything and everyone in a room stands once the building is scaled.
  const sizes = new Map(definitions.map((d) => [d.id, d.sizeM]));
  const standing = new Map();
  for (const room of world.floor.rooms) {
    const things = [
      ...world.placements
        .filter(([, , r]) => r === room.id)
        .map(([id, furnishingId, , at, yawDeg = 0]) => ({
          key: id,
          at: place(world, room.id, at),
          size: sizes.get(furnishingId),
          yawDeg,
        })),
      ...people
        .filter((p) => p.room === room.id)
        .map((p) => ({ key: p.id, at: place(world, room.id, p.at), size: [0.6, 0.6], yawDeg: 0 })),
    ];
    spread(room, things, k).forEach((at, i) => standing.set(things[i].key, at));
  }
  const placements = world.placements.map(([id, furnishingId, room, , yawDeg = 0, extra = {}]) => ({
    id,
    furnishingId,
    ...spot.at(room),
    yawDeg,
    at: standing.get(id),
    ...extra,
  }));
  write("cfg/furnishings.json", {
    ...head("furnishing-layout", "Furnishings"),
    version: 2,
    buildingId,
    placements,
  });

  // Finishes.
  write("lib/decoration-bank.json", {
    ...head("decoration-bank", "Decor"),
    version: 2,
    presets: world.presets,
  });
  write("cfg/building-finishes.json", {
    ...head("building-finishes", "Finishes"),
    buildingId,
    defaultPresetId: world.presets[0].id,
    proceduralWindows: true,
    doorColors: world.floor.rooms
      .filter((r) => r.door && r.doorColor)
      .map((r) => ({ connectionId: spot.door(r.id), color: r.doorColor })),
    roomOverrides: world.floor.rooms
      .filter((r) => r.preset)
      .map((r) => ({ ...spot.at(r.id), presetId: r.preset })),
  });

  // People, their lines and questions.
  write("lib/people-bank.json", {
    ...head("people-bank", "People"),
    personalities: world.personalities,
    people: people.map(({ id, name, title, type, person, manner }) => ({
      id,
      name,
      title,
      personalityId: type,
      person,
      manner,
    })),
  });
  write("lib/dialogue-bank.json", {
    ...head("dialogue-bank", "Dialogue"),
    linePools: checkAfter(
      scenarios,
      people.flatMap((p) => [
        ...voicePools(world, sids, p, "greeting", "hi", p.greetings),
        ...voicePools(world, sids, p, "ambient", "chat", p.ambient),
        {
          id: `${p.id}-follow-up`,
          personId: p.id,
          use: "follow-up",
          lines: p.followUps.map(lineOf),
        },
      ]),
    ),
  });

  // A work talk: bold, middle and careful answers.
  // [Reputation gained, chance in %, Reputation lost]. A world sets how bold its talk can be.
  const odds = world.odds ?? [
    [6, 40, -4],
    [4, 65, -2],
    [3, 90, -1],
  ];
  const workTalk = (p, { entry: [question, ...answers], i, scenarios: only }) => {
    const id = `${p.id}-talk-${String(i + 1)}`;
    const choices = answers.map((text, k) => {
      const [gain, percent, loss] = odds[k];
      return {
        id: ["bold", "middle", "careful"][k],
        text: `“${text}”`,
        reward: { reputation: gain, percent },
        penalty: { reputation: loss, percent: 100 - percent },
      };
    });
    return {
      id,
      personId: p.id,
      question,
      choices: shuffle(choices, id),
      followUpPoolId: `${p.id}-follow-up`,
      ...(only ? { scenarios: only } : {}),
    };
  };

  // Meetings: an opening, a quiz step and an opinion step.
  const meetings = [];
  const meetingPrompts = [];
  const trivia = [];
  const tasks = [];
  const emails = [];
  const epics = [];
  const addQuestions = (taskId, list) =>
    list.map(([question, choices, explanation, difficulty = "medium"], i) => {
      const id = `${taskId}-q${String(i + 1)}`;
      const marked = choices.map((text, k) => ({ text, right: k === 0 }));
      const mixed = shuffle(marked, id).map((c, k) => ({ ...c, id: "abcde"[k] }));
      trivia.push({
        id,
        categoryId: name,
        subcategoryId: "week",
        difficulty,
        question,
        choices: mixed.map(({ id: cid, text }) => ({ id: cid, text })),
        correctChoiceId: mixed.find((c) => c.right).id,
        explanation,
      });
      return id;
    });

  /** The bank entry of one task; its offer is placed by the day. */
  const task = (t, difficulty, epicId) => {
    const { id, title, kind, desc } = t;
    let activity;
    if (kind === "talk") activity = { type: "talk", personKey: t.to };
    else if (kind === "fetch")
      activity = { type: "fetch", pickupKey: t.from, recipientKey: t.to, itemLabel: t.item };
    else if (kind === "quiz")
      activity = {
        type: "trivia",
        selection: { mode: "fixed", questionIds: addQuestions(id, t.q) },
      };
    else
      activity = {
        type: "minigame",
        gameType: t.game,
        selection: { mode: "draw", count: 1, difficulty: t.difficulty ?? difficulty },
      };
    tasks.push({
      id,
      title,
      description: desc,
      difficulty: t.difficulty ?? difficulty,
      activity,
      reward: {
        ep: EP[kind] + (t.difficulty === "hard" ? 1 : 0),
        ppMin: 0,
        ppMax: t.pp ?? PP[kind],
      },
      ...(epicId ? { epicId } : {}),
      ...(t.at ? { placeKey: t.at } : {}),
      ...(t.requires ? { requires: t.requires } : {}),
    });
    return id;
  };

  const npcDays = new Map(people.map((p) => [p.id, []]));
  const scheduleDays = new Map();
  const access = new Map();

  for (const s of scenarios) {
    const after = chained(world.chain, s);
    const epicOf = new Map();
    for (const e of s.epics) {
      epics.push({
        id: e.id,
        name: e.name,
        description: e.description,
        reward: { ep: e.ep ?? 2, pp: 0 },
      });
      for (const t of e.tasks) epicOf.set(t, e.id);
    }
    const days = [];
    s.days.forEach((d, n) => {
      const day = DAYS[n];
      const busy = new Set();
      const mail = [];
      const due = { day, at: "17:00" };
      for (const t of [...d.main, ...d.optional]) {
        task({ ...t, requires: after.get(t.id) ?? t.requires }, s.gameDifficulty, epicOf.get(t.id));
        if (t.giver) {
          if (busy.has(t.giver)) throw new Error(`${s.id} ${day}: two offers for ${t.giver}`);
          busy.add(t.giver);
          npcDays.get(t.giver).push({
            day,
            scenarios: [s.id],
            offer: { type: "task", taskId: t.id, deadline: due },
          });
          continue;
        }
        const [sender, subject, body] = t.mail;
        const emailId = `mail-${t.id}`;
        emails.push({ id: emailId, sender, subject, body });
        mail.push({
          id: `${day}-${emailId}`,
          emailId,
          at: t.sentAt ?? "09:00",
          offers: [{ id: `${day}-${t.id}`, taskId: t.id, deadline: due }],
        });
      }
      for (const [k, [sender, subject, body, at = "09:00"]] of (d.news ?? []).entries()) {
        const emailId = `${s.id}-${day}-news-${String(k)}`;
        emails.push({ id: emailId, sender, subject, body });
        mail.push({ id: emailId, emailId, at });
      }
      // The week's choice, made in a talk on one day, for a world whose week has no meeting.
      const choice = s.choice?.day === day ? s.choice : undefined;
      if (choice) {
        if (busy.has(choice.person)) throw new Error(`${s.id} ${day}: the choice needs its person`);
        meetingPrompts.push({
          id: choice.id,
          personId: choice.person,
          question: choice.question,
          choices: choice.answers.map(([cid, text]) => ({
            id: cid,
            text: `“${text}”`,
            reward: { reputation: 3, percent: 100 },
            penalty: { reputation: -1, percent: 0 },
          })),
          followUpPoolId: `${choice.person}-follow-up`,
        });
      }
      const candidates = [];
      const m = d.meeting;
      if (m) {
        const quizId = `${m.id}-quiz`;
        const opinionId = `${m.id}-opinion`;
        const [opinion, ...answers] = m.opinion;
        task(
          {
            id: quizId,
            title: m.quizTitle,
            kind: "quiz",
            desc: `${m.title}: what was said.`,
            q: m.quiz,
          },
          s.gameDifficulty,
        );
        // The meeting step pays the meeting's points.
        tasks.at(-1).reward = { ep: EP.meeting, ppMin: 0, ppMax: PP.meeting };
        const chosen = m.choiceIds;
        meetingPrompts.push({
          id: opinionId,
          personId: m.from,
          question: opinion,
          choices: answers.map((text, k) => {
            const [gain, percent, loss] = chosen ? [3, 100, -1] : odds[k];
            return {
              id: chosen ? chosen[k] : ["bold", "middle", "careful"][k],
              text: `“${text}”`,
              reward: { reputation: gain, percent },
              penalty: { reputation: loss, percent: 100 - percent },
            };
          }),
          followUpPoolId: `${m.from}-follow-up`,
        });
        meetings.push({
          id: m.id,
          title: m.title,
          dialogue: m.lines.map(([speaker, text]) => ({ speaker, text })),
          taskIds: [quizId],
          promptIds: [opinionId],
          briefing: { [quizId]: m.briefing[0], [opinionId]: m.briefing[1] },
        });
        const sender = people.find((p) => p.id === m.from).name;
        const emailId = `mail-${m.id}`;
        emails.push({ id: emailId, sender, subject: m.invite[0], body: m.invite[1] });
        mail.push({ id: `${day}-${emailId}`, emailId, at: "09:00", meetingCandidateId: m.id });
        candidates.push({
          id: m.id,
          meetingId: m.id,
          start: m.start,
          end: m.end,
          roomKey: m.room,
        });
        busy.add(m.from);
      }
      days.push({
        day,
        emails: mail,
        meetingsToSelect: candidates.length,
        meetingCandidates: candidates,
      });
      // Everyone has an entry for every day: a work talk when they have nothing else to offer.
      for (const p of people) {
        const list = npcDays.get(p.id);
        if (list.some((x) => x.day === day && x.scenarios[0] === s.id)) continue;
        list.push({
          day,
          scenarios: [s.id],
          ...(busy.has(p.id)
            ? {}
            : {
                offer: {
                  type: "conversation",
                  ep: 2,
                  ...(choice?.person === p.id ? { promptId: choice.id } : {}),
                },
              }),
        });
      }
    });
    scheduleDays.set(s.id, days);
    access.set(
      s.id,
      (s.locks ?? []).map((l) => ({ state: "closed", access: "locked", ...l })),
    );
  }

  // Everyone's favor (SCR-2250): an item from the far side of the building, behind no lock.
  const roomOf = new Map(world.floor.rooms.map((r) => [r.id, r]));
  const middle = (room) => {
    const [x, y, w, h] = roomOf.get(room).rect;
    return { at: [x + w / 2, y + h / 2], level: roomOf.get(room).level ?? 1 };
  };
  const shut = new Set(
    scenarios.flatMap((s) => [
      ...(s.locks ?? []).map((l) => l.connectionId),
      ...(s.floorLocks ?? []).map((l) => l.floorId),
    ]),
  );
  const locked = (room) =>
    shut.has(spot.door(room)) ||
    shut.has(spot.door(roomOf.get(room).entrance ?? room)) ||
    shut.has(spot.at(room).floorId);
  const lying = world.pickups.map((key) => {
    const [, , room] = world.placements.find(([id]) => id === key);
    return { key, ...middle(room), locked: locked(room) };
  });
  const colorsOf = (p) => {
    const type = world.personalities.find((t) => t.id === p.type);
    return type.capital !== undefined ? [type.capital] : (type.capitals ?? []);
  };
  // Who stands for a color some scenario asks to be low has a second favor, for that (SCR-2340).
  const lows = new Set(
    scenarios
      .flatMap((s) => s.days.flatMap((d) => d.goals))
      .filter((g) => g.kind === "social-low")
      .map((g) => g.axis),
  );
  const low = new Set(people.filter((p) => colorsOf(p).some((a) => lows.has(a))).map((p) => p.id));
  for (const p of people) {
    const favor = FAVORS[name]?.[p.id];
    if (!favor) throw new Error(`no favor for ${p.id}`);
    const pickup = errandPickup(middle(p.room), lying, world.favorFloorMeters);
    tasks.push(favorTask(p.id, favor, pickup, colorsOf(p).length > 0));
    if (!low.has(p.id)) continue;
    const other = FAVORS_LOW[name]?.[p.id];
    if (!other) throw new Error(`no low favor for ${p.id}`);
    tasks.push(favorTask(p.id, other, pickup, true, true));
  }

  write("lib/task-bank.json", { ...head("task-bank", "Tasks"), epics, tasks });
  write("lib/schedule-bank.json", {
    ...head("schedule-bank", "Events"),
    ...(world.images.some((i) => i.id === "meeting-room")
      ? { meetingImageId: "meeting-room" }
      : {}),
    emails,
    meetings,
  });
  write("lib/trivia-bank.json", {
    ...head("trivia-bank", "Trivia"),
    categories: [
      { id: name, label: world.meta.name, subcategories: [{ id: "week", label: "This week" }] },
    ],
    questions: trivia,
  });
  write("lib/question-bank.json", {
    ...head("question-bank", "Questions"),
    reputation: [
      ...people.flatMap((p) =>
        questionsOf(world, sids, p, "talk", p.talks).map((q) => workTalk(p, q)),
      ),
      ...meetingPrompts,
    ],
    social: people.flatMap((p) =>
      questionsOf(world, sids, p, "ask", p.social).map((q) => {
        const {
          i,
          scenarios: only,
          entry: [question, ...answers],
        } = q;
        const id = `${p.id}-social-${String(i + 1)}`;
        const marked = answers.map(([text, reply], k) => ({
          text,
          reply,
          result: ["good", "okay", "poor"][k],
        }));
        return {
          id,
          personId: p.id,
          question: `“${question}”`,
          answers: shuffle(marked, id).map((a, k) => ({ id: "abc"[k], ...a })),
          ...(only ? { scenarios: only } : {}),
        };
      }),
    ),
  });

  const [first, ...rest] = scenarios;
  write("cfg/player-schedule-setup.json", {
    ...head("player-schedule-setup", "Schedule"),
    days: scheduleDays.get(first.id),
    scenarios: Object.fromEntries(rest.map((s) => [s.id, { days: scheduleDays.get(s.id) }])),
  });

  const floorLocks = (s) => (s.floorLocks ?? []).map((l) => ({ accessible: false, ...l }));
  write("cfg/access.json", {
    ...head("access", "Access"),
    buildingId,
    doors: access.get(first.id),
    floors: floorLocks(first),
    scenarios: Object.fromEntries(
      rest.map((s) => [s.id, { doors: access.get(s.id), floors: floorLocks(s) }]),
    ),
  });

  // The setup: who stands where, what can be picked up, and the objects with games.
  const npc = (id) => `${id}-at-work`;
  write("cfg/setup.json", {
    ...head("setup", "NPCs"),
    version: 3,
    buildingId,
    npcPlacements: people.map((p) => ({
      id: npc(p.id),
      personId: p.id,
      ...spot.at(p.room),
      at: standing.get(p.id),
      ambientPoolId: `${p.id}-ambient`,
      favor: `favor-${p.id}`,
      ...(low.has(p.id) ? { favorLow: `favor-low-${p.id}` } : {}),
      greets: true,
      ...(p.wander ? { wander: true } : {}),
      days: npcDays.get(p.id),
    })),
    roomBindings: world.floor.rooms
      .filter((r) => r.door || r.entrance)
      .map((r) => ({
        key: r.id,
        ...spot.at(r.id),
        // An open hub has no door of its own: it names the room whose door leads into it.
        entranceConnectionId: spot.door(r.entrance ?? r.id),
      })),
    personBindings: people.map((p) => ({ key: p.id, npcId: npc(p.id) })),
    minigameLogo: true,
    minigameText: world.minigameText.map(([gameType, title, line]) => ({
      gameType,
      title,
      line,
    })),
    objectTasks: world.objectTasks.map((o) => ({
      placementId: o.placement,
      name: o.name,
      lines: o.lines,
      activity: { type: "minigame", gameType: o.game },
      days: scenarios.flatMap((s) =>
        DAYS.slice(0, world.meta.days ?? DAYS.length).map((day, n) => ({
          day,
          scenarios: [s.id],
          difficulty: s.objectDifficulty[n],
          ep: s.objectDifficulty[n] === "easy" ? 1 : 2,
        })),
      ),
    })),
    objectBindings: world.pickups.map((id) => ({ key: id, placementId: id })),
  });

  write("cfg/collectibles.json", {
    ...head("collectibles", "Collectibles"),
    sets: [
      {
        ...world.collectibles.set,
        items: world.collectibles.items.map(([id, itemName, hint, flavor, room, atPct]) => ({
          id,
          name: itemName,
          hint,
          flavor,
          imageId: id,
          ...spot.at(room),
          atPct,
        })),
      },
    ],
  });
  write("lib/image-bank.json", { ...head("image-bank", "Images"), images: world.images });
  write("cfg/pictures.json", {
    ...head("picture-layout", "Pictures"),
    buildingId,
    desktopImageId: "logo-mark",
    pictures: world.pictures.map(([id, imageId, room, side, offsetM, widthM, heightM, extra]) => ({
      id,
      imageId,
      ...spot.at(room),
      on: "wall",
      side,
      offsetM: offsetM === undefined ? undefined : round(offsetM * k),
      bottomM: 1,
      widthM,
      heightM,
      ...(extra ?? {}),
    })),
  });

  const farewellOf = (s, hid) => {
    const said = s.endings.farewells[hid];
    if (!said) throw new Error(`${s.id}: the ending ${hid} has no farewell`);
    const [personId, ...lines] = said;
    return { personId, lines };
  };
  write("cfg/endings.json", {
    ...head("endings", "Endings"),
    headlines: [
      ...scenarios.flatMap((s) =>
        s.endings.headlines.map(([hid, title, text, epM, ppM, choice]) => ({
          id: hid,
          scenarios: [s.id],
          title,
          text,
          epMultiplier: epM,
          ppMultiplier: ppM,
          farewell: farewellOf(s, hid),
          ...(choice
            ? { when: [{ kind: "choice", promptId: s.endings.promptId, choiceId: choice }] }
            : {}),
        })),
      ),
    ],
    lines: scenarios.flatMap((s) => [
      ...s.epics.map((e) => ({
        id: `line-${e.id}`,
        scenarios: [s.id],
        text: e.ending,
        when: [{ kind: "epic", epicId: e.id }],
      })),
      {
        id: `${s.id}-high`,
        scenarios: [s.id],
        text: s.endings.high,
        when: [{ kind: "reputation", min: 70 }],
      },
      { id: `${s.id}-last`, scenarios: [s.id], text: s.endings.last },
    ]),
  });

  write("cfg/gameplay-rules.json", {
    ...head("gameplay-rules", "Rules"),
    clock: { dayStart: "09:00", dayEnd: "17:00" },
    reputation: { start: 40, min: 0, max: 100 },
    meeting: { joinCutoffMinutes: 15, latestEnd: "16:30" },
  });
  write("cfg/perks.json", { ...head("perks", "Perks"), enabled: true, finishBonus: 0.2 });
  write("lib/audio-bank.json", {
    ...head("audio-bank", "Audio"),
    clips: [
      {
        id: world.music.clip,
        label: world.music.title,
        kind: "music",
        file: `audio/${world.music.clip}.mp3`,
        credit: "Claude",
        mood: world.music.mood,
      },
    ],
  });
  write("cfg/sounds.json", {
    ...head("sound-layout", "Sounds"),
    buildingId,
    mood: world.music.mood,
    music: { default: world.music.clip },
    // Per scenario id: what that scenario plays instead (see the sound layout schema).
    scenarios: world.music.scenarios,
  });
  write("cfg/characters.json", {
    ...head("characters", "Characters"),
    version: 2,
    characters: world.characters,
    thoughts: world.thoughts,
  });

  write("cfg/scenarios.json", {
    ...head("scenarios", "Scenarios"),
    version: 3,
    scenarios: scenarios.map((s, i) => ({
      id: s.id,
      title: s.title,
      episode: s.episode,
      ...(i > 0 ? { requires: scenarios[i - 1].id } : {}),
      character: world.characters[0].id,
      startRoom: spot.at(world.startRoom),
      difficulty: s.difficulty,
      start: s.start,
      minReputation: s.minReputation,
      objectives: s.days.map((d, n) => ({
        day: DAYS[n],
        goals: d.goals,
        ...(d.pick ? { pick: d.pick } : {}),
        ...teaserOf(s, d, n),
        // Every world asks for more work as a bonus, and for one thing that is its own.
        bonus: [
          { kind: "pp", min: d.bonus, ep: BONUS_EP[s.difficulty] },
          ...(world.bonus?.(s, d, n) ?? []).map((g) => ({
            ...g,
            ep: ownBonusEp(g, s.difficulty),
          })),
        ],
        checkIn: { at: "14:00" },
        goHome: { tasks: d.main.map((t) => t.id) },
      })),
      carryOver: { percent: 25, max: 5 },
      intro: s.intro,
      config: {
        setup: "cfg/setup.json",
        furnishingLayout: "cfg/furnishings.json",
        playerSchedule: "cfg/player-schedule-setup.json",
        rules: "cfg/gameplay-rules.json",
        finishes: "cfg/building-finishes.json",
        access: "cfg/access.json",
        pictures: "cfg/pictures.json",
        endings: "cfg/endings.json",
        sounds: "cfg/sounds.json",
        collectibles: "cfg/collectibles.json",
        perks: "cfg/perks.json",
      },
    })),
  });

  write(`${name}.world`, {
    format: "9to5-world",
    version: 3,
    simplename: "Package",
    ...world.meta,
    blueprint: "bp/blueprint.json",
    library: {
      furnishingBank: "lib/furnishing-bank.json",
      decorationBank: "lib/decoration-bank.json",
      imageBank: "lib/image-bank.json",
      peopleBank: "lib/people-bank.json",
      dialogueBank: "lib/dialogue-bank.json",
      questionBank: "lib/question-bank.json",
      triviaBank: "lib/trivia-bank.json",
      taskBank: "lib/task-bank.json",
      scheduleBank: "lib/schedule-bank.json",
      audioBank: "lib/audio-bank.json",
    },
    characters: "cfg/characters.json",
    scenarios: "cfg/scenarios.json",
  });
  return { sids, tasks: tasks.length, questions: trivia.length };
}
