import { dayTime, routeCrosses } from "../../sim";
import { GreetingWatcher, PeerGreetings, inSameRoom } from "../../workweek";
import { EMOTES, type EmoteId, type Vec2 } from "../../core";
import { shownRooms } from "../discovery";
import { connectorStates, doorFrames } from "../access-map";
import { SessionTravel } from "./travel";

/** A walker's door opens this far ahead of them, and stays open this far behind (SCR-830). */
const WALKER_DOOR_AHEAD_M = 1.2;

const WALKER_DOOR_BEHIND_M = 0.9;

/** How often an NPC waves with a hello (SCR-2662). */
const WAVE_CHANCE = 0.5;

/** Coworkers walking, their greetings and emotes, and doors that open and lock. */
export abstract class SessionWalkers extends SessionTravel {
  /**
   * The player (`"player"`) or an NPC makes an emote (SCR-2660). An NPC who walks stops for it,
   * turned to the player when it is meant for them.
   */
  emote(who: string, id: EmoteId, toPlayer = true): void {
    this.renderer.emote(who, id);
    if (who === "player") return;
    const face = toPlayer ? this.sim.playerTransform().pos : undefined;
    this.options.scene?.walkers.pause(who, face, EMOTES[id].seconds);
  }

  /** A door that opened for the player since the last look makes a sound; a walker's does not. */
  private hearDoors(floorId: string, open: ReadonlySet<string>): void {
    const before = this.heardDoors;
    this.heardDoors = { floorId, open };
    if (before?.floorId !== floorId) return;
    const opened = [...open].some(
      (id) => !before.open.has(id) && !this.sim.doors.isHeld(floorId, id),
    );
    if (opened) this.cue("door");
  }

  /**
   * Moves the walking NPCs on with the game clock (SCR-110). Without a clock (no day length)
   * nobody sets off.
   */
  protected stepWalkers(dt: number): void {
    const walkers = this.options.scene?.walkers;
    const len = this.options.dayLengthMinutes;
    if (!walkers || len === undefined || dt <= 0 || this.dayOver) return;
    const t = dayTime(this.sim.gameSeconds - this.dayStartSeconds, len, this.day);
    const player = this.sim.playerTransform();
    walkers.update(dt, this.day, t.minuteOfDay + t.second / 60, this.models, {
      floorId: player.floorId,
      position: player.pos,
    });
  }

  protected checkSightings(): void {
    const walkers = this.options.scene?.walkers;
    if (!walkers || !this.options.onSee || this.dayOver) return;
    const t = this.sim.playerTransform();
    const player = { floorId: t.floorId, roomId: this.sim.currentRoom()?.id, position: t.pos };
    const ids = inSameRoom(player, walkers.poses().values());
    if (ids.length > 0) this.options.onSee(ids);
  }

  /** NPCs who greet say hello when the player enters their cone or comes close (SCR-170). */
  protected checkGreetings(): void {
    const scene = this.options.scene;
    const onGreet = this.options.onGreet;
    if (!scene || !onGreet || scene.greeters.size === 0 || this.dayOver) return;
    this.greetings ??= new GreetingWatcher(scene.greeters);
    const t = this.sim.playerTransform();
    const player = { floorId: t.floorId, roomId: this.sim.currentRoom()?.id, position: t.pos };
    for (const id of this.greetings.update(this.day, player, scene.walkers.poses().values())) {
      this.peers?.hold(id, this.sim.gameSeconds);
      onGreet(id);
      if (this.waves.next() < WAVE_CHANCE) this.emote(id, "wave");
    }
  }

  /** NPCs who come to see each other say hello, in bubbles only (SCR-1111). */
  protected checkPeerGreetings(): void {
    const scene = this.options.scene;
    const onPeerGreet = this.options.onPeerGreet;
    if (!scene || !onPeerGreet || this.dayOver) return;
    this.peers ??= new PeerGreetings(scene.peers);
    const floorId = this.sim.model.floorId;
    const here = [...scene.walkers.poses().values()].filter((p) => p.floorId === floorId);
    const room = this.sim.currentRoom()?.id;
    for (const g of this.peers.update(this.day, this.sim.gameSeconds, here)) {
      // Heard only in the player's own room (SCR-1211).
      const near = here.find((p) => p.id === g.from)?.roomId === room;
      onPeerGreet(g.from, g.text, near);
      if (this.waves.next() < WAVE_CHANCE) this.emote(g.from, "wave", false);
    }
  }

  /**
   * Doors a walker is passing through on the current floor: drawn open, but they reveal nothing
   * (only the player's own doors explore rooms, SCR-110).
   */
  private walkerDoors(): string[] {
    const walkers = this.options.scene?.walkers;
    if (!walkers) return [];
    const model = this.sim.model;
    const out: string[] = [];
    const near = [...walkers.poses().values()].filter(
      (p) => p.walker && p.moving && p.floorId === model.floorId,
    );
    if (near.length === 0) return out;
    for (const d of model.geometry.doors) {
      const through = near.some((p) => {
        const behind: Vec2 = [
          p.position[0] - Math.cos(p.facing) * WALKER_DOOR_BEHIND_M,
          p.position[1] - Math.sin(p.facing) * WALKER_DOOR_BEHIND_M,
        ];
        return (
          routeCrosses(d, p.position, walkers.route(p.id), WALKER_DOOR_AHEAD_M) ||
          routeCrosses(d, p.position, [behind], WALKER_DOOR_BEHIND_M)
        );
      });
      if (through) out.push(d.door.id);
    }
    return out;
  }

  /**
   * Sends open doors and hidden rooms to the renderer when they change (SCR-031). A closed room's
   * contents stay hidden unless the player is in it or one of its doors is open.
   */
  protected syncDoors(): void {
    const model = this.sim.model;
    const room = this.sim.currentRoom()?.id;
    const walking = this.walkerDoors();
    const key = `${model.floorId}#${this.sim.doors.revision}#${room ?? ""}#${this.floorLoads}#${walking.join(",")}`;
    if (key === this.doorKey) return;
    this.doorKey = key;
    const open = this.sim.doors.openOn(model.floorId);
    this.hearDoors(model.floorId, open);
    this.renderer.setOpenDoors(walking.length > 0 ? new Set([...open, ...walking]) : open);
    const shown = shownRooms(model, open, room);
    // A door left open far away shows its room, but only coming near it explores it (SCR-204).
    this.discovery.discover(
      model.floorId,
      shownRooms(model, this.sim.doors.metOn(model.floorId), room),
    );
    this.renderer.setHiddenRooms(
      new Set(
        model.geometry.slabs.filter((s) => s.enclosed && !shown.has(s.roomId)).map((s) => s.roomId),
      ),
    );
  }

  /** Shows the locks and the stairs the player knows about on their doors and icons. */
  protected syncLocks(): void {
    const { access } = this.options;
    const model = this.sim.model;
    const key = `${String(this.floorLoads)}#${String(this.discovery.revision)}#${String(access?.revision ?? 0)}#${String(access?.exitsOpen)}`;
    if (key === this.lockKey) return;
    this.lockKey = key;
    this.renderer.setDoorFrames(doorFrames(this.discovery, access, model));
    this.renderer.setConnectorStates(connectorStates(this.discovery, access, this.spec, model));
  }
}
