import { BUILTIN_CLIPS, RETIRED_VOICES, voiceSuits } from "./audio";
import { greetingPoolsFor } from "./personality";
import { checkEndings } from "./endings";
import { collectiblesOf } from "./collectibles";
import { polygonContains, RANDOM_VOICE, type Gender } from "../core";
import type { Blueprint } from "../plan";
import {
  drawLevels,
  findLevel,
  GAME_TYPES,
  isMinigameType,
  memoryFacesProblem,
  rulesOf,
  type Levels,
  type MinigameType,
} from "./minigames";
import { GAME_PROP_KEYS } from "./object-tasks";
import { givensMatch, isSolved, sizeOfGameType } from "./sudoku";
import { deadlineMinute, minutesOf, weekMinute } from "./time";
import {
  WEEKDAYS,
  dayCount,
  type AudioClip,
  type SoundLayout,
  type NpcPlacement,
  type DayTime,
  type MeetingCandidate,
  type ReputationGate,
  type WorldFiles,
  type WorldProblem,
  type Setup,
  type TaskDefinition,
  type Weekday,
  type SudokuPuzzle,
} from "./types";
import { walkRooms } from "./walk-route";

type Out = WorldProblem[];
const DAY_START = "09:00";
const DAY_END = "17:00";

/** Floors and spaces of the plan, for reference checks. */
export interface PlanIndex {
  readonly buildingId: string | undefined;
  readonly spaces: ReadonlyMap<string, readonly (readonly [number, number])[]>;
  readonly floors: ReadonlySet<string>;
  /** Connection id → the two endpoints, per floor. */
  readonly connections: ReadonlyMap<string, readonly string[]>;
  /** Connection id → its kind (door, window-door, opening …). */
  readonly kinds: ReadonlyMap<string, string>;
}

const key = (floorId: string, id: string): string => `${floorId}/${id}`;

/** Indexes a floor plan's floors, spaces and connections. */
export function indexPlan(plan: Blueprint): PlanIndex {
  const spaces = new Map<string, readonly (readonly [number, number])[]>();
  const connections = new Map<string, readonly string[]>();
  const kinds = new Map(
    plan.floors.flatMap((f) => f.connections.map((c) => [c.id, c.kind] as const)),
  );
  for (const f of plan.floors) {
    for (const s of f.spaces) spaces.set(key(f.id, s.id), s.polygon);
    for (const c of f.connections) connections.set(key(f.id, c.id), c.connects);
  }
  return {
    buildingId: plan.building.id,
    spaces,
    floors: new Set(plan.floors.map((f) => f.id)),
    connections,
    kinds,
  };
}

function duplicates(file: string, ids: readonly string[], what: string, out: Out): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) out.push({ file, id, message: `Duplicate ${what} id.` });
    seen.add(id);
  }
}

function space(
  plan: PlanIndex,
  file: string,
  id: string,
  floorId: string,
  spaceId: string,
  out: Out,
): readonly (readonly [number, number])[] | undefined {
  if (!plan.floors.has(floorId)) {
    out.push({ file, id, message: `Unknown floor "${floorId}".` });
    return undefined;
  }
  const poly = plan.spaces.get(key(floorId, spaceId));
  if (!poly) out.push({ file, id, message: `Unknown space "${spaceId}" on floor "${floorId}".` });
  return poly;
}

function weekdays(
  file: string,
  id: string,
  days: readonly { day: Weekday }[],
  count: number,
  out: Out,
): void {
  const wanted = WEEKDAYS.slice(0, count).join();
  if (days.map((d) => d.day).join() !== wanted) {
    const which = count === 1 ? "Monday only" : `the world's ${String(count)} days from Monday`;
    out.push({ file, id, message: `Days must be ${which} (${wanted}), once each, in order.` });
  }
}

function gate(file: string, id: string, g: ReputationGate | undefined, out: Out): void {
  if (g?.min !== undefined && g.max !== undefined && g.min > g.max) {
    out.push({ file, id, message: "Reputation minimum is above its maximum." });
  }
}

/** A deadline must be strictly after `from` (week minute) and no later than 17:00. */
function deadline(
  file: string,
  id: string,
  d: DayTime,
  from: number,
  count: number,
  out: Out,
): void {
  const at = minutesOf(d.at);
  if (Number.isNaN(at) || at > minutesOf(DAY_END)) {
    out.push({ file, id, message: `Deadline ${d.day} ${d.at} is not a time by 17:00.` });
  } else if (WEEKDAYS.indexOf(d.day) >= count) {
    out.push({ file, id, message: `Deadline ${d.day} ${d.at} is after the world's last day.` });
  } else if (deadlineMinute(d) <= from) {
    out.push({ file, id, message: `Deadline ${d.day} ${d.at} is not after the offer time.` });
  }
}

