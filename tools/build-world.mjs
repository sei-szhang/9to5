// Writes a story world from its description in tools/worlds/<name>/, replacing content/story/<name>/.
//
//   node tools/build-world.mjs two-names
import { execFileSync } from "node:child_process";
import { buildWorld } from "./worlds/kit.mjs";

const name = process.argv[2];
if (!name) throw new Error("usage: node tools/build-world.mjs <world name>");
const { world } = await import(`./worlds/${name}/world.mjs`);
const made = buildWorld(name, world);
execFileSync("npx", ["prettier", "--write", "--log-level=warn", `content/story/${name}`], {
  stdio: "inherit",
});
console.log(
  `${name}: ${made.sids.join(", ")}; ${String(made.tasks)} tasks, ${String(made.questions)} quiz questions`,
);
