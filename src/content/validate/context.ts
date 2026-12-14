import type { ContentPack } from "../schema";

/** Kinds of referenceable pack objects. */
export type RefKind =
  | "source"
  | "npc"
  | "dialogue"
  | "chain"
  | "quest"
  | "email"
  | "challenge"
  | "rubric"
  | "training"
  | "skill"
  | "item"
  | "talkingPoint";

/** One validation finding. `where` names the object, e.g. "quest q-review-1.objectives[0]". */
export interface ValidationIssue {
  readonly severity: "error" | "warning";
  readonly where: string;
  readonly message: string;
}

/** Collections, their kind and required ID prefix (doc 13 §2). */
export const COLLECTIONS = [
  ["sources", "source", "src-"],
  ["npcs", "npc", "npc-"],
  ["dialogues", "dialogue", "dlg-"],
  ["chains", "chain", "chain-"],
  ["quests", "quest", "q-"],
  ["emails", "email", "mail-"],
  ["challenges", "challenge", "ch-"],
  ["rubrics", "rubric", "rb-"],
  ["trainings", "training", "tr-"],
  ["skills", "skill", "sk-"],
  ["items", "item", "it-"],
  ["talkingPoints", "talkingPoint", "tp-"],
] as const;

/** Shared state of one validation run: the pack, ID indexes, findings and granted references. */
export class ValidationContext {
  readonly issues: ValidationIssue[] = [];
  private readonly seen = new Set<string>();
  private readonly index = new Map<RefKind, Map<string, unknown>>();
  /** IDs that some effect or quest link can grant/start/send (for warnings 2 and "never started"). */
  readonly granted = { talkingPoint: new Set<string>(), quest: new Set<string>(), email: new Set<string>() };

  constructor(readonly pack: ContentPack) {
    for (const [collection, kind] of COLLECTIONS) {
      const map = new Map<string, unknown>();
      for (const item of pack[collection]) {
        if (!map.has(item.id)) map.set(item.id, item);
      }
      this.index.set(kind, map);
    }
  }

  /** Records an error (identical findings are kept once). */
  error(where: string, message: string): void {
    this.add({ severity: "error", where, message });
  }

  /** Records a warning (identical findings are kept once). */
  warn(where: string, message: string): void {
    this.add({ severity: "warning", where, message });
  }

  private add(issue: ValidationIssue): void {
    const key = `${issue.severity}|${issue.where}|${issue.message}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.issues.push(issue);
  }

  /** True when an object of `kind` with this ID exists. */
  has(kind: RefKind, id: string): boolean {
    return this.index.get(kind)?.has(id) ?? false;
  }

  /** Records an error unless `id` names an existing object of `kind` (rule 2). */
  ref(id: string | undefined, kind: RefKind, where: string): void {
    if (id === undefined || !this.has(kind, id)) this.error(where, `unresolved ${kind} reference '${String(id)}'`);
  }

  /** Records an error unless the list cites at least one existing source (rule 10). */
  sources(refs: readonly string[] | undefined, where: string): void {
    if (!refs || refs.length === 0) {
      this.error(where, "sourceRefs required");
      return;
    }
    for (const s of refs) this.ref(s, "source", where);
  }
}
