#!/usr/bin/env node
// Reference validator for 9to5 content packs (doc 13 §13). No dependencies.
// Usage: node tools/validate-content-pack.mjs <pack.9to5pack.json> [--no-run]
// Exit code 0 = no errors (warnings allowed), 1 = errors.
import fs from 'node:fs';
import vm from 'node:vm';

const file = process.argv[2];
const runCode = !process.argv.includes('--no-run');
if (!file) {
  console.error('usage: node tools/validate-content-pack.mjs <pack.json> [--no-run]');
  process.exit(2);
}
const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

// ---------- structure ----------
const SHAPES = {
  pack: { req: ['format', 'formatVersion', 'id', 'version', 'title', 'description', 'locale', 'company', 'grades', 'sources', 'npcs', 'dialogues', 'chains', 'quests', 'emails', 'challenges', 'rubrics', 'trainings', 'skills', 'items', 'talkingPoints', 'presentations'], opt: ['balance'] },
  source: { req: ['id', 'title', 'kind'], opt: ['reference'] },
  npc: { req: ['id', 'name', 'title', 'archetypes', 'home', 'dialogue'], opt: ['machine', 'appearance', 'schedule', 'delayer', 'shop', 'trainer', 'bio'] },
  dialogue: { req: ['id', 'start', 'nodes'], opt: ['sourceRefs'] },
  chain: { req: ['id', 'title', 'topic', 'quests'], opt: [] },
  quest: { req: ['id', 'chain', 'title', 'summary', 'giver', 'objectives', 'reward'], opt: ['deadline', 'onComplete', 'onFail', 'next', 'closes', 'sourceRefs'] },
  email: { req: ['id', 'from', 'subject', 'body', 'trigger'], opt: ['expiresAfterMinutes', 'onArrive', 'actions', 'sourceRefs'] },
  challenge: { req: ['id', 'title', 'format', 'difficulty', 'topics', 'prompt', 'language', 'explanation', 'sourceRefs'], opt: ['functionName', 'starterCode', 'tests', 'hiddenTests', 'solution', 'snippet', 'expectedOutput', 'choices', 'bugLine', 'fixChoices', 'hints'] },
  rubric: { req: ['id', 'question', 'criteria', 'referenceAnswer', 'keyPoints', 'sourceRefs'], opt: ['calibration'] },
  training: { req: ['id', 'title', 'trainer', 'durationMinutes', 'deadline', 'summary', 'quiz', 'passPercent', 'reward', 'sourceRefs'], opt: ['room', 'onPass'] },
  skill: { req: ['id', 'name', 'branch', 'costEP', 'description', 'effects'], opt: ['excludes', 'requires', 'offerWeight'] },
  item: { req: ['id', 'name', 'description', 'consumable'], opt: ['effects', 'buff', 'activity'] },
  talkingPoint: { req: ['id', 'title', 'topics', 'strength', 'questions', 'sourceRefs'], opt: [] },
  presentation: { req: ['day', 'time', 'room', 'slots', 'panel', 'agendaTopics', 'intro'], opt: ['missedPenaltyPP', 'latePenalty'] },
};
function shape(obj, kind, where) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return err(where, `expected object (${kind})`);
  const s = SHAPES[kind];
  for (const k of s.req) if (!(k in obj)) err(where, `missing '${k}'`);
  for (const k of Object.keys(obj)) if (!s.req.includes(k) && !s.opt.includes(k)) err(where, `unknown field '${k}'`);
}

shape(pack, 'pack', 'pack');
if (pack.format !== '9to5-content-pack') err('pack', 'format must be 9to5-content-pack');
if (pack.formatVersion !== 1) err('pack', 'formatVersion must be 1');
if (!/^\d+\.\d+\.\d+$/.test(pack.version ?? '')) err('pack', 'version must be semver');

