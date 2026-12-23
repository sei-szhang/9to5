/**
 * Headless playtest harness: plays a Work Week scenario without rendering, the way a person would.
 *
 * It drives the real `Simulation` (movement, collision, doors, stairs, elevators), the real
 * `WorkWeekRun` (mail, offers, tasks, coworkers) and the real `Discovery`, with the same reach
 * rules and notifications as the Play screen. It never touches the DOM or WebGL. Everything is
 * deterministic for a seed. See docs/engineering/playtest-harness.md for how to add a scenario test.
 */
import { findLevel, rulesOf, type SudokuPuzzle } from "../../src/workweek";
import { EventBus, type CoreEvents, type Vec2 } from "../../src/core";
import { STATION_USE_M } from "../../src/game/computer";
import { accessMarkers, encounterAccess } from "../../src/game/access-map";
import { Discovery, shownRooms, type MapMarker } from "../../src/game/discovery";
import { nextLeg } from "../../src/game/floor-map";
import { FirstPersonView, type FirstPersonInput } from "../../src/game/first-person";
import {
  sessionScene,
  SPOT_USE_M,
  type SessionScene,
  type Spot,
} from "../../src/game/workweek-scene";
import {
  CommandQueue,
  createSimulation,
  dayTime,
  DAY_GAME_MINUTES,
  DAY_START_MINUTE,
  type Simulation,
} from "../../src/sim";
import { FloorModelCache } from "../../src/world";
import {
  accessNames,
  checkInNotice,
  GreetingWatcher,
  PeerGreetings,
  type PeerGreeting,
  inSameRoom,
  itemMarks,
  WorkWeekRun,
  type CoworkerPose,
  type CoworkerView,
  type InboxMessage,
  type Scenario,
  type TaskAttempt,
} from "../../src/workweek";
import { EventLog } from "../../src/game/events";
import { recordInteraction } from "../../src/game/interactions";
import { countAiReply, daySave, finishDay } from "../../src/game/day-end";
import type { PlayProgress } from "../../src/game/PlayScreen";
import { isLastDay, RunStats, scorecardRows, type ScoreRow } from "../../src/game/run-stats";
import { applySave, type RunSave } from "../../src/game/Scorecard";
import {
  epicNotice,
  openedNotice,
  rewardNotice,
  talkNotice,
  meetingAnswerNotice,
  socialAwardNotice,
  meetingDoneNotice,
  unlockNotice,
  coworkerBadges,
} from "../../src/game/WorkWeekLayer";
import {
  goalIds,
  goalMarkers,
  mapSources,
  type MapCommand,
  type MapSources,
} from "../../src/game/map-info";
import {
  applyPerks,
  restoreWorld,
  talkReachM,
  treasureMarkers,
  useTeleportCommand,
} from "../../src/game/perks-in-play";
import { teleportToMeeting } from "../../src/game/meeting-teleport";
import {
  entranceSpot,
  MeetingRoomWatcher,
  minutesOf,
  startingNotice,
  type CalendarEntry,
  type RoomEntrance,
} from "../../src/workweek";

/** Ticks one `walk` may take before it gives up (about 3 game minutes at 30 Hz). */
const MAX_WALK_TICKS = 30 * 180;
/** Distance (m) at which a walk counts as arrived. */
const ARRIVE_M = 0.6;

/** A notification the Play screen would show. */
export interface Notification {
  readonly kind: "mail" | "reward" | "info";
  readonly text: string;
  readonly day: number;
  readonly minute: number;
}

/** Options of {@link Playtest}. */
export interface PlaytestOptions {
  readonly seed?: number;
  /** Real minutes per workday; only sets how fast `wait` moves the game clock. Default 8. */
  readonly dayLengthMinutes?: number;
  /** Where day ends are kept, as Play's progress storage (scores). */
  readonly progress?: PlayProgress;
}

/** A readable snapshot of the whole game for assertions. */
export interface PlaytestState {
  readonly floorId: string;
  readonly roomId: string | undefined;
  readonly position: Vec2;
  readonly day: number;
  readonly minute: number;
  readonly clockLabel: string;
  readonly unreadMail: number;
  readonly discoveredRooms: readonly string[];
  readonly activeTasks: readonly string[];
  readonly completedTasks: readonly string[];
  readonly reputation: number;
  readonly openDoors: readonly string[];
}