function checkSetup(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const s = f.setup;
  const file = f.setup.files.setup;
  if (plan.buildingId !== s.buildingId) {
    out.push({
      file,
      id: s.buildingId,
      message: "The setup's building id differs from the plan's.",
    });
  }
  const people = new Set(f.peopleBank.people.map((p) => p.id));
  const ambient = new Set(
    f.dialogueBank.linePools.filter((p) => p.use === "ambient").map((p) => p.id),
  );
  const tasks = new Set(f.taskBank.tasks.map((t) => t.id));
  const placements = new Set(f.furnishingLayout.placements.map((p) => p.id));
  duplicates(
    file,
    s.npcPlacements.map((c) => c.id),
    "NPC",
    out,
  );
  for (const c of s.npcPlacements) {
    if (!people.has(c.personId))
      out.push({ file, id: c.id, message: `Unknown person "${c.personId}".` });
    if (!ambient.has(c.ambientPoolId)) {
      out.push({ file, id: c.id, message: `Unknown ambient pool "${c.ambientPoolId}".` });
    }
    const poly = space(plan, file, c.id, c.floorId, c.spaceId, out);
    if (poly && !polygonContains(poly, c.at)) {
      out.push({ file, id: c.id, message: "The NPC stands outside their space." });
    }
    weekdays(file, c.id, c.days, dayCount(f), out);
    if (c.greets) checkGreeter(f, c, out);
    if (c.walk || c.wander) checkWalk(file, plan, c, s.personBindings, out);
    for (const d of c.days) {
      if (d.meetingOffer) checkMeetingOffer(f, c.id, d.day, d.meetingOffer, out);
      const o = d.offer;
      if (!o) continue;
      gate(file, c.id, o.reputation, out);
      if (o.type !== "task") continue;
      if (!tasks.has(o.taskId))
        out.push({ file, id: c.id, message: `Unknown task "${o.taskId}".` });
      deadline(
        file,
        `${c.id}/${d.day}`,
        o.deadline,
        weekMinute(d.day, DAY_START),
        dayCount(f),
        out,
      );
    }
  }
  checkNamedPrompts(f, out);
  checkBindings(f, plan, placements, out);
  checkObjectTasks(f, placements, out);
  checkMinigameText(f, out);
}

/** Every work talk that names its prompt (SCR-710); a prompt is named at most once. */
function checkNamedPrompts(f: WorldFiles, out: Out): void {
  const named: string[] = [];
  for (const c of f.setup.npcPlacements)
    for (const { day, offer } of c.days) {
      if (offer?.type !== "conversation" || offer.promptId === undefined) continue;
      checkNamedPrompt(f, c, day, offer.promptId, out);
      named.push(offer.promptId);
    }
  duplicates(f.setup.files.setup, named, "work talk prompt", out);
}

/** A work talk that names its prompt needs one this NPC can ask. */
function checkNamedPrompt(
  f: WorldFiles,
  c: NpcPlacement,
  day: string,
  promptId: string,
  out: Out,
): void {
  const id = `${c.id}/${day}`;
  const file = f.setup.files.setup;
  const prompt = f.dialogueBank.prompts.find((p) => p.id === promptId);
  if (!prompt) {
    out.push({ file, id, message: `Unknown work talk prompt "${promptId}".` });
    return;
  }
  const person = f.peopleBank.people.find((p) => p.id === c.personId);
  const theirs =
    prompt.personId === undefined
      ? prompt.personalityId === person?.personalityId
      : prompt.personId === c.personId;
  if (person && !theirs)
    out.push({ file, id, message: `Prompt "${promptId}" belongs to someone else.` });
  if (f.scheduleBank.meetings.some((m) => m.promptIds?.includes(promptId)))
    out.push({ file, id, message: `Prompt "${promptId}" is a meeting question.` });
}

/** A greeting NPC (SCR-170) needs a greeting pool for their personality. */
function checkGreeter(f: WorldFiles, c: NpcPlacement, out: Out): void {
  const person = f.peopleBank.people.find((p) => p.id === c.personId);
  if (!person) return;
  const has = greetingPoolsFor(f.dialogueBank, person).some((p) => p.lines.length > 0);
  if (!has) {
    out.push({
      file: f.setup.files.setup,
      id: `${c.id}/greets`,
      message: `No greeting pool for personality "${person.personalityId}".`,
    });
  }
}

/**
 * A walking NPC (SCR-110): rooms on their own floor, sensible times, and no task that sends
 * the player to them (a bound person must be found where the setup puts them).
 */
function checkWalk(
  file: string,
  plan: PlanIndex,
  c: NpcPlacement,
  bindings: Setup["personBindings"],
  out: Out,
): void {
  const walk = c.walk;
  if (walk && c.wander)
    out.push({
      file,
      id: c.id,
      message: "'wander' is for an NPC who stays in their room; remove it or 'walk'.",
    });
  if (!walk) return;
  const id = `${c.id}/walk`;
  const rooms = walkRooms(walk, c.floorId);
  for (const r of rooms) space(plan, file, id, r.floorId, r.spaceId, out);
  const own = rooms.every((r) => r.floorId === c.floorId && r.spaceId === c.spaceId);
  if (walk.where.type === "random" && own)
    out.push({ file, id, message: "A random walk needs a room other than the NPC's own." });
  const when = walk.when;
  if (when.type === "random" && when.everyMinutes.min > when.everyMinutes.max)
    out.push({ file, id, message: "everyMinutes.min is larger than everyMinutes.max." });
  if (when.type === "scheduled") {
    for (const t of when.times) {
      const m = minutesOf(t);
      if (!(m >= minutesOf(DAY_START) && m < minutesOf(DAY_END)))
        out.push({ file, id, message: `Walk time ${t} is outside the workday (09:00–16:59).` });
    }
  }
  for (const b of bindings)
    if (b.npcId === c.id)
      out.push({
        file,
        id,
        message: `Binding "${b.key}" sends the player to this NPC, so they must not walk.`,
      });
}

function checkBindings(f: WorldFiles, plan: PlanIndex, placements: Set<string>, out: Out): void {
  const s = f.setup;
  const file = f.setup.files.setup;
  const npcs = new Set(s.npcPlacements.map((c) => c.id));
  duplicates(
    file,
    [...s.roomBindings, ...s.personBindings, ...s.objectBindings].map((b) => b.key),
    "binding key",
    out,
  );
  for (const r of s.roomBindings) {
    if (!space(plan, file, r.key, r.floorId, r.spaceId, out)) continue;
    const ends = plan.connections.get(key(r.floorId, r.entranceConnectionId));
    if (!ends)
      out.push({ file, id: r.key, message: `Unknown connection "${r.entranceConnectionId}".` });
    else if (!ends.includes(r.spaceId)) {
      out.push({ file, id: r.key, message: "The entrance does not connect to the room." });
    }
  }
  for (const p of s.personBindings)
    if (!npcs.has(p.npcId)) {
      out.push({ file, id: p.key, message: `Unknown NPC "${p.npcId}".` });
    }
  for (const o of s.objectBindings)
    if (!placements.has(o.placementId)) {
      out.push({ file, id: o.key, message: `Unknown placement "${o.placementId}".` });
    }
}

