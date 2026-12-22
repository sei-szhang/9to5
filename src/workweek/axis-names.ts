/**
 * The social capitals were once called by their long names, and files written then still load
 * (SCR-870): every reader of scenario JSON passes it through here first.
 */

const RENAMED: ReadonlyMap<string, string> = new Map([
  ["competence", "skill"],
  ["warmth", "vibe"],
  ["assertiveness", "power"],
  ["conventionality", "rules"],
]);

/** Fields whose value (or each item of it) names a social capital. */
const NAMING = new Set(["capital", "capitals", "axis"]);

const renamed = (name: string): string => RENAMED.get(name) ?? name;

function walk(value: unknown, naming: boolean): unknown {
  if (typeof value === "string") return naming ? renamed(value) : value;
  if (Array.isArray(value)) {
    const next = value.map((v: unknown) => walk(v, naming));
    return next.some((v, i) => v !== value[i]) ? next : value;
  }
  if (typeof value !== "object" || value === null) return value;
  let changed = false;
  const entries = Object.entries(value).map(([k, v]) => {
    const next = [renamed(k), walk(v, NAMING.has(k))] as const;
    changed ||= next[0] !== k || next[1] !== v;
    return next;
  });
  return changed ? Object.fromEntries(entries) : value;
}

/** `doc` with the old capital names replaced; `doc` itself when it has none. */
export function upgradeAxisNames<T>(doc: T): T {
  return walk(doc, false) as T;
}