/** One playthrough of a scenario. Create a fresh one per test. */
export class Playtest {
  readonly sim: Simulation;
  readonly run: WorkWeekRun;
  readonly scene: SessionScene;
  readonly discovery = new Discovery();
  /** The scorecard counters and the NPC interaction log, as the Play screen keeps them. */
  readonly stats = new RunStats();
  readonly notifications: Notification[] = [];
  /** The mornings saved at day ends, in order (none for a day not passed). */
  readonly saves: RunSave[] = [];
  /** Every short message of the simulation so far ("Can't go there.", a locked door's text). */
  readonly notices: string[] = [];
  /** The Events tab's history: every notification, stamped with the game time. */
  readonly events = new EventLog(() => this.day * 1440 + this.minute);
  /** Every greeting so far, in order: who, on which day, and the line shown (SCR-170). */
  readonly greetings: { readonly id: string; readonly day: number; readonly text: string }[] = [];
  private readonly greetWatcher: GreetingWatcher;
  /** What coworkers said to each other (SCR-1111). */
  readonly peerGreetings: (PeerGreeting & { readonly day: number; readonly at: number })[] = [];
  private readonly peers: PeerGreetings;
  private readonly queue = new CommandQueue();
  readonly models: FloorModelCache;
  private readonly dayLengthMinutes: number;
  private readonly progress: PlayProgress | undefined;
  /** True from 17:00 until the next day starts: the scorecard is up and the game holds. */
  dayOver = false;
  private day = 0;
  private dayStartSeconds = 0;
  /** Minutes since midnight. */
  minute = DAY_START_MINUTE;

  constructor(
    readonly scenario: Scenario,
    options: PlaytestOptions = {},
  ) {
    const seed = options.seed ?? 7;
    this.dayLengthMinutes = options.dayLengthMinutes ?? 8;
    this.progress = options.progress;
    const scene = sessionScene(scenario, seed, new Map());
    if (!scene) throw new Error("The scenario has no start computer.");
    this.scene = scene;
    this.greetWatcher = new GreetingWatcher(scene.greeters);
    this.peers = new PeerGreetings(scene.peers);
    this.models = new FloorModelCache(scenario.world.spec);
    const labels = new Map<string, string>();
    for (const f of scenario.plan.floors)
      for (const sp of f.spaces) labels.set(`${f.id}/${sp.id}`, sp.label ?? sp.name);
    this.run = new WorkWeekRun(
      scenario.files,
      seed,
      labels,
      scenario.variant?.helpCooldownHours,
      accessNames(scenario.plan),
      scenario.variant,
      scenario.rooms,
    );
    this.sim = createSimulation(scenario.world.spec, this.models, {
      seed,
      spawn: scene.spawn,
      events: new EventBus<CoreEvents>(),
      access: this.run.access,
    });
    const world = { sim: this.sim, discovery: this.discovery, access: this.run.access };
    applyPerks({ ...world, spec: scenario.world.spec }, this.run);
    this.run.onCheckIn((report) => {
      this.notify("info", checkInNotice(report));
    });
    this.run.onUnlocked((u) => {
      this.notify("reward", unlockNotice(u));
    });
    this.run.onMeetingAnswer((change) => {
      if (change !== 0) this.notify("reward", meetingAnswerNotice(change));
    });
    this.run.onMeetingDone((d) => {
      this.notify("reward", meetingDoneNotice(d));
    });
    this.run.onSocialAward((a) => {
      const text = socialAwardNotice(this.run, a);
      if (text) this.notify("reward", text);
    });
    this.run.onTalkDone((t) => {
      this.notify("reward", talkNotice(t));
    });
    this.run.onTaskOpened((t) => {
      this.notify("reward", openedNotice(t, this.run.whereToGet(t)));
    });
    this.run.onEpicCompleted((e) => {
      this.notify("reward", epicNotice(e));
    });
    this.run.onCompleted((a) => {
      this.notify("reward", rewardNotice(a));
    });
    this.run.onMeetingStatus(({ meeting: m, status }) => {
      const e = this.run.calendar(m.day).find((x) => x.meeting.id === m.id);
      if (status !== "starting" || !e) return;
      this.notify("mail", startingNotice(m.title, e.room ?? m.spaceId));
    });
    this.syncWorld();
    this.deliver();
  }

