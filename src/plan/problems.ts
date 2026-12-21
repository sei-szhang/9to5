/** Severity of a floor-plan problem: errors block play, warnings do not. */
export type ProblemSeverity = "error" | "warning";

/** One validator finding, precise enough to paste back to the authoring AI (SCR-028). */
export interface PlanProblem {
  readonly severity: ProblemSeverity;
  /** Stable kebab-case code, e.g. `connection-space-mismatch`. */
  readonly code: string;
  /** Floor the problem is on, when it is on one. */
  readonly floorId?: string;
  /** Elements involved; the first is the one to fix. */
  readonly ids: readonly string[];
  /** What is wrong. */
  readonly message: string;
  /** How to fix it. */
  readonly hint: string;
}

/** One problem as a single line: `ERROR code f1/c12: message Fix: hint`. */
export function formatProblem(p: PlanProblem): string {
  const where = [p.floorId, p.ids.join(",")].filter((s) => s).join("/");
  return `${p.severity.toUpperCase()} ${p.code}${where ? ` ${where}` : ""}: ${p.message} Fix: ${p.hint}`;
}

/** The whole list as text to copy or export: a summary line, then errors before warnings. */
export function formatProblemList(problems: readonly PlanProblem[]): string {
  const errors = problems.filter((p) => p.severity === "error");
  const warnings = problems.filter((p) => p.severity === "warning");
  const head = `Blueprint spec check: ${errors.length} error(s), ${warnings.length} warning(s).`;
  return [head, ...[...errors, ...warnings].map(formatProblem)].join("\n");
}
