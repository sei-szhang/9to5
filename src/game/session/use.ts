import { type Vec2 } from "../../core";
import { type ConnectorZone } from "../../world";
import { SPOT_USE_M } from "../workweek-scene";
import { SessionWalkers } from "./walkers";
import { type HudState } from "./types";

/** What the prompt names, and what a press on it does. */
interface HintTarget {
  readonly label: string;
  readonly run: () => void;
}

const HUD_INTERVAL_MS = 100;

/** The use prompt and floor checks. */
export abstract class SessionUse extends SessionWalkers {
  /** Implemented in the loop layer. */
  protected abstract atStation(p: Vec2): boolean;
  /** Implemented in the loop layer. */
  protected abstract hud(near: ConnectorZone | undefined): HudState;

  /**
   * What is usable from where the player stands: the prompt's text, and what a press on it does,
   * the same as a click on the object (SCR-1461).
   */
  protected hintTarget(near: ConnectorZone | undefined): HintTarget | undefined {
    const pos = this.sim.playerTransform().pos;
    const computer = this.computer;
    if (computer && this.atStation(pos)) {
      return {
        label: `Use the ${this.options.scene?.words?.name ?? "computer"}`,
        run: () => {
          this.turnTo(computer);
          this.options.onComputer?.();
        },
      };
    }
    const spot = this.spotNear(pos, SPOT_USE_M);
    if (spot) return { label: spot.label, run: () => void this.clickSpot(spot) };
    const pickup = this.pickupNear(pos, SPOT_USE_M);
    if (pickup) return { label: pickup.label, run: () => void this.clickPickup(pickup) };
    if (!near) return undefined;
    return {
      label: near.kind === "elevator" ? "Call the elevator" : `Take ${near.name}`,
      run: () => {
        this.route = undefined;
        this.queue.push({
          t: "MoveTo",
          tick: this.sim.tick,
          target: near.spot,
          interact: near.connectorId,
        });
      },
    };
  }

  /** A press on the prompt that names what is usable here. */
  useNearby(): void {
    const usable = this.hintTarget(this.sim.nearbyConnector());
    if (!usable) return;
    this.options.onManual?.();
    usable.run();
  }

  protected isBlocked(night: boolean): boolean {
    const waiting = this.sim.choice !== undefined && !this.choiceAnswered;
    return this.paused || document.hidden || waiting || night;
  }

  /** Runs the deferred world checks of a floor on its first visit (SCR-040). */
  protected checkFloorOnce(floorId: string): void {
    if (this.checkedFloors.has(floorId)) return;
    this.checkedFloors.add(floorId);
    const problems = this.options.scene?.checkFloor?.(floorId) ?? [];
    if (problems.length > 0) this.options.onNotice(`World problems: ${problems.join(" ")}`);
  }

  /** HUD updates every `HUD_INTERVAL_MS`, and every frame while the day turns over. */
  protected maybeHud(now: number, near: ConnectorZone | undefined, night: boolean): void {
    if (!night && now - this.lastHud < HUD_INTERVAL_MS) return;
    this.lastHud = now;
    this.options.onHud(this.hud(near));
  }
}