  // ---- Time -------------------------------------------------------------------------------

  /** Runs `n` fixed simulation steps (30 per second), keeping clock, mail and doors in step. */
  step(n = 1): void {
    for (let i = 0; i < n && !this.dayOver; i += 1) {
      this.sim.step(this.queue.drain(this.sim.tick));
      this.notices.push(...this.sim.notices.splice(0));
      this.stepWalkers();
      this.syncWorld();
      this.syncClock();
    }
  }

  /** Lets `gameMinutes` of game time pass while standing wherever the player is. */
  wait(gameMinutes: number): void {
    const realSeconds = (gameMinutes / 480) * this.dayLengthMinutes * 60;
    // One extra tick, so the clock (which rounds down to whole minutes) reaches the target.
    this.step(Math.ceil(realSeconds * this.sim.config.tickHz) + 1);
  }

  /** Jumps the clock to `minute` (minutes since midnight, 540 = 09:00) of `day` (0 = Monday). */
  skipTo(day: number, minute: number): void {
    if (day < this.day || (day === this.day && minute < this.currentMinute()))
      throw new Error("The clock only runs forward.");
    if (day > this.day) {
      // Day changes go through nextDay so the player is back at the start computer.
      while (this.day < day) this.nextDay();
    }
    // Move the day's origin so sim time and clock agree from here on.
    const len = this.dayLengthMinutes * 60;
    const into = ((minute - DAY_START_MINUTE) / 480) * len;
    this.dayStartSeconds = this.sim.gameSeconds - into;
    this.minute = minute;
    this.deliver();
  }

  /**
   * Plays out the rest of the day: the clock jumps to 16:59 and runs to 17:00, where the game
   * holds with the scorecard up and the day is saved as the Play screen saves it.
   */
  endDay(): void {
    if (this.minute < DAY_START_MINUTE + DAY_GAME_MINUTES - 1)
      this.skipTo(this.day, DAY_START_MINUTE + DAY_GAME_MINUTES - 1);
    if (!this.stepUntil(() => this.dayOver)) throw new Error("The day did not end.");
  }

  /** The scorecard's rows for the day on screen. */
  scorecard(): ScoreRow[] {
    return scorecardRows(this.stats, this.day, this.run);
  }

  /** Counts one AI reply, as chat does on the Play screen. */
  aiReply(): void {
    countAiReply(this.run, this.stats);
  }

  /** "Start <next day>": back at the start computer, next day at 09:00. */
  nextDay(): void {
    if (this.dayOver && isLastDay(this.day)) throw new Error("The week is over.");
    this.beginDay(this.day + 1);
  }

  /** Goes back to a morning of this run, as the Saves tab does. */
  resume(save: RunSave): void {
    applySave(save, this.run, this.stats);
    this.events.restore(save.logs.events);
    const world = { sim: this.sim, discovery: this.discovery, access: this.run.access };
    const spec = this.scenario.world.spec;
    restoreWorld({ ...world, spec }, save, this.scene.spawn.floorId, this.run);
    this.beginDay(save.day);
  }

  private beginDay(day: number): void {
    this.sim.respawn(this.scene.spawn);
    this.queue.drain(Number.MAX_SAFE_INTEGER);
    this.dayOver = false;
    this.day = day;
    this.stats.day = day;
    this.dayStartSeconds = this.sim.gameSeconds;
    this.minute = DAY_START_MINUTE;
    this.syncWorld();
    this.deliver();
  }