/** Each minigame text names a known game, once (SCR-1053). */
function checkMinigameText(f: WorldFiles, out: Out): void {
  const file = f.setup.files.setup;
  if (f.setup.minigameLogo === true && f.pictures?.desktopImageId === undefined)
    out.push({
      file,
      id: "minigameLogo",
      message: 'The logo behind minigames needs "desktopImageId" in the picture layout.',
    });
  const texts = f.setup.minigameText ?? [];
  duplicates(
    file,
    texts.map((t) => t.gameType),
    "minigame text",
    out,
  );
  for (const { gameType } of texts)
    if (!GAME_TYPES.includes(gameType))
      out.push({ file, id: gameType, message: `Unknown game type "${gameType}".` });
}

/** Each object task names its own placement, a known game and every day at most once (SCR-1050). */
function checkObjectTasks(f: WorldFiles, placements: Set<string>, out: Out): void {
  const file = f.setup.files.setup;
  const tasks = f.setup.objectTasks ?? [];
  duplicates(
    file,
    tasks.map((t) => t.placementId),
    "object task placement",
    out,
  );
  for (const t of tasks) {
    const id = t.placementId;
    if (!placements.has(id)) out.push({ file, id, message: `Unknown placement "${id}".` });
    if (!GAME_TYPES.includes(t.activity.gameType))
      out.push({ file, id, message: `Unknown game type "${t.activity.gameType}".` });
    else
      for (const d of t.days)
        if (drawLevels(f, t.activity.gameType, d.difficulty).length === 0)
          out.push({ file, id, message: `No ${d.difficulty} level of ${t.activity.gameType}.` });
    if (new Set(t.days.map((d) => d.day)).size !== t.days.length)
      out.push({ file, id, message: "A day is listed twice." });
  }
}

function checkSocialQuestions(f: WorldFiles, out: Out): void {
  const file = f.setup.files.socialQuestionBank;
  const qs = f.socialQuestionBank?.questions;
  if (file === undefined || !qs) return;
  duplicates(
    file,
    qs.map((q) => q.id),
    "social question",
    out,
  );
  const people = new Set(f.peopleBank.people.map((p) => p.id));
  const types = new Set(f.peopleBank.personalities.map((p) => p.id));
  for (const q of qs) {
    const report = (message: string): void => void out.push({ file, id: q.id, message });
    duplicates(
      file,
      q.answers.map((a) => a.id),
      `answer of ${q.id}, the`,
      out,
    );
    if (q.personId !== undefined && !people.has(q.personId))
      report(`Unknown person "${q.personId}".`);
    if (q.personalityId !== undefined && !types.has(q.personalityId))
      report(`Unknown personality "${q.personalityId}".`);
    const named = q.answers.filter((a) => a.result !== undefined).length;
    if (named !== 0 && named !== q.answers.length)
      report("Give all three answers a result, or none.");
  }
}

function checkPeopleAndDialogue(f: WorldFiles, out: Out): void {
  const personalities = new Set(f.peopleBank.personalities.map((p) => p.id));
  duplicates(
    f.setup.files.peopleBank,
    f.peopleBank.people.map((p) => p.id),
    "person",
    out,
  );
  duplicates(f.setup.files.peopleBank, [...personalities], "personality", out);
  for (const p of f.peopleBank.people)
    if (!personalities.has(p.personalityId)) {
      out.push({
        file: f.setup.files.peopleBank,
        id: p.id,
        message: `Unknown personality "${p.personalityId}".`,
      });
    }
  for (const p of f.peopleBank.personalities)
    if (p.color === undefined && p.capital === undefined && p.capitals === undefined) {
      out.push({
        file: f.setup.files.peopleBank,
        id: p.id,
        message: "A personality needs a color, a capital or capitals.",
      });
    } else if (p.capital !== undefined && p.capitals !== undefined) {
      out.push({
        file: f.setup.files.peopleBank,
        id: p.id,
        message: "Give capital or capitals, not both.",
      });
    }
  for (const p of [...f.peopleBank.personalities, ...f.peopleBank.people])
    for (const [axis, ranges] of Object.entries(p.socialCapital ?? {}))
      ranges.forEach((r, i) => {
        if (r.min > r.max)
          out.push({
            file: f.setup.files.peopleBank,
            id: p.id,
            message: `Social capital range ${String(i + 1)} of ${axis} has min ${String(r.min)} above max ${String(r.max)}.`,
          });
      });
  checkDialogue(f, personalities, out);
}

