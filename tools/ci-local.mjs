// Runs the verify/test/build jobs of .gitlab-ci.yml locally, in order, stopping at the first failure.
import { spawnSync } from "node:child_process";

const JOBS = [
  ["audit", "npm run audit"],
  ["lint", "npm run lint"],
  ["format", "npm run format:check"],
  ["typecheck", "npm run typecheck"],
  ["boundaries", "npm run boundaries"],
  ["unused", "npm run unused"],
  ["paths", "npm run paths"],
  ["unit_golden", "npm run test:coverage"],
  ["build", "npm run build"],
  ["size_budget", "npm run size-budget"],
  ["build_web", "npm run build:web"],
  ["site_check", "npm run site-check"],
];

const results = [];
for (const [name, command] of JOBS) {
  const started = performance.now();
  const { status } = spawnSync(command, { shell: true, stdio: "inherit" });
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  results.push({ name, ok: status === 0, seconds });
  if (status !== 0) break;
}
console.log("\n== Local CI summary ==");
for (const r of results)
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name.padEnd(12)} ${r.seconds}s`);
process.exit(results.every((r) => r.ok) && results.length === JOBS.length ? 0 : 1);