  /** Walking coworkers move on with the clock, as the session's `stepWalkers` does (SCR-110). */
  private stepWalkers(): void {
    const t = dayTime(this.sim.gameSeconds - this.dayStartSeconds, this.dayLengthMinutes, this.day);
    const p = this.sim.playerTransform();
    this.scene.walkers.update(
      1 / this.sim.config.tickHz,
      this.day,
      t.minuteOfDay + t.second / 60,
      this.models,
      { floorId: p.floorId, position: p.pos },
    );
    const room = this.sim.currentRoom()?.id;
    if (room !== undefined) this.run.enterRoom(p.floorId, room);
    const player = { floorId: p.floorId, roomId: room, position: p.pos };
    this.run.see(inSameRoom(player, this.scene.walkers.poses().values()));
    for (const id of this.greetWatcher.update(
      this.day,
      player,
      this.scene.walkers.poses().values(),
    )) {
      const text = this.run.greetingLine(id)?.text;
      this.peers.hold(id, this.sim.gameSeconds);
      if (text) this.greetings.push({ id, day: this.day, text });
    }
    const here = [...this.scene.walkers.poses().values()].filter((x) => x.floorId === p.floorId);
    for (const g of this.peers.update(this.day, this.sim.gameSeconds, here))
      this.peerGreetings.push({ ...g, day: this.day, at: this.sim.gameSeconds });
  }

  /** A coworker's live pose (room, position, facing, walking) and whether a talk holds them. */
  coworker(id: string): CoworkerPose & { readonly paused: boolean } {
    const pose = this.scene.walkers.pose(id);
    if (!pose) throw new Error(`No coworker ${id}`);
    return { ...pose, paused: this.scene.walkers.isPaused(id) };
  }

  private currentMinute(): number {
    return this.minute;
  }

  private syncClock(): void {
    const t = dayTime(this.sim.gameSeconds - this.dayStartSeconds, this.dayLengthMinutes, this.day);
    if (t.minuteOfDay !== this.minute) {
      this.minute = t.minuteOfDay;
      this.deliver();
    }
    if (t.ended) this.finish();
  }

  private finish(): void {
    this.dayOver = true;
    void finishDay(
      this.day,
      this.run,
      this.stats,
      (d) => {
        const logs = { events: [...this.events.entries], chat: [], ai: [] };
        const doors = this.sim.doors.kept();
        const save = daySave(d, this.run, this.stats, this.discovery.toJSON(), logs, doors);
        this.saves.push(save);
      },
      this.progress?.onDayEnd,
    );
  }

  private deliver(): void {
    const fresh = this.run.advance(this.day, this.minute);
    if (fresh.length > 0)
      this.notify("mail", `New mail: ${fresh.map((m) => m.subject).join(", ")}`);
    this.checkMeetingRoom();
  }

  private notify(kind: Notification["kind"], text: string): void {
    this.notifications.push({ kind, text, day: this.day, minute: this.minute });
    this.events.add(kind, text);
  }

  /** Exploration and doors, as the session's `syncDoors` does it. */
  private syncWorld(): void {
    const model = this.sim.model;
    if (this.discovery.visitFloor(model.floorId) && model.floorId !== this.scene.spawn.floorId) {
      const floor = this.scenario.world.spec.floors.find((f) => f.id === model.floorId);
      this.notify("info", `New floor map discovered: ${floor?.name ?? model.floorId}.`);
    }
    const open = this.sim.doors.metOn(model.floorId);
    this.discovery.discover(model.floorId, shownRooms(model, open, this.sim.currentRoom()?.id));
    encounterAccess(this.discovery, this.run.access, this.sim);
    this.checkMeetingRoom();
  }

  /** Where the goals of active tasks and meetings are, as the maps show them (SCR-1040). */
  taskGoals(): MapMarker[] {
    const ids = goalIds(coworkerBadges(this.run), itemMarks(this.run));
    return goalMarkers(ids, this.scene.markers, this.scene.goalRooms);
  }

  /** What the map's info popups read about a floor, as the Play screen's session does (SCR-230). */
  mapSources(floorId: string): MapSources {
    return mapSources({
      spec: this.scenario.world.spec,
      model: (id) => this.models.get(id),
      floorId,
      playerFloorId: this.floorId(),
      discovery: this.discovery,
      access: this.run.access,
      markers: [...this.scene.markers, ...treasureMarkers(this.run, this.lying())],
      perks: this.run,
      day: this.day,
      goals: this.taskGoals(),
      person: (id) => this.scene.decor.coworkers.find((c) => c.id === id),
    });
  }

  private lying(): readonly Spot[] {
    return this.scene.collectibles.filter((c) => !this.run.collected(c.id));
  }