function checkDialogue(f: WorldFiles, personalities: ReadonlySet<string>, out: Out): void {
  const file = f.setup.files.dialogueBank;
  const pools = f.dialogueBank.linePools;
  duplicates(
    file,
    pools.map((p) => p.id),
    "line pool",
    out,
  );
  duplicates(
    file,
    f.dialogueBank.prompts.map((p) => p.id),
    "prompt",
    out,
  );
  const people = new Set(f.peopleBank.people.map((p) => p.id));
  const checkOwner = (p: { id: string; personalityId?: string; personId?: string }): void => {
    if ((p.personalityId === undefined) === (p.personId === undefined))
      out.push({ file, id: p.id, message: "Give exactly one of personalityId and personId." });
    else if (p.personalityId !== undefined && !personalities.has(p.personalityId))
      out.push({ file, id: p.id, message: "Unknown personality." });
    else if (p.personId !== undefined && !people.has(p.personId))
      out.push({ file, id: p.id, message: `Unknown person "${p.personId}".` });
  };
  for (const p of pools) {
    checkOwner(p);
    duplicates(
      file,
      p.lines.map((l) => `${p.id}/${l.id}`),
      "line",
      out,
    );
    if (p.lines.every((l) => l.days))
      out.push({ file, id: p.id, message: 'Keep one line without "days" for the other days.' });
  }
  const followUps = new Set(pools.filter((p) => p.use === "follow-up").map((p) => p.id));
  const readable = new Set(f.pictures?.pictures.filter((p) => p.popup).map((p) => p.id));
  for (const p of f.dialogueBank.prompts) {
    checkOwner(p);
    if (!followUps.has(p.followUpPoolId)) {
      out.push({ file, id: p.id, message: `Unknown follow-up pool "${p.followUpPoolId}".` });
    }
    const answers = [...p.choices, ...(p.insight ? [p.insight] : [])];
    duplicates(
      file,
      answers.map((c) => `${p.id}/${c.id}`),
      "choice",
      out,
    );
    if (p.insight && !readable.has(p.insight.pictureId))
      out.push({
        file,
        id: p.id,
        message: `The insight's picture "${p.insight.pictureId}" is not a picture with a popup.`,
      });
    for (const c of answers) {
      if (c.reward.percent + c.penalty.percent !== 100) {
        out.push({
          file,
          id: `${p.id}/${c.id}`,
          message: "The reward and penalty chances must add up to 100%.",
        });
      }
    }
  }
}

function checkTrivia(f: WorldFiles, out: Out): void {
  const file = f.setup.files.triviaBank;
  const cats = new Map(
    f.triviaBank.categories.map((c) => [c.id, new Set((c.subcategories ?? []).map((s) => s.id))]),
  );
  duplicates(
    file,
    f.triviaBank.questions.map((q) => q.id),
    "question",
    out,
  );
  for (const q of f.triviaBank.questions) {
    const subs = cats.get(q.categoryId);
    if (!subs) out.push({ file, id: q.id, message: `Unknown category "${q.categoryId}".` });
    else if (q.subcategoryId !== undefined && !subs.has(q.subcategoryId)) {
      out.push({ file, id: q.id, message: `Unknown subcategory "${q.subcategoryId}".` });
    }
    duplicates(
      file,
      q.choices.map((c) => `${q.id}/${c.id}`),
      "choice",
      out,
    );
    if (!q.choices.some((c) => c.id === q.correctChoiceId)) {
      out.push({ file, id: q.id, message: `The answer "${q.correctChoiceId}" is not a choice.` });
    }
  }
}

/** What is wrong with one minigame level, by itself and against the people bank. */
function levelProblems(game: MinigameType, level: Levels[MinigameType], f: WorldFiles): string[] {
  const faces =
    game === "meeting-memory"
      ? memoryFacesProblem(level as Levels["meeting-memory"], f.peopleBank.people)
      : undefined;
  return [rulesOf(game).check(level), faces].filter((m) => m !== undefined);
}

function checkPuzzles(f: WorldFiles, out: Out): void {
  for (const bank of f.puzzleBanks) {
    const file = f.setup.puzzleBanks.find((p) => p.gameType === bank.gameType)?.file ?? bank.id;
    duplicates(
      file,
      bank.puzzles.map((p) => p.id),
      "puzzle",
      out,
    );
    const size = sizeOfGameType(bank.gameType);
    for (const level of bank.puzzles) {
      if (isMinigameType(bank.gameType)) {
        for (const message of levelProblems(bank.gameType, level as Levels[MinigameType], f))
          out.push({ file, id: level.id, message });
        continue;
      }
      const p = level as SudokuPuzzle;
      if (size !== undefined && p.solution.length !== size)
        out.push({
          file,
          id: p.id,
          message: `The grid must be ${String(size)} by ${String(size)}.`,
        });
      else if (!isSolved(p.solution))
        out.push({ file, id: p.id, message: "The solution is not a valid grid." });
      else if (!givensMatch(p.givens, p.solution)) {
        out.push({ file, id: p.id, message: "The givens disagree with the solution." });
      }
    }
  }
}

/** Questions a trivia draw can pick from. */
export function triviaPool(f: WorldFiles, t: TaskDefinition): readonly string[] {
  const a = t.activity;
  if (a.type !== "trivia") return [];
  const s = a.selection;
  if (s.mode === "fixed") return s.questionIds;
  return f.triviaBank.questions
    .filter(
      (q) =>
        q.categoryId === s.categoryId &&
        (s.subcategoryId === undefined || q.subcategoryId === s.subcategoryId) &&
        (s.difficulty === undefined || q.difficulty === s.difficulty),
    )
    .map((q) => q.id);
}

/** Puzzles a minigame task can pick from: its own, or the shared set (SCR-760). */
export function puzzlePool(f: WorldFiles, t: TaskDefinition): readonly string[] {
  const a = t.activity;
  if (a.type !== "minigame") return [];
  const s = a.selection;
  if (s.mode === "fixed") return s.puzzleIds;
  return drawLevels(f, a.gameType, s.difficulty).map((p) => p.id);
}

/** A task played at a place names an object binding of the setup (SCR-570). */
function checkPlace(file: string, t: TaskDefinition, objects: ReadonlySet<string>, out: Out): void {
  const a = t.activity;
  if (a.type !== "trivia" && a.type !== "minigame") return;
  if (a.placeKey !== undefined && !objects.has(a.placeKey))
    out.push({ file, id: t.id, message: `Unknown place key "${a.placeKey}".` });
}

