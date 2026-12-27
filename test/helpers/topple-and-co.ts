import { existsSync, readFileSync } from "node:fs";
import { loadPackage, type World, type TaskAttempt, type WorkWeekRun } from "../../src/workweek";
import { Playtest } from "./playtest";

const DIR = "content/story/topple-and-co/";
const cached = new Map<string, World>();

/**
 * Answers an NPC's next social question as a reader of the screen does: the answer whose gain or
 * loss is worth most on the person's own colors, if any is worth taking.
 */
export function answerSocial(run: WorkWeekRun, npcId: string): void {
  const colors = run.socialColors(npcId);
  const stakes = run.socialAnswerStakes(npcId) ?? [];
  const worth = (run.socialAnswerOdds(npcId) ?? []).map(
    (odds, i) => (stakes[i] ?? 0) * colors.reduce((n, a) => n + odds[a], 0),
  );
  const best = Math.max(...worth);
  // Nothing to win: backs out, which costs nothing but the question.
  if (best > 0) run.testSocial(npcId, worth.indexOf(best));
  else run.abandonSocial(npcId);
}

/** The bundled Topple & Co., loaded once per character. Treat the result as read-only. */
export function toppleAndCo(characterId = "juno"): World {
  const hit = cached.get(characterId);
  if (hit) return hit;
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "topple-and-co.world",
    {
      // A sound may be listed before its file is made.
      asset: (p) => (existsSync(DIR + p) ? new Uint8Array(readFileSync(DIR + p)) : undefined),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      characterId,
    },
  );
  if (!load.world || load.problems.length > 0) throw new Error(JSON.stringify(load.problems));
  cached.set(characterId, load.world);
  return load.world;
}

/** How a bot plays the week. */
export interface Plan {
  readonly character?: string;
  readonly seed?: number;
  /** The paths it follows. */
  readonly paths?: readonly ("make" | "dream" | "sell")[];
  /** Does the extras, talks and newsletters too. */
  readonly extras?: boolean;
  /** Talks to the Hosts and Experts it meets on Monday and Tuesday, for Thursday's goals. */
  readonly chats?: boolean;
  /** Tasks it gets wrong. */
  readonly wrong?: readonly string[];
  /** Which answer it gives in work talks and meetings: 0 bold, 1 middle, 2 careful. */
  readonly answer?: 0 | 1 | 2;
}

/** The fetch tasks: where to pick up and who or which room takes it. */
const FETCH: Readonly<Record<string, readonly [string, string]>> = {
  "morning-post": ["post-shelf", "bea"],
  "keys-for-otto": ["key-shelf", "otto"],
  "sample-upstairs": ["workshop-wobbert", "ines"],
  "first-wobbert": ["first-wobbert-case", "winifred"],
  "surprise-card": ["card-cabinet", "bea"],
  "star-of-the-show": ["workshop-wobbert", "f3-showroom"],
  "make-2": ["button-crate", "otto"],
  "dream-3": ["swatch-shelf", "ines"],
  "two-minutes-ahead": ["loading-shelf", "felix"],
  "good-pen": ["restroom-cabinet", "felix"],
  "draw-a-dragon": ["dragon-shelf", "rosa"],
  "the-first-box": ["box-shelf", "marcus"],
  "borrow-a-bear": ["bear-shelf", "ines"],
  "the-old-ledger": ["ledger-shelf", "felix"],
  "party-cake": ["party-cake", "f3-terrace"],
};
const PLACED: Readonly<Record<string, string>> = {
  "test-bench": "ottos-bench",
  "copier-jam": "print-copier",
  "make-3": "ottos-bench",
  "dream-2": "studio-table",
  "sell-3": "marcus-desk",
};

/** Plays Topple & Co. the way a person would: walks everywhere, reads mail at the desk. */
export class ToppleAndCoBot {
  readonly g: Playtest;
  /** What went wrong on the way: a door that stayed shut, an offer that was not there. */
  readonly trouble: string[] = [];
  /** When each day's work was finished, minutes since midnight. */
  readonly finished: number[] = [];

  constructor(readonly plan: Plan = {}) {
    this.g = new Playtest(toppleAndCo(plan.character), {
      seed: plan.seed ?? 7,
      dayLengthMinutes: 6,
    });
  }

  private has(path: "make" | "dream" | "sell"): boolean {
    return this.plan.paths?.includes(path) ?? false;
  }

  private expectTrue(ok: boolean, what: string): boolean {
    if (!ok)
      this.trouble.push(`${String(this.g.state().day)} ${this.g.state().clockLabel} ${what}`);
    return ok;
  }

  /** Waits for a time of day, if it is not past. */
  until(minute: number): void {
    const { day, minute: now } = this.g.state();
    if (now < minute) this.g.skipTo(day, minute);
  }

