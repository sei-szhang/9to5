import type { CodeRunnerPort } from "../../core";
import { contentPackSchema, type ContentPack } from "../schema";
import { balanceReport, type BalanceReport } from "./balance";
import { checkChallenges } from "./challenges";
import { ValidationContext, type ValidationIssue } from "./context";
import { checkDialogues } from "./dialogues";
import { checkEmails } from "./emails";
import { checkIds } from "./ids";
import {
  checkGrades,
  checkGrants,
  checkPresentations,
  checkRubrics,
  checkTalkingPoints,
  checkTrainings,
} from "./learning";
import { checkNpcs } from "./npcs";
import { checkQuests } from "./quests";
import { checkSkillsAndItems } from "./skills";

/** Options for {@link validatePack}. */
export interface ValidateOptions {
  /** Runs challenge solutions and snippets (rule 4). Without it, code checks are skipped. */
  readonly codeRunner?: CodeRunnerPort;
}

/** Validator output (doc 13 §13). The pack is accepted only when `errors` is empty. */
export interface ValidationResult {
  readonly pack: ContentPack | undefined;
  readonly errors: readonly ValidationIssue[];
  readonly warnings: readonly ValidationIssue[];
  readonly report: BalanceReport | undefined;
  readonly codeChecked: boolean;
}

/** Maximum structure problems reported. */
const MAX_SCHEMA_ISSUES = 50;

/**
 * Validates an untrusted content pack (FR-CNT-01). Equivalent to the reference
 * `tools/validate-content-pack.mjs`, plus the doc 13 rules it does not implement
 * (`closes` ancestors, `requires` cycles) and full nested strictness.
 */
export async function validatePack(data: unknown, options: ValidateOptions = {}): Promise<ValidationResult> {
  const parsed = contentPackSchema.safeParse(data);
  if (!parsed.success) {
    const errors = parsed.error.issues.slice(0, MAX_SCHEMA_ISSUES).map<ValidationIssue>((issue) => ({
      severity: "error",
      where: issue.path.length > 0 ? issue.path.join(".") : "pack",
      message: issue.message,
    }));
    return { pack: undefined, errors, warnings: [], report: undefined, codeChecked: false };
  }
  const ctx = new ValidationContext(parsed.data);
  checkIds(ctx);
  checkNpcs(ctx);
  checkDialogues(ctx);
  checkQuests(ctx);
  checkEmails(ctx);
  await checkChallenges(ctx, options.codeRunner);
  checkRubrics(ctx);
  checkTrainings(ctx);
  checkSkillsAndItems(ctx);
  checkTalkingPoints(ctx);
  checkPresentations(ctx);
  checkGrades(ctx);
  checkGrants(ctx);
  const report = balanceReport(ctx);
  return {
    pack: parsed.data,
    errors: ctx.issues.filter((i) => i.severity === "error"),
    warnings: ctx.issues.filter((i) => i.severity === "warning"),
    report,
    codeChecked: options.codeRunner !== undefined,
  };
}

/** Formats an issue like the reference validator ("where: message"). */
export function formatIssue(issue: ValidationIssue): string {
  return `${issue.where}: ${issue.message}`;
}
