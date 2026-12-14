import { CONTENT_VALIDATION } from "../../core";
import type { Dialogue, DialogueNode } from "../schema";
import type { ValidationContext } from "./context";
import { checkCondition, checkEffects } from "./vocabulary";

const NON_NPC_SPEAKERS = new Set(["player", "narrator"]);

/** Rule 3: dialogue graphs are well formed, fully reachable and always able to end. */
export function checkDialogues(ctx: ValidationContext): void {
  for (const d of ctx.pack.dialogues) checkDialogue(ctx, d);
}

function checkDialogue(ctx: ValidationContext, d: Dialogue): void {
  const w = `dialogue ${d.id}`;
  const nodes = d.nodes;
  if (!(d.start in nodes)) ctx.error(w, `start node '${d.start}' missing`);
  const edges = new Map<string, string[]>();
  for (const [nid, node] of Object.entries(nodes)) {
    const nexts = checkNode(ctx, node, `${w}.${nid}`);
    for (const x of nexts) if (!(x in nodes)) ctx.error(`${w}.${nid}`, `next '${x}' missing`);
    edges.set(
      nid,
      nexts.filter((x) => x in nodes),
    );
  }
  const reachable = reachableFrom(d.start, edges, nodes);
  for (const nid of Object.keys(nodes)) if (!reachable.has(nid)) ctx.error(`${w}.${nid}`, "unreachable node");
  const canEnd = nodesThatCanEnd(nodes, edges);
  for (const nid of Object.keys(nodes)) if (!canEnd.has(nid)) ctx.error(`${w}.${nid}`, "cannot reach an end node");
  if (d.sourceRefs) ctx.sources(d.sourceRefs, w);
}

/** Validates one node and returns the IDs it can continue to. */
function checkNode(ctx: ValidationContext, n: DialogueNode, nw: string): string[] {
  switch (n.type) {
    case "line":
      if (n.text.length > CONTENT_VALIDATION.maxLineChars) ctx.warn(nw, "line > 280 chars");
      if (!NON_NPC_SPEAKERS.has(n.speaker)) ctx.ref(n.speaker, "npc", nw);
      return [n.next];
    case "choice":
      if (n.options.length < CONTENT_VALIDATION.minChoiceOptions || n.options.length > CONTENT_VALIDATION.maxChoiceOptions) {
        ctx.error(nw, "choice needs 2–4 options");
      }
      n.options.forEach((o, i) => {
        checkEffects(ctx, o.effects, `${nw}.options[${i}].effects`);
        if (o.when) checkCondition(ctx, o.when, `${nw}.options[${i}].when`);
      });
      return n.options.map((o) => o.next);
    case "open":
      return checkOpenNode(ctx, n, nw);
    case "challenge":
      ctx.ref(n.challenge, "challenge", nw);
      checkEffects(ctx, n.onPass.effects, `${nw}.onPass`);
      checkEffects(ctx, n.onFail.effects, `${nw}.onFail`);
      return [n.onPass.next, n.onFail.next];
    case "effect":
      checkEffects(ctx, n.effects, `${nw}.effects`);
      return [n.next];
    case "end":
      return [];
  }
}

function checkOpenNode(ctx: ValidationContext, n: Extract<DialogueNode, { type: "open" }>, nw: string): string[] {
  ctx.ref(n.rubric, "rubric", nw);
  if (n.speaker !== "narrator") ctx.ref(n.speaker, "npc", nw);
  const mins = n.bands.map((b) => b.min);
  if (mins[0] !== 0) ctx.error(nw, "open bands must start at min 0");
  for (let i = 1; i < mins.length; i += 1) {
    if (!((mins[i] ?? 0) > (mins[i - 1] ?? 0))) ctx.error(nw, "band mins must increase");
  }
  n.bands.forEach((b, i) => {
    checkEffects(ctx, b.effects, `${nw}.bands[${i}].effects`);
  });
  const fallbackNexts = (n.fallbackChoices ?? []).flatMap((f) => (f.next === undefined ? [] : [f.next]));
  return [...n.bands.map((b) => b.next), ...fallbackNexts];
}

function reachableFrom(start: string, edges: Map<string, string[]>, nodes: Record<string, unknown>): Set<string> {
  const seen = new Set<string>();
  const stack = [start];
  while (stack.length > 0) {
    const x = stack.pop();
    if (x === undefined || seen.has(x) || !(x in nodes)) continue;
    seen.add(x);
    stack.push(...(edges.get(x) ?? []));
  }
  return seen;
}

function nodesThatCanEnd(nodes: Record<string, DialogueNode>, edges: Map<string, string[]>): Set<string> {
  const canEnd = new Set(
    Object.entries(nodes)
      .filter(([, n]) => n.type === "end")
      .map(([k]) => k),
  );
  let changed = true;
  while (changed) {
    changed = false;
    for (const [k, ns] of edges) {
      if (!canEnd.has(k) && ns.some((x) => canEnd.has(x))) {
        canEnd.add(k);
        changed = true;
      }
    }
  }
  return canEnd;
}