const COLLECTIONS = [
  ['sources', 'source', 'src-'], ['npcs', 'npc', 'npc-'], ['dialogues', 'dialogue', 'dlg-'], ['chains', 'chain', 'chain-'],
  ['quests', 'quest', 'q-'], ['emails', 'email', 'mail-'], ['challenges', 'challenge', 'ch-'], ['rubrics', 'rubric', 'rb-'],
  ['trainings', 'training', 'tr-'], ['skills', 'skill', 'sk-'], ['items', 'item', 'it-'], ['talkingPoints', 'talkingPoint', 'tp-'],
];
const ids = new Map(); // id -> kind
const byKind = {};
for (const [coll, kind, prefix] of COLLECTIONS) {
  byKind[kind] = new Map();
  for (const [i, o] of (pack[coll] ?? []).entries()) {
    const where = `${coll}[${i}]${o?.id ? ` (${o.id})` : ''}`;
    shape(o, kind, where);
    if (!o?.id) continue;
    if (!o.id.startsWith(prefix)) err(where, `id must start with '${prefix}'`);
    if (!/^[a-z0-9-]+$/.test(o.id)) err(where, 'id must be kebab-case');
    if (ids.has(o.id)) err(where, `duplicate id '${o.id}'`);
    ids.set(o.id, kind);
    byKind[kind].set(o.id, o);
  }
}
for (const p of ['statusReview', 'final']) shape(pack.presentations?.[p], 'presentation', `presentations.${p}`);

const ref = (id, kind, where) => {
  if (typeof id !== 'string' || !byKind[kind]?.has(id)) err(where, `unresolved ${kind} reference '${id}'`);
};
const isTime = (t) => /^(0[9]|1[0-7]):[0-5]\d$/.test(t ?? '') && t <= '17:00';
const MAX_LINE = 280;

// ---------- conditions / effects ----------
const METERS = ['thirst', 'hunger', 'bladder', 'happiness'];
function checkCondition(c, where) {
  if (!c || typeof c !== 'object') return err(where, 'invalid condition');
  const k = Object.keys(c);
  if (c.all) return c.all.forEach((x, i) => checkCondition(x, `${where}.all[${i}]`));
  if (c.any) return c.any.forEach((x, i) => checkCondition(x, `${where}.any[${i}]`));
  if (c.not) return checkCondition(c.not, `${where}.not`);
  if ('quest' in c) return ref(c.quest, 'quest', where);
  if ('skill' in c) return ref(c.skill, 'skill', where);
  if ('item' in c) return ref(c.item, 'item', where);
  if ('talkingPoint' in c) return ref(c.talkingPoint, 'talkingPoint', where);
  if ('training' in c) return ref(c.training, 'training', where);
  if ('timeAfter' in c || 'timeBefore' in c) { if (!isTime(c.timeAfter ?? c.timeBefore)) err(where, 'bad time'); return; }
  if ('meterBelow' in c || 'meterAbove' in c) { if (!METERS.includes((c.meterBelow ?? c.meterAbove).meter)) err(where, 'bad meter'); return; }
  if (['flag', 'dayAtLeast', 'dayAtMost', 'epAtLeast'].some((x) => x in c)) return;
  err(where, `unknown condition keys ${k.join(',')}`);
}
const granted = { talkingPoint: new Set(), quest: new Set(), email: new Set() };
function checkEffects(list, where) {
  if (!list) return;
  if (!Array.isArray(list)) return err(where, 'effects must be an array');
  list.forEach((e, i) => {
    const w = `${where}[${i}]`;
    if ('startQuest' in e) { ref(e.startQuest, 'quest', w); granted.quest.add(e.startQuest); }
    else if ('failQuest' in e) ref(e.failQuest, 'quest', w);
    else if ('closeQuest' in e) ref(e.closeQuest, 'quest', w);
    else if ('grantTalkingPoint' in e) { ref(e.grantTalkingPoint, 'talkingPoint', w); granted.talkingPoint.add(e.grantTalkingPoint); }
    else if ('giveItem' in e) ref(e.giveItem, 'item', w);
    else if ('takeItem' in e) ref(e.takeItem, 'item', w);
    else if ('sendEmail' in e) { ref(e.sendEmail, 'email', w); granted.email.add(e.sendEmail); }
    else if ('meter' in e) { if (!METERS.includes(e.meter)) err(w, 'bad meter'); }
    else if (!['ep', 'pp', 'setFlag', 'clearFlag', 'timeCost'].some((x) => x in e)) err(w, `unknown effect ${JSON.stringify(e)}`);
  });
}
function checkReward(r, where) {
  if (!r || typeof r !== 'object') return err(where, 'missing reward');
  if (r.choice && r.choice.length !== 2) err(where, 'reward.choice must have 2 options');
}
const ROOM_TYPES = ['office', 'conference', 'hoteling', 'open-work', 'restroom', 'kitchen', 'break', 'copy', 'mail', 'it', 'storage', 'lobby', 'corridor', 'stair', 'elevator', 'utility', 'unknown'];
function checkRoomSel(s, where) {
  if (!s || typeof s !== 'object') return err(where, 'invalid room selector');
  for (const t of s.roomType ?? []) if (!ROOM_TYPES.includes(t)) err(where, `unknown roomType '${t}'`);
}
const checkSources = (o, where) => {
  if (!Array.isArray(o.sourceRefs) || o.sourceRefs.length === 0) return err(where, 'sourceRefs required');
  o.sourceRefs.forEach((s) => ref(s, 'source', where));
};

