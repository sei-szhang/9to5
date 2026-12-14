// Local LOC report (doc 10 §4). Uses cloc; prints install advice when it is missing.
import { spawnSync } from "node:child_process";

const probe = spawnSync("cloc", ["--version"], { encoding: "utf8" });
if (probe.status !== 0) {
  console.error(
    "cloc is not installed. Install it (e.g. `apt install cloc`, `choco install cloc`).",
  );
  process.exit(1);
}
const run = (args) => spawnSync("cloc", args, { stdio: "inherit" });
console.log("== App code (excluding tests) ==");
run(["src", "--exclude-ext=json", "--not-match-f=\\.test\\.ts$"]);
console.log("== Test code ==");
run(["src", "test", "--match-f=\\.test\\.ts$|\\.bench\\.ts$|^test/"]);