function checkTask(f: WorldFiles, t: TaskDefinition, out: Out): void {
  const file = f.setup.files.taskBank;
  const a = t.activity;
  const people = new Set(f.setup.personBindings.map((b) => b.key));
  const objects = new Set(f.setup.objectBindings.map((b) => b.key));
  const rooms = new Set(f.setup.roomBindings.map((b) => b.key));
  if (t.reward.ppMin > t.reward.ppMax)
    out.push({ file, id: t.id, message: "PP minimum is above PP maximum." });
  if (a.type === "talk" && !people.has(a.personKey)) {
    out.push({ file, id: t.id, message: `Unknown person key "${a.personKey}".` });
  }
  if (a.type === "fetch") {
    if (!objects.has(a.pickupKey))
      out.push({ file, id: t.id, message: `Unknown pickup key "${a.pickupKey}".` });
    if (!people.has(a.recipientKey) && !rooms.has(a.recipientKey)) {
      out.push({ file, id: t.id, message: `Unknown recipient key "${a.recipientKey}".` });
    }
  }
  checkPlace(file, t, objects, out);
  if (a.type === "trivia") {
    const known = new Set(f.triviaBank.questions.map((q) => q.id));
    poolCheck(
      file,
      t.id,
      triviaPool(f, t),
      known,
      a.selection.mode === "draw" ? a.selection.count : 0,
      out,
    );
  }
  if (a.type === "minigame") {
    if (!GAME_TYPES.includes(a.gameType)) {
      out.push({ file, id: t.id, message: `Unknown game "${a.gameType}".` });
      return;
    }
    const pool = puzzlePool(f, t);
    const known = new Set(pool.filter((id) => findLevel(f, a.gameType, id) !== undefined));
    poolCheck(file, t.id, pool, known, a.selection.mode === "draw" ? a.selection.count : 0, out);
  }
}

function poolCheck(
  file: string,
  id: string,
  pool: readonly string[],
  known: ReadonlySet<string>,
  count: number,
  out: Out,
): void {
  for (const q of pool) if (!known.has(q)) out.push({ file, id, message: `Unknown item "${q}".` });
  if (pool.length < count) {
    out.push({
      file,
      id,
      message: `The pool has ${String(pool.length)} items but the task draws ${String(count)}.`,
    });
  }
}

function checkTasks(f: WorldFiles, out: Out): void {
  duplicates(
    f.setup.files.taskBank,
    f.taskBank.tasks.map((t) => t.id),
    "task",
    out,
  );
  for (const t of f.taskBank.tasks) checkTask(f, t, out);
  const tasks = new Set(f.taskBank.tasks.map((t) => t.id));
  const file = f.setup.files.scheduleBank;
  duplicates(
    file,
    f.scheduleBank.emails.map((e) => e.id),
    "email",
    out,
  );
  duplicates(
    file,
    f.scheduleBank.meetings.map((m) => m.id),
    "meeting",
    out,
  );
  checkChains(f, out);
  const byId = new Map(f.taskBank.tasks.map((t) => [t.id, t]));
  const prompts = new Set(f.dialogueBank.prompts.map((p) => p.id));
  for (const m of f.scheduleBank.meetings) {
    for (const id of m.taskIds) {
      const type = byId.get(id)?.activity.type;
      if (!tasks.has(id)) out.push({ file, id: m.id, message: `Unknown task "${id}".` });
      else if (type !== "trivia" && type !== "minigame")
        out.push({
          file,
          id: m.id,
          message: `Task "${id}" cannot run in a meeting: use a trivia or minigame task.`,
        });
      if (byId.get(id)?.requires)
        out.push({
          file,
          id: m.id,
          message: `Task "${id}" has requirements, so it cannot run in a meeting.`,
        });
    }
    for (const id of m.promptIds ?? [])
      if (!prompts.has(id)) out.push({ file, id: m.id, message: `Unknown prompt "${id}".` });
  }
}

/** Task chains and epics (SCR-240): known ids, no cycles in `requires`, no empty epic. */
function checkChains(f: WorldFiles, out: Out): void {
  const file = f.setup.files.taskBank;
  const epics = f.taskBank.epics ?? [];
  duplicates(
    file,
    epics.map((e) => e.id),
    "epic",
    out,
  );
  const byId = new Map(f.taskBank.tasks.map((t) => [t.id, t]));
  const known = new Set(epics.map((e) => e.id));
  for (const t of f.taskBank.tasks) {
    for (const id of t.requires ?? [])
      if (!byId.has(id)) out.push({ file, id: t.id, message: `Requires unknown task "${id}".` });
    if (t.epicId !== undefined && !known.has(t.epicId))
      out.push({ file, id: t.id, message: `Unknown epic "${t.epicId}".` });
  }
  for (const e of epics)
    if (!f.taskBank.tasks.some((t) => t.epicId === e.id))
      out.push({ file, id: e.id, message: "The epic has no tasks." });
  for (const cycle of requireCycles(f.taskBank.tasks))
    out.push({
      file,
      id: cycle[0],
      message: `Tasks require each other in a circle: ${[...cycle, cycle[0]].join(" → ")}.`,
    });
}

/** Every cycle met in a depth-first walk of `requires`, each as the task ids around it. */
export function requireCycles(tasks: readonly TaskDefinition[]): string[][] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const done = new Set<string>();
  const path: string[] = [];
  const out: string[][] = [];
  const visit = (id: string): void => {
    const at = path.indexOf(id);
    if (at >= 0) {
      out.push(path.slice(at));
      return;
    }
    if (done.has(id)) return;
    path.push(id);
    for (const next of byId.get(id)?.requires ?? []) visit(next);
    path.pop();
    done.add(id);
  };
  for (const t of tasks) visit(t.id);
  return out;
}