  /** Presses a map popup's Teleport button; false when it does nothing. */
  teleportBy(command: MapCommand): boolean {
    const { teleport } = command;
    if (!teleport || command.disabled) return false;
    const spot = useTeleportCommand(
      { ...command, teleport },
      {
        perks: this.run,
        models: this.models,
        radius: this.sim.config.playerRadius,
        start: this.scene.spawn,
        facing: 0,
      },
    );
    if (!spot) return false;
    this.sim.respawn(spot);
    this.syncWorld();
    return true;
  }

  /** The padlocks the maps show on a floor: the locks the player came across (SCR-204). */
  lockMarkers(floorId: string): MapMarker[] {
    return accessMarkers(this.discovery, this.run.access, this.models.get(floorId));
  }

  // ---- Movement ---------------------------------------------------------------------------

  /** Where the player is. */
  position(): Vec2 {
    return this.sim.playerTransform().pos;
  }

  /** The floor the player is on. */
  floorId(): string {
    return this.sim.model.floorId;
  }

  /** Distance in meters from the player to `p`. */
  distanceTo(p: Vec2): number {
    const q = this.position();
    return Math.hypot(p[0] - q[0], p[1] - q[1]);
  }

  /**
   * Walks to a point on any floor, taking stairs and elevators on the way, as a click on the map
   * does. Returns true when the player ends up within reach of `target`.
   */
  walkTo(floorId: string, target: Vec2): boolean {
    for (let legs = 0; legs < 8 && this.floorId() !== floorId; legs += 1) {
      const locked = this.run.access.message(floorId);
      if (locked !== undefined) {
        this.notices.push(locked);
        return false;
      }
      const leg = nextLeg(
        this.scenario.world.spec,
        this.sim.model,
        this.position(),
        floorId,
        (id) => !this.run.access.isLocked(id),
      );
      if (!leg) return false;
      this.queue.push({
        t: "MoveTo",
        tick: this.sim.tick,
        target: leg.position,
        interact: leg.connectorId,
      });
      // The walk ends with a floor choice, on the other floor, or here (refused or no way).
      const walking = (): boolean =>
        this.sim.entities.path.has(this.sim.player) || this.sim.transition.phase !== "idle";
      if (!this.stepUntil(() => this.sim.choice !== undefined || !walking())) return false;
      if (this.sim.choice === undefined && this.floorId() !== leg.floorId) return false;
      if (this.sim.choice) {
        this.queue.push({
          t: "ChooseFloor",
          tick: this.sim.tick,
          connectorId: leg.connectorId,
          floorId: leg.floorId,
        });
        if (!this.stepUntil(() => this.floorId() === leg.floorId && this.idle())) return false;
      }
    }
    if (this.floorId() !== floorId) return false;
    this.queue.push({ t: "MoveTo", tick: this.sim.tick, target });
    this.stepUntil(() => !this.sim.entities.path.has(this.sim.player));
    return this.distanceTo(target) <= ARRIVE_M;
  }

  // ---- First person (SCR-049) -------------------------------------------------------------

  /** The first-person view, when on. */
  fp: FirstPersonView | undefined;

  /** Turns the first-person view on (facing where the body faces) or off, as the eye button does. */
  setFirstPerson(on: boolean): void {
    this.fp = on ? new FirstPersonView(this.sim.playerTransform().facing) : undefined;
  }

  /**
   * Holds first-person input (W/S = forward, Q/E = strafe, A/D = turn) for `seconds`, stepping the
   * view and the body each tick as the Play screen does, then lets go.
   */
  holdFirstPerson(input: Partial<FirstPersonInput>, seconds: number): void {
    const fp = this.fp;
    if (!fp) throw new Error("First person is off.");
    const full: FirstPersonInput = { forward: 0, strafe: 0, turn: 0, ...input };
    const dt = 1 / this.sim.config.tickHz;
    const steps = Math.round(seconds * this.sim.config.tickHz);
    for (let i = 0; i < steps; i += 1) {
      this.stepFirstPerson(full, dt);
      this.queue.push({ t: "MoveDir", tick: this.sim.tick, dir: fp.moveDir(full), hurry: true });
      this.step();
    }
    this.queue.push({ t: "MoveDir", tick: this.sim.tick, dir: [0, 0], hurry: true });
    this.step();
  }

