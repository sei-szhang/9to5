/**
 * Builds a story world from a compact description (tools/worlds/<name>/), so a world is written
 * once as rooms, people and a table of days, and every JSON file of the world follows from it.
 * See docs/world-designs/best-practices.md ("Building a story world with the kit").
 *
 *   node tools/build-world.mjs two-names
 */
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { glb } from "./glb.mjs";

/** PP each kind of work pays (docs/world-designs/story/story-worlds.md). */
const PP = { talk: 4, fetch: 6, quiz: 8, game: 10, meeting: 12 };
const EP = { talk: 3, fetch: 3, quiz: 4, game: 4, meeting: 4 };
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

/** A world's floors, lowest first: `floors`, or the one `floor`. Ids are f1-…, f2-…. */
const floorsOf = (world) => world.floors ?? [world.floor];

/** A room by id, wherever it is, with its floor's prefix. Room ids are unique in a world. */
function roomOf(world, id) {
  for (const [i, floor] of floorsOf(world).entries()) {
    const room = floor.rooms.find((r) => r.id === id);
    if (room) {
      const prefix = `f${String(i + 1)}`;
      return { room, floorId: `${prefix}-floor`, spaceId: `${prefix}-${id}` };
    }
  }
  throw new Error(`no room ${id}`);
}

/** Where an opening between two rooms goes: `at` meters along their shared edge, or the middle. */
function between(room, other, along) {
  const [x, y, w, h] = room.rect;
  const [ox, oy, ow, oh] = other.rect;
  if (y + h === oy || oy + oh === y) {
    const from = Math.max(x, ox);
    const to = Math.min(x + w, ox + ow);
    return [from + (along ?? (to - from) / 2), y + h === oy ? oy : y].map(round);
  }
  const from = Math.max(y, oy);
  const to = Math.min(y + h, oy + oh);
  return [x + w === ox ? ox : x, from + (along ?? (to - from) / 2)].map(round);
}

/**
 * A floor of rectangular rooms. A room is `{ id, label, type, kind?, rect: [x, y, w, h], door?:
 * { to, at?, width?, kind? } }`; `openings: [[room, room, width]]` joins corridor pieces.
 */
function floorPlan(world, floor, index) {
  const prefix = `f${String(index + 1)}`;
  const id = (s) => `${prefix}-${s}`;
  const rooms = floor.rooms;
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const [bw, bh] = floor.size;
  const walls = [
    {
      id: id("exterior"),
      kind: "exterior",
      thicknessM: 0.25,
      points: [
        [0, 0],
        [bw, 0],
        [bw, bh],
        [0, bh],
        [0, 0],
      ],
    },
  ];
  const edges = new Set();
  for (const r of rooms) {
    const [x, y, w, h] = r.rect;
    for (const [a, b] of [
      [
        [x, y],
        [x + w, y],
      ],
      [
        [x, y + h],
        [x + w, y + h],
      ],
      [
        [x, y],
        [x, y + h],
      ],
      [
        [x + w, y],
        [x + w, y + h],
      ],
    ]) {
      const outer =
        (a[0] === b[0] && (a[0] === 0 || a[0] === bw)) ||
        (a[1] === b[1] && (a[1] === 0 || a[1] === bh));
      const key = JSON.stringify([a, b]);
      if (outer || edges.has(key)) continue;
      edges.add(key);
      walls.push({ id: id(`wall-${String(walls.length)}`), kind: "interior", points: [a, b] });
    }
  }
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
  for (const [a, b, width] of floor.openings ?? [])
    connections.push({
      id: id(`opening-${a}-${b}`),
      kind: "opening",
      at: between(byId.get(a), byId.get(b)),
      width,
      connects: [id(a), id(b)],
    });
  for (const e of floor.exits ?? [])
    connections.push({
      id: id(e.id),
      kind: "double-door",
      at: e.at,
      width: 1.8,
      connects: [id(e.room), "outside"],
    });
  const pois = (floor.pois ?? []).map((p) => ({ kind: p.kind, at: p.at, room: p.room }));
  for (const c of world.connectors ?? []) {
    const here = c.stops.find((s) => s.floor === index);
    if (!here) continue;
    const up = c.stops.some((s) => s.floor > index);
    const down = c.stops.some((s) => s.floor < index);
    if (up) pois.push({ kind: "stairs-up", at: here.at, room: here.room });
    if (down)
      pois.push({ kind: "stairs-down", at: [here.at[0], here.at[1] + 0.7], room: here.room });
  }
  return {
    id: id("floor"),
    label: floor.label,
    description: floor.description,
    level: index + 1,
    elevationM: round(3.6 * index),
    wallHeightM: 3,
    walls,
    spaces: rooms.map((r) => {
      const [x, y, w, h] = r.rect;
      return {
        id: id(r.id),
        kind: r.kind ?? "room",
        label: r.label,
        type: r.type,
        polygon: [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ],
      };
    }),
    connections,
    obstacles: [],
    voids: [],
    pois: pois.map((p, i) => ({
      id: id(`poi-${String(i)}`),
      kind: p.kind,
      at: p.at,
      space: id(p.room),
    })),
  };
}

function blueprint(world) {
  const { building } = world;
  const floors = floorsOf(world);
  const ground = floors.findIndex((f) => f.start);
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
    floors: floors.map((f, i) => floorPlan(world, f, i)),
    connectors: (world.connectors ?? []).map((c) => ({
      id: `f1-connector-${c.kind}`,
      kind: c.kind,
      name: c.name,
      stops: c.stops.map((s) => ({ floor: `f${String(s.floor + 1)}-floor`, at: s.at })),
    })),
    starts: [{ floor: `f${String(ground + 1)}-floor`, at: floors[ground].start }],
    uncertain: [],
  };
}