  /** Accepts tasks from the Inbox, at the desk. */
  mail(...tasks: string[]): void {
    this.expectTrue(this.g.walkToComputer(), "walk to the desk");
    const day = ["mon", "tue", "wed", "thu", "fri"][this.g.state().day] ?? "";
    for (const m of this.g.useComputer() ?? []) this.g.run.markRead(m.id);
    for (const t of tasks) this.expectTrue(!!this.g.accept(`${day}-${t}`), `accept ${t} by mail`);
  }

  /** Walks to an NPC and accepts the task they offer. */
  ask(person: string, task: string): void {
    if (!this.reach(person)) return;
    const offer = this.g.talkTo(`${person}-at-work`)?.offer;
    this.expectTrue(
      offer?.task.id === task && !!this.g.accept(offer.id),
      `${person} offers ${task}`,
    );
  }

  /** Accepts an errand from an NPC and runs it at once. */
  private errand(person: string, task: string): void {
    this.ask(person, task);
    this.play(task);
  }

  private reach(person: string): boolean {
    const id = `${person}-at-work`;
    for (let i = 0; i < 6 && !this.g.canTalkTo(id); i += 1) this.g.walkToNpc(id);
    return this.expectTrue(this.g.canTalkTo(id), `reach ${person}`);
  }

  private attempt(task: string): TaskAttempt | undefined {
    return this.g.tasks("active").find((a) => a.offer.task.id === task);
  }

  /** Does an accepted task from start to end. */
  play(task: string): void {
    const a = this.attempt(task);
    if (!a) {
      this.trouble.push(`${task} is not active`);
      return;
    }
    const right = !this.plan.wrong?.includes(task);
    const trip = FETCH[task];
    const place = PLACED[task];
    if (trip) {
      const [from, to] = trip;
      this.expectTrue(this.g.walkToPickup(from) && !!this.g.pickUp(from), `pick up ${from}`);
      if (to.startsWith("f3-")) this.expectTrue(this.g.walkToRoom("f3-floor", to), `enter ${to}`);
      else if (this.reach(to)) this.g.run.turnIn(`${to}-at-work`);
    } else {
      if (place)
        this.expectTrue(this.g.walkToPickup(place) && !!this.g.useObject(place), `use ${place}`);
      if (a.trivia) this.g.answerTrivia(a.id, right);
      else if (a.sudoku) this.g.playSudoku(a.id, right);
      else if (a.game) this.g.playGame(a.id, right);
      else if (this.reach("nell")) this.g.run.confirmTalk(a.id);
    }
    this.expectTrue(!this.attempt(task), `finish ${task}`);
  }

  /** The planned answer: the choices from the boldest (least likely to land) to the safest. */
  private pick(choices: readonly { id: string; reward: { percent: number } }[]): string {
    const sorted = [...choices].sort((a, b) => a.reward.percent - b.reward.percent);
    return sorted[this.plan.answer ?? 2]?.id ?? "";
  }

  /** Answers an NPC's work talk. */
  talk(person: string, choice?: string): void {
    if (!this.reach(person)) return;
    const id = `${person}-at-work`;
    const prompt = this.g.talkTo(id)?.prompt;
    const pick = choice ?? this.pick(prompt?.choices ?? []);
    this.expectTrue(!!this.g.run.answerPrompt(id, pick), `${person} has a work talk`);
  }

  /** Social talks with an NPC, up to three in the week, with the answer that suits them. */
  chat(person: string, times = 3): void {
    if (!this.reach(person)) return;
    this.g.talkTo(`${person}-at-work`);
    for (let i = 0; i < times; i += 1) {
      answerSocial(this.g.run, `${person}-at-work`);
    }
  }

  /** Accepts a meeting invitation (from the mail or an NPC). */
  invite(id: string): void {
    this.expectTrue(this.g.run.respondToInvitation(id, true), `accept ${id}`);
  }

  /** Walks into the meeting room, joins and plays every step. */
  meet(id: string): void {
    const m = this.g.run.meeting(id);
    if (!m) throw new Error(`no meeting ${id}`);
    this.expectTrue(this.g.walkToRoom(m.floorId, m.spaceId), `walk to ${id}`);
    this.until(Number(m.start.slice(0, 2)) * 60 + Number(m.start.slice(3)) + 1);
    if (!this.expectTrue(this.g.joinMeeting(), `join ${id}`)) return;
    for (let i = 0; i < 8; i += 1) {
      const view = this.g.run.meetingView(id);
      if (!view) break;
      if (view.step.kind === "prompt") {
        this.g.run.answerMeetingPrompt(id, this.pick(view.step.prompt.choices));
      } else this.g.finishMeetingStep(id);
      if (!this.g.run.nextMeetingStep(id)) break;
    }
    this.g.leaveMeeting(id);
  }

  private endDay(): boolean {
    this.finished.push(this.g.state().minute);
    this.g.endDay();
    return this.g.run.dayReport(this.g.state().day)?.passed ?? false;
  }