  /** Updates the first-person view for one frame of `dt` seconds, as the Play screen does. */
  stepFirstPerson(input: FirstPersonInput, dt: number): void {
    const motion = this.sim.entities.motion.get(this.sim.player);
    const speed = motion ? Math.hypot(motion.vel[0], motion.vel[1]) : 0;
    this.fp?.update(dt, input, { moving: speed > 0.05, facing: this.sim.playerTransform().facing });
    if (this.fp && speed <= 0.05) this.sim.setPlayerFacing(this.fp.heading);
  }

  /** Starts a click-to-walk toward `target` on the current floor without waiting to arrive. */
  startWalk(target: Vec2): void {
    this.queue.push({ t: "MoveTo", tick: this.sim.tick, target });
  }

  /** Uses stairs or an elevator within reach, as a click on its badge does, and waits it out. */
  interact(connectorId: string): void {
    this.queue.push({ t: "Interact", tick: this.sim.tick, connectorId });
    this.step(2);
    if (this.sim.choice === undefined) this.stepUntil(() => this.idle());
  }

  /** Answers the open floor choice, as the floor picker's buttons do. */
  chooseFloor(floorId: string): void {
    const connectorId = this.sim.choice?.connectorId;
    if (connectorId === undefined) throw new Error("No floor choice is open.");
    this.queue.push({ t: "ChooseFloor", tick: this.sim.tick, connectorId, floorId });
    this.step(2);
    this.stepUntil(() => this.idle());
  }

  /** Walks into a room on any floor (to its interior point). */
  walkToRoom(floorId: string, roomId: string): boolean {
    const room = this.models.get(floorId).rooms.find((r) => r.id === roomId);
    if (!room?.interiorPoint) throw new Error(`No walkable room ${floorId}/${roomId}`);
    return this.walkTo(floorId, room.interiorPoint);
  }

  /** Walks up to the start computer. */
  walkToComputer(): boolean {
    const s = this.scene.station;
    return this.walkTo(s.floorId, this.scene.spawn.position);
  }

  /** Walks up to a coworker (their approach point). */
  walkToCoworker(id: string): boolean {
    const spot = this.spot(id);
    return this.walkTo(spot.floorId, spot.approach);
  }

  private idle(): boolean {
    return this.sim.transition.phase === "idle" && this.sim.choice === undefined;
  }

  /** Steps until `done()`; false when the walk takes too long. */
  private stepUntil(done: () => boolean): boolean {
    for (let i = 0; i < MAX_WALK_TICKS; i += 1) {
      this.step();
      if (done()) return true;
    }
    return false;
  }

  // ---- Interaction ------------------------------------------------------------------------

  private spot(id: string): Spot {
    const s = this.scene.spots.find((x) => x.id === id);
    if (!s) throw new Error(`No coworker ${id}`);
    return s;
  }

  /** True when the player is within talking reach of the coworker (on the same floor). */
  canTalkTo(id: string): boolean {
    const s = this.spot(id);
    const reach = talkReachM(this.run, SPOT_USE_M);
    return s.floorId === this.floorId() && this.distanceTo(s.position) <= reach;
  }

  /**
   * Talks to a coworker as the Play screen does on E or a click: only within reach. Returns what
   * the conversation panel would show, or undefined when too far away.
   */
  talkTo(id: string): CoworkerView | undefined {
    if (!this.canTalkTo(id)) return undefined;
    // A walker stops for a few seconds, turned toward the player (SCR-110).
    this.scene.walkers.pause(id, this.position());
    const c = this.scene.decor.coworkers.find((x) => x.id === id);
    this.stats.talkedTo(id);
    if (c) recordInteraction(this.stats, this.scenario, c, this.day * 1440 + this.minute);
    return this.run.view(id);
  }

  /**
   * Walks up to a pickup (a placement id named by an object binding). Furniture without its own
   * approach point is walked up to as far as it allows; true when the player can then use it.
   */
  walkToPickup(id: string): boolean {
    const spot = this.pickupSpot(id);
    this.walkTo(spot.floorId, spot.approach);
    return this.canUsePickup(spot);
  }

  private canUsePickup(s: Spot): boolean {
    return s.floorId === this.floorId() && this.distanceTo(s.position) <= SPOT_USE_M;
  }