// ---------- NPCs ----------
for (const n of byKind.npc.values()) {
  const w = `npc ${n.id}`;
  ref(n.dialogue?.default, 'dialogue', w);
  (n.dialogue?.variants ?? []).forEach((v, i) => { checkCondition(v.when, `${w}.variants[${i}]`); ref(v.dialogue, 'dialogue', w); });
  if (n.archetypes.includes('delayer')) { if (!n.delayer) err(w, 'delayer archetype needs delayer block'); else ref(n.delayer.dialogue, 'dialogue', w); }
  if (n.archetypes.includes('vendor') && !n.shop) err(w, 'vendor archetype needs shop');
  (n.shop?.items ?? []).forEach((x) => ref(x.item, 'item', w));
  (n.shop?.skills ?? []).forEach((x) => ref(x.skill, 'skill', w));
  if (n.archetypes.includes('trainer')) (n.trainer?.trainings ?? []).forEach((t) => ref(t, 'training', w));
  for (const s of n.schedule ?? []) if (!isTime(s.from) || !isTime(s.to)) err(w, 'bad schedule time');
}

// ---------- dialogues ----------
for (const d of byKind.dialogue.values()) {
  const w = `dialogue ${d.id}`;
  const nodes = d.nodes ?? {};
  if (!nodes[d.start]) err(w, `start node '${d.start}' missing`);
  const edges = {};
  for (const [nid, n] of Object.entries(nodes)) {
    const nw = `${w}.${nid}`;
    const nexts = [];
    if (n.type === 'line') { nexts.push(n.next); if ((n.text ?? '').length > MAX_LINE) warn(nw, 'line > 280 chars'); if (n.speaker !== 'player' && n.speaker !== 'narrator') ref(n.speaker, 'npc', nw); }
    else if (n.type === 'choice') {
      if (!(n.options?.length >= 2 && n.options.length <= 4)) err(nw, 'choice needs 2–4 options');
      (n.options ?? []).forEach((o, i) => { nexts.push(o.next); checkEffects(o.effects, `${nw}.options[${i}].effects`); if (o.when) checkCondition(o.when, `${nw}.options[${i}].when`); });
    } else if (n.type === 'open') {
      ref(n.rubric, 'rubric', nw);
      if (n.speaker !== 'narrator') ref(n.speaker, 'npc', nw);
      const mins = (n.bands ?? []).map((b) => b.min);
      if (mins[0] !== 0) err(nw, 'open bands must start at min 0');
      for (let i = 1; i < mins.length; i++) if (!(mins[i] > mins[i - 1])) err(nw, 'band mins must increase');
      (n.bands ?? []).forEach((b, i) => { nexts.push(b.next); checkEffects(b.effects, `${nw}.bands[${i}].effects`); });
      (n.fallbackChoices ?? []).forEach((f) => f.next && nexts.push(f.next));
    } else if (n.type === 'challenge') {
      ref(n.challenge, 'challenge', nw);
      nexts.push(n.onPass?.next, n.onFail?.next);
      checkEffects(n.onPass?.effects, `${nw}.onPass`); checkEffects(n.onFail?.effects, `${nw}.onFail`);
    } else if (n.type === 'effect') { nexts.push(n.next); checkEffects(n.effects, `${nw}.effects`); }
    else if (n.type !== 'end') err(nw, `unknown node type '${n.type}'`);
    for (const x of nexts) if (!nodes[x]) err(nw, `next '${x}' missing`);
    edges[nid] = nexts.filter((x) => nodes[x]);
  }
  // reachability from start
  const seen = new Set();
  const stack = [d.start];
  while (stack.length) { const x = stack.pop(); if (!x || seen.has(x) || !nodes[x]) continue; seen.add(x); stack.push(...(edges[x] ?? [])); }
  for (const nid of Object.keys(nodes)) if (!seen.has(nid)) err(`${w}.${nid}`, 'unreachable node');
  // can reach an end from every node
  const canEnd = new Set(Object.entries(nodes).filter(([, n]) => n.type === 'end').map(([k]) => k));
  let changed = true;
  while (changed) { changed = false; for (const [k, ns] of Object.entries(edges)) if (!canEnd.has(k) && ns.some((x) => canEnd.has(x))) { canEnd.add(k); changed = true; } }
  for (const nid of Object.keys(nodes)) if (!canEnd.has(nid)) err(`${w}.${nid}`, 'cannot reach an end node');
  if (d.sourceRefs) checkSources(d, w);
}

