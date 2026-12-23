import { Rng, seedFromString, type Vec2 } from "../core";
import { withPlayerName } from "./package";
import { greetingPoolsFor, type Person } from "./personality";
import type { DialogueBank } from "./types";

/**
 * NPC greetings (round-3 item 35, SCR-170): a colleague flagged `greets` says hello once a day. A
 * walker greets when the player steps into their frontal cone; one standing still greets when the
 * player comes close. Pure: the session feeds in poses, the UI shows the line.
 */
export const GREETING_CONFIG = {
  /** A colleague who stands still greets the player this close (m, same room). */
  proximityM: 2.5,
  /** A walking colleague's frontal cone: half angle (radians) and range (m), same room. */
  coneHalfAngleRad: (35 * Math.PI) / 180,
  coneRangeM: 4,
} as const;

/** Where a colleague is and whether they are walking right now. */
export interface GreeterPose {
  readonly id: string;
  readonly floorId: string;
  readonly roomId: string;
  readonly position: Vec2;
  /** Plan facing angle (radians). */
  readonly facing: number;
  /** True while they are walking (cone), false when they stand still (proximity). */
  readonly moving: boolean;
}

/** Where the player is. */
export interface GreetPlayer {
  readonly floorId: string;
  readonly roomId: string | undefined;
  readonly position: Vec2;
}

function wrap(a: number): number {
  let x = a;
  while (x > Math.PI) x -= 2 * Math.PI;
  while (x < -Math.PI) x += 2 * Math.PI;
  return x;
}

/** True when the player is where this colleague would greet them now. */
export function inGreetingRange(pose: GreeterPose, player: GreetPlayer): boolean {
  if (pose.floorId !== player.floorId || pose.roomId !== player.roomId) return false;
  const dx = player.position[0] - pose.position[0];
  const dz = player.position[1] - pose.position[1];
  const d = Math.hypot(dx, dz);
  if (!pose.moving) return d <= GREETING_CONFIG.proximityM;
  if (d > GREETING_CONFIG.coneRangeM) return false;
  if (d < 1e-9) return true;
  return Math.abs(wrap(Math.atan2(dz, dx) - pose.facing)) <= GREETING_CONFIG.coneHalfAngleRad;
}

/** Remembers who has greeted today and reports each new greeting once. */
export class GreetingWatcher {
  private readonly last = new Map<string, number>();

  constructor(private readonly greeters: ReadonlySet<string>) {}

  /** The colleagues who greet the player now (each at most once per `day`). */
  update(day: number, player: GreetPlayer, poses: Iterable<GreeterPose>): string[] {
    const out: string[] = [];
    for (const pose of poses) {
      if (!this.greeters.has(pose.id) || this.last.get(pose.id) === day) continue;
      if (!inGreetingRange(pose, player)) continue;
      this.last.set(pose.id, day);
      out.push(pose.id);
    }
    return out;
  }
}

/** The colleagues in the player's room now: the player has seen them (SCR-670). */
export function inSameRoom(player: GreetPlayer, poses: Iterable<GreeterPose>): string[] {
  if (player.roomId === undefined) return [];
  const out: string[] = [];
  for (const p of poses)
    if (p.floorId === player.floorId && p.roomId === player.roomId) out.push(p.id);
  return out;
}

const withName = (text: string, firstName: string): string =>
  text.includes(firstName) ? text : `${firstName}! ${text}`;

/**
 * Every greeting says the player's first name (SCR-852): a line that does not already hold it
 * starts with it.
 */
export function greetByName(bank: DialogueBank, firstName: string): DialogueBank {
  return {
    ...bank,
    linePools: bank.linePools.map((pool) =>
      pool.use !== "greeting"
        ? pool
        : {
            ...pool,
            lines: pool.lines.map((line) => ({
              ...line,
              text: withName(line.text, firstName),
            })),
          },
    ),
  };
}

/** Colleagues greeting each other (SCR-1111). Times are simulated seconds. */
export const PEER_GREETING = {
  /** How long a greeting keeps both of them from starting another: its bubble's time. */
  busyS: 6,
  /** The same two do not greet again for this long: one game hour at a 6-minute day. */
  pairCooldownS: 45,
} as const;

/** What colleagues need to greet each other. */
export interface PeerVoices {
  /** The dialogue bank as written, `{first}` and the other names not filled in. */
  readonly bank: DialogueBank;
  /** Who each colleague is, by placement id. */
  readonly people: ReadonlyMap<string, Person>;
  readonly seed: number;
}

/** One colleague's hello to another. */
export interface PeerGreeting {
  readonly from: string;
  readonly to: string;
  readonly text: string;
}

/**
 * A colleague who is not in a greeting and comes to see another one says hello to them, by first
 * name. "Sees" is the rule for greeting the player ({@link inGreetingRange}).
 */
export class PeerGreetings {
  private day = -1;
  private readonly inSight = new Set<string>();
  private readonly busyUntil = new Map<string, number>();
  private readonly pairAgain = new Map<string, number>();
  private said = 0;

  constructor(private readonly voices: PeerVoices) {}

  /** `id` is greeting someone else (the player) from `now` on. */
  hold(id: string, now: number): void {
    this.busyUntil.set(id, now + PEER_GREETING.busyS);
  }

  update(day: number, now: number, poses: readonly GreeterPose[]): PeerGreeting[] {
    if (day !== this.day) {
      this.day = day;
      this.inSight.clear();
      this.busyUntil.clear();
      this.pairAgain.clear();
    }
    const out: PeerGreeting[] = [];
    for (const from of poses)
      for (const to of poses) {
        if (from === to) continue;
        const key = `${from.id}>${to.id}`;
        if (!inGreetingRange(from, to)) {
          this.inSight.delete(key);
          continue;
        }
        // Only coming into sight starts a greeting: neighbors do not keep saying hello.
        if (this.inSight.has(key)) continue;
        this.inSight.add(key);
        const pair = [from.id, to.id].sort().join("+");
        if (now < (this.pairAgain.get(pair) ?? 0)) continue;
        if (now < (this.busyUntil.get(from.id) ?? 0)) continue;
        const text = this.line(from.id, to.id);
        if (text === undefined) continue;
        // The one greeted is taken up with it too, so two bubbles never answer each other.
        this.hold(from.id, now);
        this.hold(to.id, now);
        this.pairAgain.set(pair, now + PEER_GREETING.pairCooldownS);
        out.push({ from: from.id, to: to.id, text });
      }
    return out;
  }

  /** A line of `from`'s greeting pools, to `to`. Lines of one day are hints for the player. */
  private line(from: string, to: string): string | undefined {
    const target = this.voices.people.get(to);
    const lines = greetingPoolsFor(this.voices.bank, this.voices.people.get(from))
      .flatMap((p) => p.lines)
      .filter((l) => !l.days);
    if (!target || lines.length === 0) return undefined;
    this.said += 1;
    const rng = new Rng(seedFromString([this.voices.seed, "peer", from, this.said].join("/")));
    const line = lines[rng.int(0, lines.length - 1)];
    if (!line) return undefined;
    const [firstName = target.name, ...rest] = target.name.split(" ");
    const who = { name: target.name, firstName, lastName: rest.join(" ") };
    return withName(withPlayerName(line.text, who), firstName);
  }
}
