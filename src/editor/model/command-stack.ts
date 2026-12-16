import { applyCommand, type Command } from "./commands";
import type { BuildingDraft } from "./draft";

/** Undo depth: doc 06 asks for at least 50 steps (FR-EDT-08). */
export const UNDO_LIMIT = 100;

interface Entry {
  readonly label: string;
  readonly command: Command;
  readonly inverse: Command;
}

/** Undo/redo over the draft (`CommandStack`, doc 06 §4). Holds no draft itself. */
export class CommandStack {
  private done: Entry[] = [];
  private undone: Entry[] = [];

  constructor(private readonly limit = UNDO_LIMIT) {}

  /** Applies a command and records it; clears the redo list. */
  execute(draft: BuildingDraft, command: Command, label = labelOf(command)): BuildingDraft {
    const r = applyCommand(draft, command);
    this.done.push({ label, command, inverse: r.inverse });
    if (this.done.length > this.limit) this.done.shift();
    this.undone = [];
    return r.draft;
  }

  /** Undoes the last command, or returns undefined when there is nothing to undo. */
  undo(draft: BuildingDraft): BuildingDraft | undefined {
    const entry = this.done.pop();
    if (!entry) return undefined;
    const r = applyCommand(draft, entry.inverse);
    this.undone.push({ label: entry.label, command: r.inverse, inverse: entry.inverse });
    return r.draft;
  }

  /** Redoes the last undone command, or returns undefined. */
  redo(draft: BuildingDraft): BuildingDraft | undefined {
    const entry = this.undone.pop();
    if (!entry) return undefined;
    const r = applyCommand(draft, entry.command);
    this.done.push({ label: entry.label, command: entry.command, inverse: r.inverse });
    return r.draft;
  }

  /** Label of the command {@link undo} would revert. */
  get undoLabel(): string | undefined {
    return this.done.at(-1)?.label;
  }

  /** Label of the command {@link redo} would apply. */
  get redoLabel(): string | undefined {
    return this.undone.at(-1)?.label;
  }

  /** Number of commands that can be undone. */
  get depth(): number {
    return this.done.length;
  }

  /** Forgets the history (after loading another building). */
  clear(): void {
    this.done = [];
    this.undone = [];
  }
}

/** Short description of a command for the undo button tooltip. */
export function labelOf(command: Command): string {
  switch (command.type) {
    case "batch":
      return command.label;
    case "insert":
      return `Add ${command.collection}`;
    case "remove":
      return `Delete ${command.collection}`;
    case "replace":
      return `Edit ${command.collection}`;
    case "floor":
      return "Edit floor";
    case "floors":
      return "Change floors";
    case "building":
      return "Edit building";
    case "connectors":
      return "Edit connectors";
    case "markers":
      return "Edit markers";
  }
}