// ---------- chains & quests ----------
for (const c of byKind.chain.values()) c.quests.forEach((q) => ref(q, 'quest', `chain ${c.id}`));
for (const q of byKind.quest.values()) {
  const w = `quest ${q.id}`;
  ref(q.chain, 'chain', w);
  if (q.giver !== 'email') ref(q.giver, 'npc', w);
  if (!byKind.chain.get(q.chain)?.quests.includes(q.id)) err(w, 'quest not listed in its chain');
  q.objectives.forEach((o, i) => {
    const ow = `${w}.objectives[${i}]`;
    if (o.type === 'goTo') checkRoomSel(o.room, ow);
    else if (o.type === 'wait') checkRoomSel(o.at, ow);
    else if (o.type === 'talkTo') { ref(o.npc, 'npc', ow); ref(o.dialogue, 'dialogue', ow); }
    else if (o.type === 'useComputer') ref(o.dialogue, 'dialogue', ow);
    else if (o.type === 'challenge') ref(o.challenge, 'challenge', ow);
    else if (o.type === 'training') ref(o.training, 'training', ow);
    else if (o.type === 'deliver') { if (o.to?.npc) ref(o.to.npc, 'npc', ow); else checkRoomSel(o.to, ow); }
    else err(ow, `unknown objective type '${o.type}'`);
    if (o.type === 'wait' && (!isTime(o.until) || (o.from && !isTime(o.from)))) err(ow, 'bad wait time');
  });
  if (q.deadline) {
    const d = q.deadline.day;
    if (!(d === 'same' || d === 'next' || (Number.isInteger(d) && d >= 1 && d <= 5))) err(w, 'bad deadline day');
    if (!isTime(q.deadline.time)) err(w, 'bad deadline time');
  }
  checkReward(q.reward, w);
  checkEffects(q.onComplete, `${w}.onComplete`);
  checkEffects(q.onFail, `${w}.onFail`);
  const nexts = typeof q.next === 'string' ? [q.next] : (q.next ?? []).map((n) => { checkCondition(n.when, `${w}.next`); return n.quest; });
  nexts.forEach((n) => { ref(n, 'quest', w); granted.quest.add(n); });
  (q.closes ?? []).forEach((c) => ref(c, 'quest', w));
  if (q.sourceRefs) checkSources(q, w);
}
// next-graph acyclic
{
  const next = (id) => { const q = byKind.quest.get(id); return !q?.next ? [] : typeof q.next === 'string' ? [q.next] : q.next.map((n) => n.quest); };
  const state = new Map();
  const visit = (id, path) => {
    if (state.get(id) === 1) return err(`quest ${id}`, `cycle in next graph: ${[...path, id].join(' → ')}`);
    if (state.get(id) === 2) return;
    state.set(id, 1); next(id).forEach((n) => visit(n, [...path, id])); state.set(id, 2);
  };
  for (const id of byKind.quest.keys()) visit(id, []);
}