  private pickupSpot(id: string): Spot {
    const s = this.scene.pickups.find((x) => x.id === id);
    if (!s) throw new Error(`No pickup ${id}`);
    return s;
  }

  /** Uses a pickup as a click would: only within reach. Returns the attempts that got their item. */
  pickUp(id: string): TaskAttempt[] | undefined {
    const s = this.pickupSpot(id);
    if (!this.canUsePickup(s)) return undefined;
    return this.run.pickUp(id);
  }

  /** Uses a task's place as a click would: only within reach. Returns what opens there. */
  /** Walks to a collectible and picks it up; undefined when it cannot be reached or is gone. */
  takeCollectible(id: string): ReturnType<WorkWeekRun["takeCollectible"]> {
    const spot = this.scene.collectibles.find((c) => c.id === id);
    if (!spot || this.run.collected(id)) return undefined;
    this.walkTo(spot.floorId, spot.approach);
    const p = this.sim.playerTransform();
    const d = Math.hypot(p.pos[0] - spot.position[0], p.pos[1] - spot.position[1]);
    return d <= SPOT_USE_M ? this.run.takeCollectible(id) : undefined;
  }

  useObject(id: string): ReturnType<WorkWeekRun["useObject"]> | undefined {
    const s = this.pickupSpot(id);
    if (!this.canUsePickup(s)) return undefined;
    return this.run.useObject(id);
  }

  /** "Leave now" in the computer's Leave Work app: the clock moves to 17:00 and the day ends (SCR-571). */
  leaveWork(): boolean {
    if (!this.canUseComputer() || !this.run.leaveForToday()) return false;
    const len = this.dayLengthMinutes * 60;
    this.dayStartSeconds = this.sim.gameSeconds - len;
    this.minute = DAY_START_MINUTE + DAY_GAME_MINUTES;
    if (!this.stepUntil(() => this.dayOver)) throw new Error("The day did not end.");
    return true;
  }

  /** True when the player is close enough to the start computer to use it. */
  canUseComputer(): boolean {
    const s = this.scene.station;
    return s.floorId === this.floorId() && this.distanceTo(s.position) <= STATION_USE_M;
  }

  /** Opens the start computer's Inbox: its messages, or undefined when out of reach. */
  useComputer(): readonly InboxMessage[] | undefined {
    return this.canUseComputer() ? this.run.inbox : undefined;
  }

  // ---- Playing tasks ----------------------------------------------------------------------

  /** Accepts an offer (from the Inbox or a coworker). Undefined when it cannot be accepted. */
  accept(offerId: string): TaskAttempt | undefined {
    return this.run.accept(offerId);
  }

  /** Answers every question of a trivia task, right or wrong; completes it. */
  answerTrivia(attemptId: string, correct = true): void {
    const q = this.run.attempts.get(attemptId)?.trivia?.questions ?? [];
    for (const question of q) {
      const wrong = question.choices.find((c) => c.id !== question.correctChoiceId);
      this.run.answer(
        attemptId,
        question.id,
        (correct ? question.correctChoiceId : wrong?.id) ?? question.correctChoiceId,
      );
    }
  }

  /** Fills in and submits the task's Sudoku (the right solution, or a broken board). */
  playSudoku(attemptId: string, solve = true): "solved" | "failed" | undefined {
    const sudoku = this.run.attempts.get(attemptId)?.sudoku;
    const level =
      sudoku &&
      (findLevel(this.scenario.files, sudoku.gameType, sudoku.puzzleId) as
        SudokuPuzzle | undefined);
    const solution = level?.solution;
    if (!solution) return undefined;
    this.run.setBoard(
      attemptId,
      solve ? solution : solution.map((row, r) => (r === 0 ? [...row].reverse() : row)),
    );
    return this.run.submitSudoku(attemptId);
  }

  /** Plays the task's minigame (SCR-500): the winning answer, or nothing at all. */
  playGame(attemptId: string, solve = true): "solved" | "failed" | "done" | undefined {
    const game = this.run.attempts.get(attemptId)?.game;
    if (!game) return undefined;
    const rules = rulesOf(game.gameType);
    const lose = game.gameType === "meeting-memory" ? 0 : [];
    return this.run.submitGame(attemptId, solve ? rules.solve(game.level) : lose);
  }

