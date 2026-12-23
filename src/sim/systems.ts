import type { Vec2 } from "../core";
import type { Command } from "./commands";
import type { PathFollower } from "./ecs";
import { connectorDistance } from "./interaction";
import type { SimSystem, Simulation } from "./simulation";

/** Default systems in doc 08 §2 order. Phase 2 inserts its own between Interaction and Animation. */
export function defaultSystems(): SimSystem[] {
  return [
    { name: "commands", run: commandSystem },
    { name: "movement", run: movementSystem },
    { name: "interaction", run: interactionSystem },
    { name: "floor-transition", run: transitionSystem },
    { name: "animation", run: animationSystem },
  ];
}

/** Applies the tick's commands. Input is ignored during a floor transition (doc 08 §6). */
function commandSystem(sim: Simulation): void {
  for (const c of sim.takeCommands()) {
    if (sim.transition.phase !== "idle") continue;
    applyCommand(sim, c);
  }
}

function applyCommand(sim: Simulation, c: Command): void {
  const e = sim.entities;
  const id = sim.player;
  switch (c.t) {
    case "MoveDir": {
      const intent = e.intent.get(id);
      if (!intent) return;
      const len = Math.hypot(c.dir[0], c.dir[1]);
      intent.moveDir = len > 1e-9 ? [c.dir[0] / len, c.dir[1] / len] : [0, 0];
      intent.hurry = c.hurry;
      if (len > 1e-9) e.path.delete(id); // keyboard cancels a click path
      return;
    }
    case "MoveTo":
      startPath(sim, c.target, c.interact);
      return;
    case "Interact": {
      const zone = c.connectorId
        ? sim.model.connectors.find((z) => z.connectorId === c.connectorId)
        : sim.nearbyConnector();
      const p = sim.playerTransform().pos;
      if (zone && connectorDistance(zone, p) <= zone.radius) sim.useConnector(zone.connectorId);
      return;
    }
    case "ChooseFloor":
      chooseFloor(sim, c.connectorId, c.floorId);
      return;
    case "CancelChoice":
      sim.choice = undefined;
      return;
  }
}

function chooseFloor(sim: Simulation, connectorId: string, floorId: string): void {
  if (sim.choice?.connectorId !== connectorId) return;
  if (!sim.choice.options.some((o) => o.floorId === floorId)) return;
  const locked = sim.options.access?.message(floorId);
  if (locked === undefined) {
    sim.startTransition(floorId, connectorId);
    return;
  }
  sim.choice = undefined;
  sim.notices.push(locked);
  sim.options.events?.emit("AccessRefused", { id: floorId });
}

function startPath(sim: Simulation, target: Vec2, interact: string | undefined): void {
  const from = sim.playerTransform().pos;
  const free = sim.nav.find(from, target);
  // With no way around, walk up to the locked door that is in the way and be told about it.
  const toLock = !free.ok && sim.nav !== sim.openNav;
  const found = toLock ? sim.openNav.find(from, target) : free;
  if (!found.ok) {
    sim.notices.push(
      found.error.message === "Can't go there." ? "Can't go there." : "Can't find a way there.",
    );
    return;
  }
  const intent = sim.entities.intent.get(sim.player);
  if (intent) intent.moveDir = [0, 0];
  const waypoints = found.value.waypoints.slice(1);
  sim.entities.path.set(sim.player, {
    waypoints: waypoints.length > 0 ? [...waypoints] : [found.value.target],
    index: 0,
    target: found.value.target,
    interact: toLock ? undefined : interact,
    toLock,
    stuck: 0,
    best: Infinity,
    repaths: 0,
  });
}