/** An NPC's meeting offer names a meeting candidate of that same day (SCR-290). */
function checkMeetingOffer(
  f: WorldFiles,
  npc: string,
  day: Weekday,
  offer: { meetingCandidateId: string; reputation?: { min?: number; max?: number } },
  out: Out,
): void {
  const file = f.setup.files.setup;
  gate(file, npc, offer.reputation, out);
  const today = f.playerSchedule.days.find((d) => d.day === day);
  if (!today?.meetingCandidates.some((c) => c.id === offer.meetingCandidateId))
    out.push({
      file,
      id: npc,
      message: `No meeting "${offer.meetingCandidateId}" on ${day}.`,
    });
}

function checkSchedule(f: WorldFiles, out: Out): void {
  const file = f.setup.files.playerSchedule;
  const days = f.playerSchedule.days;
  weekdays(file, "days", days, dayCount(f), out);
  const emails = new Set(f.scheduleBank.emails.map((e) => e.id));
  const tasks = new Set(f.taskBank.tasks.map((t) => t.id));
  const ids: string[] = [];
  for (const d of days) {
    for (const e of d.emails) {
      ids.push(e.id, ...(e.offers ?? []).map((o) => o.id));
      if (!emails.has(e.emailId))
        out.push({ file, id: e.id, message: `Unknown email "${e.emailId}".` });
      const at = minutesOf(e.at);
      if (!(at >= minutesOf(DAY_START) && at < minutesOf(DAY_END))) {
        out.push({ file, id: e.id, message: `Mail time ${e.at} is outside 09:00–16:59.` });
      }
      for (const o of e.offers ?? []) {
        if (!tasks.has(o.taskId))
          out.push({ file, id: o.id, message: `Unknown task "${o.taskId}".` });
        deadline(file, o.id, o.deadline, weekMinute(d.day, e.at), dayCount(f), out);
      }
      inviteCheck(file, e, d.meetingCandidates, out);
    }
    ids.push(...d.meetingCandidates.map((c) => c.id));
    const offered = f.setup.npcPlacements.flatMap((c) =>
      c.days.flatMap((x) =>
        x.day === d.day && x.meetingOffer ? [x.meetingOffer.meetingCandidateId] : [],
      ),
    );
    appearsCheck(file, d.meetingCandidates, d.emails, offered, out);
    checkCandidates(f, d.day, d.meetingCandidates, d.meetingsToSelect, out);
  }
  duplicates(file, ids, "occurrence", out);
}

/** `appearsAt` is in the workday, before the start, and only on a meeting nothing offers. */
function appearsCheck(
  file: string,
  cands: readonly MeetingCandidate[],
  emails: readonly { meetingCandidateId?: string }[],
  offered: readonly string[],
  out: Out,
): void {
  for (const c of cands) {
    if (c.appearsAt === undefined) continue;
    if (emails.some((e) => e.meetingCandidateId === c.id) || offered.includes(c.id))
      out.push({
        file,
        id: c.id,
        message: "A meeting that an email or an NPC offers cannot also have appearsAt.",
      });
    const at = minutesOf(c.appearsAt);
    if (!(at >= minutesOf(DAY_START) && at < minutesOf(c.start)))
      out.push({
        file,
        id: c.id,
        message: `appearsAt ${c.appearsAt} must be from 09:00 and before the meeting starts (${c.start}).`,
      });
  }
}

function inviteCheck(
  file: string,
  e: { id: string; at: string; meetingCandidateId?: string },
  cands: readonly MeetingCandidate[],
  out: Out,
): void {
  if (e.meetingCandidateId === undefined) return;
  const c = cands.find((x) => x.id === e.meetingCandidateId);
  if (!c) out.push({ file, id: e.id, message: `No same-day meeting "${e.meetingCandidateId}".` });
  else if (minutesOf(e.at) >= minutesOf(c.start)) {
    out.push({ file, id: e.id, message: "The invitation arrives after the meeting starts." });
  }
}

function checkCandidates(
  f: WorldFiles,
  day: Weekday,
  cands: readonly MeetingCandidate[],
  count: number,
  out: Out,
): void {
  const file = f.setup.files.playerSchedule;
  const meetings = new Set(f.scheduleBank.meetings.map((m) => m.id));
  const rooms = new Set(f.setup.roomBindings.map((r) => r.key));
  const latest = minutesOf(f.rules.meeting.latestEnd);
  for (const c of cands) {
    if (!meetings.has(c.meetingId))
      out.push({ file, id: c.id, message: `Unknown meeting "${c.meetingId}".` });
    if (!rooms.has(c.roomKey))
      out.push({ file, id: c.id, message: `Unknown room key "${c.roomKey}".` });
    const s = minutesOf(c.start);
    const e = minutesOf(c.end);
    if (!(s >= minutesOf(DAY_START) && e > s && e <= latest)) {
      out.push({
        file,
        id: c.id,
        message: `Meeting ${c.start}–${c.end} must start by 09:00 and end by ${f.rules.meeting.latestEnd}.`,
      });
    }
  }
  if (count > cands.length) {
    out.push({
      file,
      id: day,
      message: `${String(count)} meetings cannot be picked from ${String(cands.length)}.`,
    });
  }
}

/** What `days` on a furnishing asks for (SCR-1062). */
const DAYS_ON_FURNISHING =
  'Only a furnishing that is not solid, no start computer and used by no task can have "days".';

function checkFurnishingDays(f: WorldFiles, out: Out): void {
  const solid = new Set(f.furnishingBank.definitions.filter((d) => d.solid).map((d) => d.id));
  const bound = new Set(f.setup.objectBindings.map((b) => b.placementId));
  for (const p of f.furnishingLayout.placements)
    if (p.days && (solid.has(p.furnishingId) || p.canStart || bound.has(p.id)))
      out.push({ file: f.setup.files.furnishingLayout, id: p.id, message: DAYS_ON_FURNISHING });
}