  // ---- Reading state ----------------------------------------------------------------------

  // ---- Calendar and meetings (SCR-140) ----------------------------------------------------

  /** The calendar as the Calendar window shows it: known meetings, one day or the whole week. */
  calendar(day?: number): CalendarEntry[] {
    return this.run.calendar(day);
  }

  /**
   * Uses the calendar teleport to a meeting room's door, as the Teleport button does. Returns
   * undefined when it worked, else the refusal text the player sees.
   */
  teleportToMeeting(meetingId: string): string | undefined {
    return teleportToMeeting(
      this.run,
      {
        entranceSpot: (e) => entranceSpot(this.models.get(e.floorId), e),
        teleportTo: (spot) => {
          this.sim.respawn(spot);
          this.queue.drain(Number.MAX_SAFE_INTEGER);
          this.syncWorld();
        },
      },
      meetingId,
    );
  }

  /** The meeting the Play screen would be offering to join (SCR-210), until answered. */
  joinPrompt: string | undefined;
  private readonly roomWatcher = new MeetingRoomWatcher();

  private checkMeetingRoom(): void {
    const room = this.sim.currentRoom()?.id;
    const id = this.roomWatcher.update(this.run.calendar(), this.sim.model.floorId, room);
    if (id !== undefined) this.joinPrompt = id;
  }

  /** "Join meeting" on the join dialog. */
  joinMeeting(): boolean {
    const id = this.joinPrompt;
    this.joinPrompt = undefined;
    return id !== undefined && this.run.joinMeeting(id);
  }

  /** "Not now": the player is put outside the meeting room's door. */
  declineMeeting(): void {
    const m = this.run.meeting(this.joinPrompt ?? "");
    this.joinPrompt = undefined;
    if (m) this.stepOut(m);
  }

  /** Completes the meeting step on screen: the right answers, or the last (safe) choice. */
  finishMeetingStep(meetingId: string): void {
    const v = this.run.meetingView(meetingId);
    if (!v) throw new Error("Not in the meeting.");
    if (v.step.kind === "prompt") {
      this.run.answerMeetingPrompt(meetingId, v.step.prompt.choices.at(-1)?.id ?? "");
      return;
    }
    if (v.step.attempt.trivia) this.answerTrivia(v.step.attempt.id);
    else if (v.step.attempt.game) this.playGame(v.step.attempt.id);
    else this.playSudoku(v.step.attempt.id);
  }

  /** Finishes or abandons the meeting: out of the room, and the clock at its end. */
  leaveMeeting(meetingId: string): void {
    const m = this.run.leaveMeeting(meetingId);
    if (!m) return;
    this.stepOut(m);
    this.skipTo(m.day, minutesOf(m.end));
  }

  private stepOut(entrance: RoomEntrance): void {
    const spot = entranceSpot(this.models.get(entrance.floorId), entrance);
    if (!spot) return;
    this.sim.respawn(spot);
    this.queue.drain(Number.MAX_SAFE_INTEGER);
    this.syncWorld();
  }

  /** The player's current room id, if any. */
  roomId(): string | undefined {
    return this.sim.currentRoom()?.id;
  }

  /** Attempts of tasks, newest last. */
  tasks(status?: TaskAttempt["status"]): TaskAttempt[] {
    return [...this.run.attempts.values()].filter(
      (a) => status === undefined || a.status === status,
    );
  }

  /** True once the room has been explored. */
  discovered(floorId: string, roomId: string): boolean {
    return this.discovery.has(floorId, roomId);
  }

  /** A plain snapshot for assertions. */
  state(): PlaytestState {
    const t = dayTime(this.sim.gameSeconds - this.dayStartSeconds, this.dayLengthMinutes, this.day);
    const open = this.sim.doors.openOn(this.floorId());
    return {
      floorId: this.floorId(),
      roomId: this.roomId(),
      position: this.position(),
      day: this.day,
      minute: this.minute,
      clockLabel: t.label,
      unreadMail: this.run.unread(),
      discoveredRooms: this.discovery.toJSON().rooms,
      activeTasks: this.tasks("active").map((a) => a.id),
      completedTasks: this.tasks("completed").map((a) => a.id),
      reputation: this.run.reputation,
      openDoors: [...open].sort(),
    };
  }
}
