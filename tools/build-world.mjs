// Writes a story world from its description in tools/worlds/<name>/, replacing content/story/<name>/.
//
//   node tools/build-world.mjs two-names
import { execFileSync } from "node:child_process";
import { buildWorld } from "./worlds/kit.mjs";

const name = process.argv[2];
if (!name) throw new Error("usage: node tools/build-world.mjs <world name>");
const { world } = await import(`./worlds/${name}/world.mjs`);
const lines = await import(`./worlds/${name}/lines.mjs`).then(
  (m) => m.LINES,
  (e) => {
    if (e.code !== "ERR_MODULE_NOT_FOUND") throw e;
  },
);
const made = buildWorld(name, { ...world, lines });
execFileSync("npx", ["prettier", "--write", "--log-level=warn", `content/story/${name}`], {
  stdio: "inherit",
});
console.log(
  `${name}: ${made.sids.join(", ")}; ${String(made.tasks)} tasks, ${String(made.questions)} quiz questions`,
);
