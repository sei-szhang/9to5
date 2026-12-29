/** The character of a live play session, as auto play moves it (docs/spec/autoplay.md). */
import type { Vec2 } from "../core";
import type { PlanStep, RoomRef, World, WorkWeekRun } from "../workweek";
import { entranceSpot, reachability } from "../workweek";
import { inRoom, roomAt } from "../world";
import type { AutoBody } from "./autopilot";
import { APPROACH_M, STATION_USE_M } from "./computer";
import type { GameSession } from "./session";
import type { Thing } from "./session/state";
import { SPOT_USE_M, type SessionScene, type Spot } from "./workweek-scene";

/** Where a step happens: the floor, the point to walk to, and how near is near enough. */
interface Target {
  readonly floorId: string;
  readonly walkTo: Vec2;
  readonly near: Vec2;
  readonly reach: number;
  /** What is walked up to; a room is only walked into. */
  readonly thing?: Thing;
}

const spotTarget = (s: Spot): Target => ({
  floorId: s.floorId,
  walkTo: s.approach,
  near: s.position,
  reach: SPOT_USE_M,
  thing: s,
});

function computerThing(session: GameSession, s: NonNullable<SessionScene["station"]>, at: Vec2) {
  const roomId = roomAt(session.floorModel(s.floorId), s.position)?.id;
  const thing = { floorId: s.floorId, position: s.position, approach: at };
  return roomId === undefined ? thing : { ...thing, roomId };
}

function target(session: GameSession, scene: SessionScene, step: PlanStep): Target | undefined {
  switch (step.kind) {
    case "computer": {
      const s = scene.station;
      if (!s) return undefined;
      const at = scene.spawn.position;
      const thing = computerThing(session, s, at);
      // A big object's approach can lie beyond reach of its middle: standing there counts.
      const far = Math.hypot(at[0] - s.position[0], at[1] - s.position[1]) > STATION_USE_M - 0.2;
      const near = far ? at : s.position;
      return {
        floorId: s.floorId,
        walkTo: at,
        near,
        reach: far ? APPROACH_M : STATION_USE_M,
        thing,
      };
    }
    case "npc": {
      const s = scene.spots.find((x) => x.id === step.npcId);
      return s && spotTarget(s);
    }
    case "object": {
      const s = scene.pickups.find((x) => x.id === step.placementId);
      return s && spotTarget(s);
    }
    case "room": {
      const room = session
        .floorModel(step.room.floorId)
        .rooms.find((r) => r.id === step.room.spaceId);
      const at = room?.interiorPoint;
      return at && { floorId: step.room.floorId, walkTo: at, near: at, reach: 0.5 };
    }
    default:
      return undefined;
  }
}

/** The session as an {@link AutoBody}; `wait` runs the clock on while there is nothing to do. */
export function sessionBody(
  session: GameSession,
  scene: SessionScene,
  world: World,
  run: WorkWeekRun,
  minute: () => number,
  wait: (minute: number) => void,
): AutoBody {
  const reach = reachability(world);
  const position = (): { floorId: string; pos: Vec2 } => session.sim.playerTransform();
  const distance = (step: PlanStep): number => {
    const t = target(session, scene, step);
    if (!t) return 0;
    const p = position();
    const away = Math.hypot(t.near[0] - p.pos[0], t.near[1] - p.pos[1]);
    return t.floorId === p.floorId ? away : 1000 + away;
  };
  return {
    context: () => ({
      reachable: reach(run),
      whereIs: (id): RoomRef | undefined => {
        const pose = scene.walkers.pose(id);
        return pose && { floorId: pose.floorId, spaceId: pose.roomId };
      },
      distance,
    }),
    minute,
    wait,
    at: (step) => {
      if (step.kind === "room") {
        const p = position();
        return (
          p.floorId === step.room.floorId && session.sim.currentRoom()?.id === step.room.spaceId
        );
      }
      const t = target(session, scene, step);
      if (!t) return true;
      const p = position();
      return (
        p.floorId === t.floorId &&
        Math.hypot(t.near[0] - p.pos[0], t.near[1] - p.pos[1]) <= t.reach &&
        inRoom(session.floorModel(t.floorId), p.pos, t.thing?.roomId)
      );
    },
    walk: (step) => {
      const t = target(session, scene, step);
      if (!t) return;
      // A walker stops for the player, as when the player talks to them.
      if (step.kind === "npc") session.pauseNpc(step.npcId);
      if (t.thing) session.walkUpTo(t.thing);
      else session.goTo(t.floorId, t.walkTo);
    },
    face: (step) => {
      // A room step is done by being in the room: there is nothing to look at.
      const t = step.kind === "room" ? undefined : target(session, scene, step);
      if (!t?.thing) return false;
      // Still coming to rest: the walk would turn the body back.
      return session.moving || session.facePoint(t.near);
    },
    walking: () => session.walking,
    skipTo: (to) => {
      session.advanceClockTo(to);
    },
    teleport: (id) => {
      const check = run.canTeleport(id);
      if (!check.ok) return;
      const spot = session.entranceSpot(check.meeting);
      if (!spot) return;
      run.teleport(id);
      session.teleportTo(spot);
    },
    stepOut: (entrance) => {
      const spot = entranceSpot(session.floorModel(entrance.floorId), entrance);
      if (spot) session.teleportTo(spot);
    },
  };
}