// ---------- emails ----------
for (const m of byKind.email.values()) {
  const w = `email ${m.id}`;
  if (m.from && byKind.npc.size && !byKind.npc.has(m.from) && m.from.startsWith('npc-')) err(w, `unknown npc '${m.from}'`);
  if (m.subject.length > 80) warn(w, 'subject > 80 chars');
  if (m.body.length > 1200) warn(w, 'body > 1200 chars');
  const t = m.trigger;
  if (t.type === 'briefing' || t.type === 'scheduled') { if (!(t.day >= 1 && t.day <= 5)) err(w, 'bad trigger day'); }
  if (t.type === 'scheduled' && !isTime(t.time)) err(w, 'bad trigger time');
  if (t.type === 'random') { if (!(t.weight > 0)) warn(w, 'random email weight must be > 0'); if (t.when) checkCondition(t.when, w); }
  checkEffects(m.onArrive, `${w}.onArrive`);
  (m.actions ?? []).forEach((a, i) => { checkEffects(a.effects, `${w}.actions[${i}]`); if (a.dialogue) ref(a.dialogue, 'dialogue', w); });
  if (m.sourceRefs) checkSources(m, w);
}

// ---------- challenges ----------
const deepEq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function runSnippet(code) {
  const out = [];
  const fmt = (v) => (typeof v === 'string' ? v : JSON.stringify(v));
  const ctx = vm.createContext({ console: { log: (...a) => out.push(a.map(fmt).join(' ')) } });
  vm.runInContext(code, ctx, { timeout: 1000 });
  return { out: out.join('\n'), ctx };
}
for (const c of byKind.challenge.values()) {
  const w = `challenge ${c.id}`;
  checkSources(c, w);
  if (c.language !== 'javascript') err(w, 'language must be javascript');
  if (c.format === 'write') {
    if (!c.functionName || !c.solution) err(w, 'write needs functionName and solution');
    if (!(c.tests?.length >= 2)) err(w, 'write needs ≥ 2 visible tests');
    if (!(c.hiddenTests?.length >= 1)) warn(w, 'write should have hidden tests');
    if (runCode && c.solution) {
      try {
        const { ctx } = runSnippet(`${c.solution}\n;globalThis.__fn = ${c.functionName};`);
        for (const [i, t] of [...(c.tests ?? []), ...(c.hiddenTests ?? [])].entries()) {
          const args = structuredClone(t.args);
          ctx.__args = args;
          const got = vm.runInContext('__fn(...__args)', ctx, { timeout: 1000 });
          if (!deepEq(got, t.expected)) err(w, `solution fails test ${i}: got ${JSON.stringify(got)}, expected ${JSON.stringify(t.expected)}`);
        }
      } catch (e) { err(w, `solution error: ${e.message}`); }
    }
  } else if (c.format === 'predict') {
    if (!c.snippet || c.expectedOutput === undefined) err(w, 'predict needs snippet and expectedOutput');
    if (c.choices && !c.choices.includes(c.expectedOutput)) err(w, 'choices must contain expectedOutput');
    if (runCode && c.snippet) {
      try { const { out } = runSnippet(c.snippet); if (out !== c.expectedOutput) err(w, `snippet prints ${JSON.stringify(out)}, expected ${JSON.stringify(c.expectedOutput)}`); }
      catch (e) { err(w, `snippet error: ${e.message}`); }
    }
  } else if (c.format === 'bug') {
    const lines = (c.snippet ?? '').split('\n').length;
    if (!c.snippet || !(c.bugLine >= 1 && c.bugLine <= lines)) err(w, 'bug needs snippet and valid bugLine');
    if ((c.fixChoices ?? []).filter((f) => f.correct).length !== 1) err(w, 'bug needs exactly one correct fix');
  } else err(w, `unknown format '${c.format}'`);
}