/** A "game-" model key names one of the built-in props (SCR-1051). */
function checkGameModels(f: WorldFiles, out: Out): void {
  const file = f.setup.files.furnishingBank;
  for (const d of f.furnishingBank.definitions)
    if (d.modelKey?.startsWith("game-") && !GAME_PROP_KEYS.includes(d.modelKey))
      out.push({ file, id: d.id, message: `Unknown game model "${d.modelKey}".` });
}

function checkLayout(f: WorldFiles, plan: PlanIndex, out: Out, computerOptional: boolean): void {
  const file = f.setup.files.furnishingLayout;
  const bankFile = f.setup.files.furnishingBank;
  checkFurnishingDays(f, out);
  if (f.furnishingLayout.buildingId !== plan.buildingId) {
    out.push({
      file,
      id: f.furnishingLayout.buildingId,
      message: "The layout's building id differs from the plan's.",
    });
  }
  duplicates(
    bankFile,
    f.furnishingBank.definitions.map((d) => d.id),
    "furnishing",
    out,
  );
  checkGameModels(f, out);
  for (const d of f.furnishingBank.definitions)
    if (d.assetPath !== undefined && d.modelKey !== undefined) {
      out.push({
        file: bankFile,
        id: d.id,
        message: "Give an asset path or a model key, not both.",
      });
    }
  const defs = new Map(f.furnishingBank.definitions.map((d) => [d.id, d]));
  duplicates(
    file,
    f.furnishingLayout.placements.map((p) => p.id),
    "placement",
    out,
  );
  for (const p of f.furnishingLayout.placements) {
    const def = defs.get(p.furnishingId);
    if (!def) out.push({ file, id: p.id, message: `Unknown furnishing "${p.furnishingId}".` });
    if ((p.at === undefined) === (p.atPct === undefined)) {
      out.push({ file, id: p.id, message: "Give exactly one of at and atPct." });
    }
    if (p.paletteId !== undefined && def && def.assetPath === undefined) {
      out.push({ file, id: p.id, message: "A palette needs a furnishing with a GLB asset." });
    }
    space(plan, file, p.id, p.floorId, p.spaceId, out);
  }
  if (
    !computerOptional &&
    !f.furnishingLayout.placements.some(
      (p) => p.canStart && defs.get(p.furnishingId)?.kind === "workstation",
    )
  ) {
    out.push({ file, id: undefined, message: "No placement is a workstation marked canStart." });
  }
}

function checkFinishes(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const fin = f.finishes;
  if (!fin) return;
  const file = "building-finishes.json";
  if (fin.buildingId !== plan.buildingId) {
    out.push({
      file,
      id: fin.buildingId,
      message: "The finishes' building id differs from the plan's.",
    });
  }
  const presets = new Set((f.decorationBank?.presets ?? []).map((p) => p.id));
  const preset = (id: string | undefined, at: string): void => {
    if (id !== undefined && !presets.has(id))
      out.push({ file, id: at, message: `Unknown preset "${id}".` });
  };
  preset(fin.defaultPresetId, "defaultPresetId");
  const overrides = fin.roomOverrides ?? [];
  duplicates(
    file,
    overrides.map((o) => key(o.floorId, o.spaceId)),
    "room override",
    out,
  );
  for (const o of overrides) {
    space(plan, file, o.spaceId, o.floorId, o.spaceId, out);
    preset(o.presetId, o.spaceId);
  }
  const windows = fin.windows ?? [];
  duplicates(
    file,
    windows.map((w) => w.id),
    "window",
    out,
  );
  for (const w of windows) space(plan, file, w.id, w.floorId, w.spaceId, out);
  const doorColors = fin.doorColors ?? [];
  duplicates(
    file,
    doorColors.map((d) => d.connectionId),
    "door color",
    out,
  );
  for (const d of doorColors) {
    const kind = plan.kinds.get(d.connectionId);
    if (kind === undefined) out.push({ file, id: d.connectionId, message: "Unknown door." });
    else if (kind === "opening" || kind === "elevator-door")
      out.push({ file, id: d.connectionId, message: "Only a door with a leaf can have a color." });
  }
}

function checkPictures(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const layout = f.pictures;
  const images = f.imageBank?.images ?? [];
  duplicates(
    f.setup.files.imageBank ?? "",
    images.map((i) => i.id),
    "image",
    out,
  );
  const file = f.setup.files.pictures;
  if (!layout || file === undefined) return;
  if (layout.buildingId !== plan.buildingId) {
    out.push({
      file,
      id: layout.buildingId,
      message: "The pictures' building id differs from the plan's.",
    });
  }
  const known = new Set(images.map((i) => i.id));
  const logo = layout.desktopImageId;
  if (logo !== undefined && !known.has(logo))
    out.push({ file, id: "desktopImageId", message: `Unknown image "${logo}".` });
  duplicates(
    file,
    layout.pictures.map((p) => p.id),
    "picture",
    out,
  );
  for (const p of layout.pictures) {
    space(plan, file, p.id, p.floorId, p.spaceId, out);
    if (!known.has(p.imageId))
      out.push({ file, id: p.id, message: `Unknown image "${p.imageId}".` });
    if (p.on === "wall" && !p.side)
      out.push({ file, id: p.id, message: 'A picture on a wall needs a "side".' });
    if (p.at && p.atPct)
      out.push({ file, id: p.id, message: 'Give only one of "at" and "atPct".' });
  }
}

