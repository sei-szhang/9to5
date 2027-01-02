import { NETWORK_STEP, requirementsOf, type NetworkRequirement } from "../network";
import { RunPeople } from "./people";
import type { Networked } from "./types";

/** Networking with coworkers (SCR-2670). */
export abstract class RunNetwork extends RunPeople {
  /** Implemented in the run itself. */
  abstract get gainsOff(): boolean;

  /** Brings the people earlier runs networked with into this one. */
  loadNetworked(personIds: readonly string[]): void {
    for (const id of personIds) this.networked.add(id);
  }

  /** Calls `fn` for each person networked; returns the unsubscribe. */
  onNetworked(fn: (n: Networked) => void): () => void {
    this.networkedListeners.add(fn);
    return () => this.networkedListeners.delete(fn);
  }

  private networkPerson(npcId: string) {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return c && this.personOf(c).person;
  }

  /** Whether this NPC has been networked with, in this run or an earlier one. */
  isNetworked(npcId: string): boolean {
    const person = this.networkPerson(npcId);
    return person !== undefined && this.networked.has(person.id);
  }

  /**
   * What it takes to network with this NPC now; undefined when there is nothing to offer: a
   * Challenge, before social interaction starts, someone already networked or not networkable.
   */
  networkNeeds(npcId: string): readonly NetworkRequirement[] | undefined {
    if (this.challenge || !this.socialOpen || this.isNetworked(npcId)) return undefined;
    const person = this.networkPerson(npcId);
    if (!person?.network) return undefined;
    // A neutral person's needs stay low in every scenario.
    const step =
      this.socialColors(npcId).length === 0
        ? 0
        : (this.scenarioRules.networkStep ?? NETWORK_STEP[this.scenarioRules.difficulty ?? "easy"]);
    return requirementsOf(person.network.needs, this.social, step);
  }

  /**
   * Networks with this NPC and returns what they say; undefined when a need is not met. Auto play
   * sets no records, so not after it either.
   */
  network(npcId: string): string | undefined {
    const person = this.networkPerson(npcId);
    const needs = this.networkNeeds(npcId);
    if (!person?.network || !needs?.every((n) => n.met) || this.gainsOff) return undefined;
    this.networked.add(person.id);
    for (const fn of this.networkedListeners) fn({ personId: person.id, name: person.name });
    this.changed();
    return person.network.line;
  }
}