  /** Plays Monday to Friday; returns which days passed their objective. */
  week(): boolean[] {
    const passed: boolean[] = [];
    for (const day of ["monday", "tuesday", "wednesday", "thursday", "friday"] as const) {
      if (passed.length > 0) this.g.nextDay();
      passed.push(this[day]());
    }
    return passed;
  }

  monday(): boolean {
    const { extras } = this.plan;
    this.mail("house-rules", "hello-nell");
    this.play("house-rules");
    this.play("hello-nell");
    this.ask("nell", "morning-post");
    this.play("morning-post");
    if (this.plan.chats) for (const p of ["bea", "nell"]) this.chat(p);
    if (extras) {
      this.ask("bea", "tea-run");
      this.play("tea-run");
    }
    this.until(690);
    this.mail("launch-mail");
    this.play("launch-mail");
    if (extras) {
      this.ask("otto", "name-that-tool");
      this.play("name-that-tool");
      this.errand("sol", "two-minutes-ahead");
    }
    return this.endDay();
  }

  tuesday(): boolean {
    const { extras } = this.plan;
    this.mail("keys-for-otto", ...(extras ? ["times-tue"] : []));
    if (extras) this.play("times-tue");
    this.invite("tue-sample");
    if (extras) this.talk("gus", "reason");
    this.ask("otto", "test-bench");
    this.play("test-bench");
    if (this.plan.chats) for (const p of ["otto", "felix"]) this.chat(p);
    if (!extras && this.plan.wrong?.includes("test-bench")) this.until(720);
    this.play("keys-for-otto");
    if (extras) this.errand("felix", "good-pen");
    if (this.plan.paths?.length) {
      this.until(750);
      const steps = this.plan.paths.map((p) => `${p}-1`);
      this.mail(...steps);
      for (const s of steps) this.play(s);
    }
    this.meet("tue-sample");
    return this.endDay();
  }

  wednesday(): boolean {
    const { extras } = this.plan;
    this.mail("whos-who", "sample-upstairs", ...(extras ? ["times-wed"] : []));
    this.play("whos-who");
    if (extras) {
      this.play("times-wed");
      this.talk("nell");
    }
    this.play("sample-upstairs");
    this.expectTrue(this.g.run.respondToMeetingOffer("ines-at-work", true), "Ines invites");
    if (this.has("dream")) {
      this.ask("ines", "dream-2");
      this.play("dream-2");
    }
    this.meet("wed-huddle");
    if (this.has("sell")) {
      this.ask("marcus", "sell-2");
      this.play("sell-2");
    }
    if (this.has("make")) {
      this.ask("otto", "make-2");
      this.play("make-2");
    }
    if (extras) {
      this.ask("bea", "placemat");
      this.play("placemat");
      this.invite("wed-paint");
      this.meet("wed-paint");
      this.errand("rosa", "draw-a-dragon");
    }
    return this.endDay();
  }

  thursday(): boolean {
    const { extras } = this.plan;
    const steps = (this.plan.paths ?? []).map((p) => `${p}-3`);
    this.mail("copier-jam", ...steps, ...(extras ? ["times-thu", "borrow-a-bear"] : []));
    this.invite("thu-decision");
    if (extras) {
      this.play("times-thu");
      this.talk("bea");
    }
    if (this.has("make")) this.play("make-3");
    this.play("copier-jam");
    this.ask("hana", "count-wobbles");
    this.play("count-wobbles");
    if (this.has("sell")) this.play("sell-3");
    this.ask("winifred", "first-wobbert");
    this.play("first-wobbert");
    this.meet("thu-decision");
    if (this.has("dream")) this.play("dream-3");
    if (extras) {
      this.ask("dot", "surprise-card");
      this.play("surprise-card");
      this.errand("marcus", "the-first-box");
    }
    return this.endDay();
  }

  friday(): boolean {
    const { extras } = this.plan;
    this.mail(
      "launch-day-plan",
      "star-of-the-show",
      ...(extras ? ["times-fri", "party-cake"] : []),
    );
    this.invite("fri-launch");
    this.play("launch-day-plan");
    if (extras) {
      this.play("times-fri");
    }
    for (const [path, person] of [
      ["make", "otto"],
      ["dream", "ines"],
      ["sell", "marcus"],
    ] as const)
      if (this.has(path)) {
        this.ask(person, `${path}-4`);
        this.play(`${path}-4`);
      }
    if (extras) {
      for (const p of ["hana", "dot", "rosa"]) this.talk(p);
      this.play("borrow-a-bear");
      this.errand("felix", "the-old-ledger");
    }
    this.play("star-of-the-show");
    this.meet("fri-launch");
    if (extras) {
      this.play("party-cake");
      for (const p of ["winifred", "gus", "bea", "nell"]) this.talk(p);
    }
    return this.endDay();
  }
}