/** Collectibles (SCR-1070): unique ids, rooms of the plan, pictures of the image bank. */
function checkCollectibles(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const images = new Set((f.imageBank?.images ?? []).map((i) => i.id));
  const items = f.taskBank.tasks.flatMap((t) =>
    t.activity.type === "fetch" && t.activity.itemImageId !== undefined
      ? [{ id: t.id, image: t.activity.itemImageId }]
      : [],
  );
  for (const i of items)
    if (!images.has(i.image))
      out.push({
        file: f.setup.files.taskBank,
        id: i.id,
        message: `Unknown image "${i.image}".`,
      });
  const file = f.setup.files.collectibles;
  const config = f.collectibles;
  if (!config || file === undefined) return;
  duplicates(
    file,
    config.sets.map((s) => s.id),
    "collectible set",
    out,
  );
  duplicates(
    file,
    collectiblesOf(config).map((i) => i.id),
    "collectible",
    out,
  );
  for (const c of collectiblesOf(config)) {
    space(plan, file, c.id, c.floorId, c.spaceId, out);
    if (!images.has(c.imageId))
      out.push({ file, id: c.id, message: `Unknown image "${c.imageId}".` });
    if (c.at && c.atPct)
      out.push({ file, id: c.id, message: 'Give only one of "at" and "atPct".' });
  }
}

type ClipCheck = (id: string, kind: AudioClip["kind"]) => void;

function checkMusic(layout: SoundLayout, plan: PlanIndex, file: string, clip: ClipCheck, out: Out) {
  const floors = layout.music?.floors ?? [];
  duplicates(
    file,
    floors.map((x) => x.floorId),
    "floor",
    out,
  );
  for (const x of floors) {
    if (!plan.floors.has(x.floorId))
      out.push({ file, id: x.floorId, message: `Unknown floor "${x.floorId}".` });
    clip(x.clipId, "music");
  }
  if (layout.music?.default !== undefined) clip(layout.music.default, "music");
}

function checkVoices(f: WorldFiles, layout: SoundLayout, file: string, clip: ClipCheck, out: Out) {
  for (const id of layout.greetings?.voices ?? []) clip(id, "voice");
  const people = new Set(f.peopleBank.people.map((p) => p.id));
  for (const p of layout.greetings?.people ?? []) {
    if (!people.has(p.personId))
      out.push({ file, id: p.personId, message: `Unknown person "${p.personId}".` });
    clip(p.clipId, "voice");
  }
}

function checkSounds(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const clips = f.audioBank?.clips ?? [];
  duplicates(
    f.setup.files.audioBank ?? "",
    clips.map((c) => c.id),
    "clip",
    out,
  );
  const layout = f.sounds;
  const file = f.setup.files.sounds;
  if (!layout || file === undefined) return;
  if (layout.buildingId !== plan.buildingId) {
    const message = "The sounds' building id differs from the plan's.";
    out.push({ file, id: layout.buildingId, message });
  }
  // A bank clip with a built-in id takes its place.
  const kinds = new Map([...BUILTIN_CLIPS, ...clips].map((c) => [c.id, c.kind]));
  const clip: ClipCheck = (id, kind) => {
    const found = kinds.get(id) ?? (RETIRED_VOICES.includes(id) ? "voice" : undefined);
    if (found === undefined) out.push({ file, id, message: `Unknown clip "${id}".` });
    else if (found !== kind)
      out.push({ file, id, message: `"${id}" is a ${found} clip; a ${kind} clip goes here.` });
  };
  checkMusic(layout, plan, file, clip, out);
  const effects = layout.effects ?? [];
  duplicates(
    file,
    effects.map((e) => e.cue),
    "cue",
    out,
  );
  for (const e of effects) for (const id of e.clipIds) clip(id, "effect");
  checkVoices(f, layout, file, clip, out);
}

/** A person's `voice` names a voice clip that suits their gender (SCR-1210). */
function checkPersonVoices(f: WorldFiles, out: Out): void {
  const own = f.audioBank?.clips ?? [];
  const clips = new Map<string, { kind: AudioClip["kind"]; gender?: Gender }>(
    [...BUILTIN_CLIPS, ...own].map((c) => [c.id, c]),
  );
  const file = f.setup.files.peopleBank;
  for (const p of f.peopleBank.people) {
    const { voice, gender } = p.person ?? {};
    if (voice === undefined || voice === RANDOM_VOICE) continue;
    if (RETIRED_VOICES.includes(voice) && !clips.has(voice)) continue;
    const clip = clips.get(voice);
    if (clip?.kind !== "voice")
      out.push({ file, id: p.id, message: `"${voice}" is not a voice clip.` });
    else if (!voiceSuits(clip.gender, gender))
      out.push({ file, id: p.id, message: `"${voice}" is not a ${String(gender)} voice.` });
  }
}

/**
 * Cross-file checks beyond JSON Schema (docs/spec/04-world-format.md, "Validation beyond
 * JSON Schema"): references, answer keys, Sudoku grids, pool sizes, deadlines and meeting pools.
 * World checks (footprints, approaches, reachability) are in {@link checkOffice}.
 */
export function checkWorld(
  f: WorldFiles,
  plan: PlanIndex,
  /** A Challenge may have no start computer (SCR-1671). */
  computerOptional = false,
): WorldProblem[] {
  const out: Out = [];
  checkSetup(f, plan, out);
  checkPeopleAndDialogue(f, out);
  checkSocialQuestions(f, out);
  checkTrivia(f, out);
  checkPuzzles(f, out);
  checkTasks(f, out);
  checkSchedule(f, out);
  checkLayout(f, plan, out, computerOptional);
  checkFinishes(f, plan, out);
  checkPictures(f, plan, out);
  checkSounds(f, plan, out);
  checkPersonVoices(f, out);
  checkCollectibles(f, plan, out);
  out.push(...checkEndings(f));
  return out;
}
