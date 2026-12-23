/** Every picture that shows the game is on the list, with where it is used and how to retake it. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { describe, expect, it } from "vitest";
import { PICTURES } from "../../tools/pictures.mjs";

/** Scenario content, test drawings and the logo are not pictures of the game; diagrams are SVG. */
const pictures = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"])
  .toString()
  .split("\n")
  .filter(
    (f) => /\.(png|jpe?g|webp|gif)$/.test(f) && !/^(content|fixtures|src\/ui\/brand)\//.test(f),
  )
  .filter((f) => existsSync(f));

describe("pictures of the game", () => {
  it("are all listed in tools/pictures.mjs, and only those that exist", () => {
    expect(PICTURES.map((p) => p.file).sort()).toEqual(pictures.sort());
  });

  it("are used where the list says", () => {
    const wrong = PICTURES.flatMap((p) =>
      p.usedIn
        .filter((f) => !readFileSync(f, "utf8").includes(posix.basename(p.file)))
        .map((f) => `${p.file} is not in ${f}`),
    );
    expect(wrong).toEqual([]);
  });

  it("can be retaken by the screenshot tool, or say why not", () => {
    const tool = readFileSync("tools/screenshots.mjs", "utf8");
    const wrong = PICTURES.filter((p) =>
      p.take === undefined ? p.byHand === undefined : !tool.includes(`"${p.take}"`),
    ).map((p) => p.file);
    expect(wrong).toEqual([]);
  });
});
