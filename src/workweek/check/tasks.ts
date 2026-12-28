import { type TaskDefinition, type WorldFiles } from "../types";
import { GAME_TYPES, drawLevels, findLevel } from "../minigames";
import { duplicates, type Out } from "./shared";
import { puzzlePool, triviaPool } from "./dialogue";

/** Each minigame text names a known game, once (SCR-1053). */
export function checkMinigameText(f: WorldFiles, out: Out): void {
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
export function checkObjectTasks(f: WorldFiles, placements: Set<string>, out: Out): void {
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

/** A favor is a delivery back to the one who offers it, so it cannot fail (SCR-2250). */
function checkFavors(f: WorldFiles, out: Out): void {
  const file = f.setup.files.setup;
  const tasks = new Map(f.taskBank.tasks.map((t) => [t.id, t]));
  for (const c of f.setup.npcPlacements) {
    const keys = new Set(f.setup.personBindings.filter((b) => b.npcId === c.id).map((b) => b.key));
    for (const [field, id] of [
      ["favor", c.favor],
      ["favorLow", c.favorLow],
    ] as const) {
      if (id === undefined) continue;
      const add = (message: string): void => {
        out.push({ file, id: c.id, message });
      };
      const t = tasks.get(id);
      if (!t) add(`Unknown ${field} task "${id}".`);
      else if (t.activity.type !== "fetch" || !keys.has(t.activity.recipientKey))
        add(`The ${field} "${id}" must be a fetch task that ends with this person.`);
      else if (field === "favorLow" && !(t.reward.capital !== undefined && t.reward.capital < 0))
        add(`The favorLow "${id}" must take social capital: give reward.capital below 0.`);
      else if (field === "favor" && !t.reward.reputation && !((t.reward.capital ?? 0) > 0))
        add(`The favor "${id}" pays no Reputation and no capital.`);
    }
  }
}

/** Problems of the task bank. */
export function checkTasks(f: WorldFiles, out: Out): void {
  duplicates(
    f.setup.files.taskBank,
    f.taskBank.tasks.map((t) => t.id),
    "task",
    out,
  );
  for (const t of f.taskBank.tasks) checkTask(f, t, out);
  checkFavors(f, out);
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
  const prompts = new Set(f.questionBank.reputation.map((p) => p.id));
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