// ---------- rubrics ----------
for (const r of byKind.rubric.values()) {
  const w = `rubric ${r.id}`;
  checkSources(r, w);
  if (!(r.criteria?.length >= 2)) err(w, 'needs ≥ 2 criteria');
  const sum = (r.criteria ?? []).reduce((s, c) => s + c.weight, 0);
  if (Math.abs(sum - 1) > 0.01) err(w, `weights sum to ${sum}`);
  if (!r.calibration?.length) warn(w, 'no calibration examples');
}

// ---------- trainings ----------
for (const t of byKind.training.values()) {
  const w = `training ${t.id}`;
  checkSources(t, w);
  ref(t.trainer, 'npc', w);
  if (!(t.quiz?.length >= 3 && t.quiz.length <= 5)) err(w, 'quiz needs 3–5 questions');
  t.quiz.forEach((q, i) => { if (!(q.correct >= 0 && q.correct < q.options.length)) err(w, `quiz[${i}] bad correct index`); });
  if (!(t.deadline.day >= 1 && t.deadline.day <= 5) || !isTime(t.deadline.time)) err(w, 'bad deadline');
  checkReward(t.reward, w);
  checkEffects(t.onPass, `${w}.onPass`);
  if (t.room) checkRoomSel(t.room, w);
}

// ---------- skills / items ----------
const SKILL_EFFECTS = ['moveSpeed', 'needDecay', 'activityDuration', 'delayerTimeCost', 'delayerReward', 'rewardMultiplier', 'challengeHints', 'openAnswerFloor', 'extraDeckSlot', 'emailRate'];
for (const s of byKind.skill.values()) {
  const w = `skill ${s.id}`;
  if (!(s.costEP > 0)) err(w, 'costEP must be > 0');
  s.effects.forEach((e) => { if (!SKILL_EFFECTS.includes(e.type)) err(w, `unknown skill effect '${e.type}'`); });
  (s.excludes ?? []).forEach((x) => { ref(x, 'skill', w); if (!(byKind.skill.get(x)?.excludes ?? []).includes(s.id)) err(w, `excludes '${x}' is not symmetric`); });
  (s.requires ?? []).forEach((x) => ref(x, 'skill', w));
}
for (const it of byKind.item.values()) {
  checkEffects(it.effects, `item ${it.id}.effects`);
  if (it.buff && !SKILL_EFFECTS.includes(it.buff.effect?.type)) err(`item ${it.id}`, 'bad buff effect');
}

// ---------- talking points & presentations ----------
for (const tp of byKind.talkingPoint.values()) {
  const w = `talkingPoint ${tp.id}`;
  checkSources(tp, w);
  if (![1, 2, 3].includes(tp.strength)) err(w, 'strength must be 1–3');
  if (!tp.questions?.length) err(w, 'needs ≥ 1 question');
  tp.questions.forEach((q, i) => {
    if (q.type === 'choice' && !(q.correct >= 0 && q.correct < q.options.length)) err(w, `question ${i} bad correct index`);
    if (q.type === 'open') ref(q.rubric, 'rubric', w);
    if (q.asker) ref(q.asker, 'npc', w);
  });
}
for (const p of ['statusReview', 'final']) {
  const pr = pack.presentations?.[p];
  if (!pr) continue;
  const w = `presentations.${p}`;
  pr.panel.forEach((n) => ref(n, 'npc', w));
  checkRoomSel(pr.room, w);
  if (!isTime(pr.time)) err(w, 'bad time');
  for (const topic of pr.agendaTopics) {
    const n = [...byKind.talkingPoint.values()].filter((t) => t.topics.includes(topic)).length;
    if (n === 0) warn(w, `agenda topic '${topic}' not covered by any talking point`);
    else if (n < 2) warn(w, `agenda topic '${topic}' covered by only ${n} talking point`);
  }
}
// grades
for (let i = 1; i < (pack.grades ?? []).length; i++) if (!(pack.grades[i].minPP < pack.grades[i - 1].minPP)) err('grades', 'minPP must descend');
if (pack.grades?.at(-1)?.minPP !== 0) err('grades', 'last grade must have minPP 0');

