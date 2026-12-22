import type { Vec2 } from "../core";
import type { DialogueBank } from "./types";

/**
 * NPC greetings (round-3 item 35, SCR-170): a coworker flagged `greets` says hello once a day. A
 * walker greets when the player steps into their frontal cone; one standing still greets when the
 * player comes close. Pure: the session feeds in poses, the UI shows the line.
 */
export const GREETING_CONFIG = {
  /** A coworker who stands still greets the player this close (m, same room). */
  proximityM: 2.5,
  /** A walking coworker's frontal cone: half angle (radians) and range (m), same room. */
  coneHalfAngleRad: (35 * Math.PI) / 180,
  coneRangeM: 4,
} as const;

/** Where a coworker is and whether they are walking right now. */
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

/** True when the player is where this coworker would greet them now. */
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

  /** The coworkers who greet the player now (each at most once per `day`). */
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

/** The coworkers in the player's room now: the player has seen them (SCR-670). */
export function inSameRoom(player: GreetPlayer, poses: Iterable<GreeterPose>): string[] {
  if (player.roomId === undefined) return [];
  const out: string[] = [];
  for (const p of poses)
    if (p.floorId === player.floorId && p.roomId === player.roomId) out.push(p.id);
  return out;
}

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
            lines: pool.lines.map((line) =>
              line.text.includes(firstName)
                ? line
                : { ...line, text: `${firstName}! ${line.text}` },
            ),
          },
    ),
  };
}
