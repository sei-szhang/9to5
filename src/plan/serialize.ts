import type { Blueprint } from "./schema";

const round = (_key: string, value: unknown): unknown =>
  typeof value === "number" && !Number.isInteger(value) ? Math.round(value * 1000) / 1000 : value;

/** A two-number array spread over lines by `JSON.stringify`; kept on one line. */
const POINT = /\[\s*(-?[\d.e+-]+),\s*(-?[\d.e+-]+)\s*\]/g;

/**
 * Serializes a parsed plan with stable key order (schema order) and numbers rounded to mm, so an
 * unchanged export reproduces its input and an edit shows as a small diff (SCR-028).
 */
export function serializeBlueprint(plan: Blueprint): string {
  const text = JSON.stringify(plan, round, 2).replace(POINT, "[$1, $2]");
  return `${text}\n`;
}