// training/onPass also grant talking points
for (const t of byKind.training.values()) checkEffects(t.onPass, `training ${t.id}.onPass`);
for (const tp of byKind.talkingPoint.keys()) if (!granted.talkingPoint.has(tp)) warn(`talkingPoint ${tp}`, 'not granted by any effect');
for (const q of byKind.quest.values()) if (!granted.quest.has(q.id)) warn(`quest ${q.id}`, 'never started by any effect or next');

// ---------- balance report ----------
const sumReward = (cur) => [...byKind.quest.values()].reduce((s, q) => s + (q.reward[cur] ?? Math.max(...(q.reward.choice ?? [{}]).map((c) => c[cur] ?? 0), 0)), 0);
const objectives = [...byKind.quest.values()].reduce((s, q) => s + q.objectives.length, 0);
// Rough game-minute estimate per objective (doc 09 §3: decision time runs at 0.25 × 80 game min per real min).
const TRAVEL = 25;
const CHALLENGE_MIN = { write: 60, predict: 20, bug: 30 };
const hasOpen = (dlgId) => Object.values(byKind.dialogue.get(dlgId)?.nodes ?? {}).some((n) => n.type === 'open');
const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
let estGameMin = 0;
for (const q of byKind.quest.values()) for (const o of q.objectives) {
  if (o.type === 'challenge') estGameMin += TRAVEL + (CHALLENGE_MIN[byKind.challenge.get(o.challenge)?.format] ?? 30);
  else if (o.type === 'training') { const t = byKind.training.get(o.training); estGameMin += TRAVEL + (t?.durationMinutes ?? 30) + 15; }
  else if (o.type === 'wait') estGameMin += TRAVEL + (o.from ? toMin(o.until) - toMin(o.from) : 30);
  else if (o.type === 'deliver') estGameMin += 2 * TRAVEL;
  else if (o.type === 'talkTo' || o.type === 'useComputer') estGameMin += TRAVEL + 4 + (hasOpen(o.dialogue) ? 20 : 0);
  else estGameMin += TRAVEL;
}
const OVERHEAD = 5 * 100 + 30 + 60; // needs activities per day + status review + final presentation
const available = 5 * 480 - OVERHEAD;
const report = {
  counts: Object.fromEntries(COLLECTIONS.map(([c]) => [c, (pack[c] ?? []).length])),
  questEP: sumReward('ep'), questPP: sumReward('pp'),
  objectives, estimatedContentGameMinutes: estGameMin, availableGameMinutesAfterOverhead: available,
  contentToTimeRatio: +(estGameMin / available).toFixed(2),
};
if (report.contentToTimeRatio < 1.2) warn('balance', `content/time ratio ${report.contentToTimeRatio} < 1.2 (too little content for meaningful choices)`);
if (report.contentToTimeRatio > 2.5) warn('balance', `content/time ratio ${report.contentToTimeRatio} > 2.5`);

console.log(JSON.stringify({ file, errors: errors.length, warnings: warnings.length, report }, null, 2));
for (const e of errors) console.log(`ERROR   ${e}`);
for (const w of warnings) console.log(`WARNING ${w}`);
process.exit(errors.length ? 1 : 0);
