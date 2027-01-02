/**
 * The `.world` world package (SCR-050, docs/spec/04-world-format.md): a JSON file named after its
 * folder (`full-world-test/full-world-test.world`) that says who made the world, lists
 * every file it is made of, and names its scenarios file. Like a C# `.csproj`, it is the one file
 * that ties the folder together: the blueprint sits in `bp/`, banks in `lib/`, the Manifest elements (and the
 * scenarios file) in `cfg/`.
 */

export {
  PACKAGE_FORMAT,
  PACKAGE_VERSION,
  SCENARIOS_FORMAT,
  SCENARIOS_VERSION,
  CHARACTERS_FORMAT,
  CHARACTERS_VERSION,
} from "./formats";
export {
  ADJUST_MAX,
  NAME_PART_MAX,
  charactersSchema,
  upgradeCharacters,
  charactersMeta,
} from "./characters";
export type { WorldCharacter, CharacterAdjust } from "./characters";
export { scenariosSchema, scenariosMeta, splitCharacters } from "./scenarios";
export type { WorldScenario, ScenarioIntro } from "./scenarios";
export { packageSchema } from "./schema";
export type { WorldPackage, PlayerIdentity } from "./schema";
export { packageName, isPackageFile, readPackage } from "./read";
export type { ScenariosRead } from "./read";
export {
  pickScenario,
  pickCharacter,
  scenarioLabel,
  playerOf,
  startWith,
  withPlayerName,
  loadListOf,
  dirOf,
} from "./play";
export type { PlayerNames, LoadList } from "./play";