/** Intent or path → velocity (with acceleration) → collision move → facing (doc 08 §4). */
function movementSystem(sim: Simulation, dt: number): void {
  if (sim.transition.phase !== "idle") return;
  const e = sim.entities;
  const id = sim.player;
  const motion = e.motion.get(id);
  const intent = e.intent.get(id);
  const t = e.transform.get(id);
  const anim = e.animation.get(id);
  if (!motion || !intent || !t || !anim) return;
  const c = sim.config;
  const pace = id === sim.player ? sim.pace() : 1;
  const speed = (intent.hurry ? c.hurrySpeed : c.walkSpeed) * pace;
  const desired = desiredVelocity(sim, intent.moveDir, speed);
  const dv: Vec2 = [desired[0] - motion.vel[0], desired[1] - motion.vel[1]];
  const dvLen = Math.hypot(dv[0], dv[1]);
  const maxDv = c.accel * dt;
  const k = dvLen > maxDv ? maxDv / dvLen : 1;
  motion.vel = [motion.vel[0] + dv[0] * k, motion.vel[1] + dv[1] * k];
  const moved = sim.moveWithCollision([motion.vel[0] * dt, motion.vel[1] * dt]);
  if (moved.blockedX) motion.vel = [0, motion.vel[1]];
  if (moved.blockedZ) motion.vel = [motion.vel[0], 0];
  const v = Math.hypot(motion.vel[0], motion.vel[1]);
  if (v > 0.05)
    t.facing = turnToward(t.facing, Math.atan2(motion.vel[1], motion.vel[0]), c.turnRate * dt);
  anim.phase = (anim.phase + (moved.moved / c.strideM) * 2 * Math.PI) % (2 * Math.PI * 1000);
  anim.state = v < 0.1 ? "idle" : v > (c.walkSpeed + c.hurrySpeed) / 2 ? "hurry" : "walk";
  sim.trackRoom();
}

function desiredVelocity(sim: Simulation, moveDir: Vec2, speed: number): Vec2 {
  if (moveDir[0] !== 0 || moveDir[1] !== 0) return [moveDir[0] * speed, moveDir[1] * speed];
  const path = sim.entities.path.get(sim.player);
  if (!path) return [0, 0];
  return followPath(sim, path, speed);
}

/** Steers toward the current waypoint; slows for the final one; re-paths when stuck. */
function followPath(sim: Simulation, path: PathFollower, speed: number): Vec2 {
  const c = sim.config;
  const p = sim.playerTransform().pos;
  let w = path.waypoints[path.index];
  while (w && Math.hypot(w[0] - p[0], w[1] - p[1]) <= c.arrivalTolerance) {
    path.index += 1;
    path.best = Infinity;
    path.stuck = 0;
    w = path.waypoints[path.index];
  }
  if (!w) {
    sim.entities.path.delete(sim.player);
    if (path.interact) sim.useConnector(path.interact);
    return [0, 0];
  }
  const d = Math.hypot(w[0] - p[0], w[1] - p[1]);
  if (d < path.best - 0.01) {
    path.best = d;
    path.stuck = 0;
  } else if ((path.stuck += 1) > c.stuckTicks) {
    repath(sim, path);
    return [0, 0];
  }
  const last = path.index === path.waypoints.length - 1;
  const v = last ? Math.min(speed, Math.sqrt(2 * c.accel * 0.5 * d) + 0.2) : speed;
  return [((w[0] - p[0]) / d) * v, ((w[1] - p[1]) / d) * v];
}

function repath(sim: Simulation, path: PathFollower): void {
  const found = sim.nav.find(sim.playerTransform().pos, path.target);
  path.repaths += 1;
  if (!found.ok || found.value.waypoints.length < 2 || path.repaths > 3) {
    sim.entities.path.delete(sim.player);
    return;
  }
  path.waypoints = found.value.waypoints.slice(1);
  path.index = 0;
  path.stuck = 0;
  path.best = Infinity;
}

function turnToward(current: number, target: number, maxStep: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const step = Math.max(-maxStep, Math.min(maxStep, diff));
  return current + step;
}

/** Interaction ranges are checked on use; nothing to do per tick in Phase 1. */
function interactionSystem(): void {
  // Highlights are derived from Simulation.nearbyConnector() by the game each frame.
}

/** FadingOut → load floor → FadingIn → Idle (doc 08 §6). */
function transitionSystem(sim: Simulation, dt: number): void {
  const tr = sim.transition;
  if (tr.phase === "idle") return;
  const t = tr.t + dt;
  if (t < sim.config.fadeS) {
    sim.transition = { ...tr, t };
  } else if (tr.phase === "fading-out") {
    sim.arriveOnFloor(tr.to, tr.via);
    sim.transition = { phase: "fading-in", t: 0, to: tr.to, via: tr.via };
  } else {
    sim.transition = { phase: "idle" };
  }
}

/** Idle breathing needs no state; walking phase is advanced by movement. */
function animationSystem(sim: Simulation): void {
  const anim = sim.entities.animation.get(sim.player);
  if (anim && sim.transition.phase !== "idle") anim.state = "idle";
}