/** Meters from a room's top left corner to plan coordinates. */
function place(world, room, [dx, dy]) {
  const r = roomOf(world, room).room;
  return [round(r.rect[0] + dx), round(r.rect[1] + dy)];
}

/** Where a thing is: its floor and space ids. */
const locate = (world, room) => {
  const { floorId, spaceId } = roomOf(world, room);
  return { floorId, spaceId };
};

/**
 * Writes content/story/<name>/. `world` is what tools/worlds/<name>/world.mjs exports, with its
 * scenarios.
 */
export function buildWorld(name, world) {
  const out = new URL(`../../content/story/${name}/`, import.meta.url);
  rmSync(out, { recursive: true, force: true });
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
  const rooms = floorsOf(world).flatMap((f) => f.rooms);
  const doorId = (room) => `${roomOf(world, room).floorId.split("-")[0]}-door-${room}`;
  const { people, scenarios } = world;
  const sids = scenarios.map((s) => s.id);

  write("bp/blueprint.json", blueprint(world));

  // Furnishings: copied and drawn models, then placements.
  const definitions = world.furnishings.map(({ copy, model, ...def }) => {
    if (copy) {
      copyFileSync(
        new URL(`../../content/story/topple-and-co/lib/assets/${copy}.glb`, import.meta.url),
        new URL(`lib/assets/${def.id}.glb`, out),
      );
      def.assetPath = `assets/${def.id}.glb`;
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
  const placements = world.placements.map(
    ([id, furnishingId, room, at, yawDeg = 0, extra = {}]) => ({
      id,
      furnishingId,
      ...locate(world, room),
      yawDeg,
      at: place(world, room, at),
      ...extra,
    }),
  );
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
    doorColors: rooms
      .filter((r) => r.door && r.doorColor)
      .map((r) => ({ connectionId: doorId(r.id), color: r.doorColor })),
    roomOverrides: rooms
      .filter((r) => r.preset)
      .map((r) => ({ ...locate(world, r.id), presetId: r.preset })),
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
  const linePool = (id, personId, use, lines) => ({
    id,
    personId,
    use,
    lines: lines.map((l, i) => ({
      id: `line-${String(i + 1)}`,
      ...(typeof l === "string" ? { text: l } : l),
    })),
  });
  write("lib/dialogue-bank.json", {
    ...head("dialogue-bank", "Dialogue"),
    linePools: people.flatMap((p) => [
      linePool(`${p.id}-greeting`, p.id, "greeting", p.greetings),
      linePool(`${p.id}-ambient`, p.id, "ambient", p.ambient),
      linePool(`${p.id}-follow-up`, p.id, "follow-up", p.followUps),
    ]),
  });

  // A work talk: bold, middle and careful answers.
  const odds = [
    [6, 40, -4],
    [4, 65, -2],
    [3, 90, -1],
  ];
  const workTalk = (p, [question, ...answers], i) => {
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
        task(t, s.gameDifficulty, epicOf.get(t.id));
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
          ...(busy.has(p.id) ? {} : { offer: { type: "conversation", ep: 2 } }),
        });
      }
    });
    scheduleDays.set(s.id, days);
    access.set(
      s.id,
      (s.locks ?? []).map((l) => ({ state: "closed", access: "locked", ...l })),
    );
  }

  write("lib/task-bank.json", { ...head("task-bank", "Tasks"), epics, tasks });
  write("lib/schedule-bank.json", {
    ...head("schedule-bank", "Events"),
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
      ...people.flatMap((p) => p.talks.map((t, i) => workTalk(p, t, i))),
      ...meetingPrompts,
    ],
    social: people.flatMap((p) =>
      p.social.map(([question, ...answers], i) => {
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

  write("cfg/access.json", {
    ...head("access", "Access"),
    buildingId,
    doors: access.get(first.id),
    floors: [],
    scenarios: Object.fromEntries(rest.map((s) => [s.id, { doors: access.get(s.id), floors: [] }])),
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
      ...locate(world, p.room),
      at: place(world, p.room, p.at),
      ambientPoolId: `${p.id}-ambient`,
      greets: true,
      ...(p.wander ? { wander: true } : {}),
      days: npcDays.get(p.id),
    })),
    roomBindings: rooms
      .filter((r) => r.door)
      .map((r) => ({
        key: r.id,
        ...locate(world, r.id),
        entranceConnectionId: doorId(r.id),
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
          ...locate(world, room),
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
      ...locate(world, room),
      on: "wall",
      side,
      offsetM,
      bottomM: 1,
      widthM,
      heightM,
      ...(extra ?? {}),
    })),
  });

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
  write("cfg/sounds.json", {
    ...head("sound-layout", "Sounds"),
    buildingId,
    mood: world.music.mood,
    music: { default: world.music.clip },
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
      startRoom: locate(world, world.startRoom),
      helpCooldownHours: s.helpCooldownHours,
      difficulty: s.difficulty,
      start: s.start,
      minReputation: s.minReputation,
      objectives: s.days.map((d, n) => ({
        day: DAYS[n],
        goals: d.goals,
        ...(d.pick ? { pick: d.pick } : {}),
        bonus: [{ kind: "pp", min: d.bonus, ep: 3 }],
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
    },
    characters: "cfg/characters.json",
    scenarios: "cfg/scenarios.json",
  });
  return { sids, tasks: tasks.length, questions: trivia.length };
}
