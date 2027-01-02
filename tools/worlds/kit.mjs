/**
 * Builds a story world from a compact description (tools/worlds/<name>/), so a world is written
 * once as rooms, people and a table of days, and every JSON file of the world follows from it.
 * See docs/world-designs/best-practices.md ("Building a story world with the kit").
 *
 *   node tools/build-world.mjs two-names
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { scaleBlueprint } from "./scale.mjs";
import { blueprint, spots } from "./kit/blueprint.mjs";
import { fileHead } from "./kit/common.mjs";
import { writeMusic, writePictures } from "./kit/decor.mjs";
import { addFavors } from "./kit/favors.mjs";
import { writeFinishes, writeFurnishings } from "./kit/furnishings.mjs";
import { writePeople, writeQuestions } from "./kit/people.mjs";
import { writeEndings, writePackage, writeScenarios } from "./kit/scenarios.mjs";
import { writeSetup } from "./kit/setup.mjs";
import { createBank, writeBank } from "./kit/tasks.mjs";
import { writeAccess, writeWeeks } from "./kit/week.mjs";

/** Empties the world's folder but for its songs, which tools/make-world-music.mjs makes. */
function emptyFolder(out) {
  for (const dir of ["", "lib/"]) {
    const path = new URL(dir || ".", out);
    for (const entry of existsSync(path) ? readdirSync(path) : [])
      if (!["lib", "lib/audio"].includes(dir + entry))
        rmSync(new URL(dir + entry, out), { recursive: true, force: true });
  }
  for (const d of ["bp", "cfg", "lib/assets"])
    mkdirSync(new URL(`${d}/`, out), { recursive: true });
}

/**
 * Writes content/story/<name>/. `world` is what tools/worlds/<name>/world.mjs exports, with its
 * scenarios. Each part of the kit gets the world, `write` and the helpers that name things.
 */
export function buildWorld(name, world) {
  const out = new URL(`../../content/story/${name}/`, import.meta.url);
  emptyFolder(out);
  const kit = {
    name,
    world,
    out,
    write: (path, data) => writeFileSync(new URL(path, out), JSON.stringify(data, null, 1) + "\n"),
    head: fileHead(name),
    spot: spots(world),
    sids: world.scenarios.map((s) => s.id),
    scale: world.scale ?? 1,
  };
  kit.write("bp/blueprint.json", scaleBlueprint(world.blueprint ?? blueprint(world), kit.scale));
  const standing = writeFurnishings(kit);
  writeFinishes(kit);
  writePeople(kit);

  const bank = createBank(name);
  const npcDays = writeWeeks(kit, bank);
  const lowFavors = addFavors(kit, bank);
  writeBank(kit, bank);
  writeQuestions(kit, bank.prompts);
  writeAccess(kit);
  writeSetup(kit, { standing, npcDays, lowFavors });

  writePictures(kit);
  writeMusic(kit);
  writeEndings(kit);
  writeScenarios(kit);
  writePackage(kit);
  return {
    sids: kit.sids,
    tasks: bank.tasks.length,
    questions: bank.trivia.length,
  };
}
