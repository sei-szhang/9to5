/**
 * Every picture in the repository that shows the game: what it shows, where it is used and how to
 * retake it. `take` is its name in tools/screenshots.mjs (`npm run screenshots <name>`); a picture
 * without one has `byHand` instead. test/docs/pictures.test.ts fails when a picture is missing here.
 */
export const PICTURES = [
  {
    file: "docs/manual/screenshots/start-popup.webp",
    shows: "The start popup: characters, scenarios and details",
    usedIn: ["docs/manual/user-manual.md"],
    take: "start-popup",
  },
  {
    file: "docs/manual/screenshots/screen.webp",
    shows: "The screen during a run, its parts numbered",
    usedIn: ["docs/manual/user-manual.md", "src/game/HelpApp.tsx"],
    take: "screen",
  },
  {
    file: "docs/manual/screenshots/marks.webp",
    shows: "The marks over your computer and over something new",
    usedIn: ["docs/manual/user-manual.md", "src/game/HelpApp.tsx"],
    take: "marks",
  },
  {
    file: "docs/manual/screenshots/map.webp",
    shows: "The full map with a stairs popup",
    usedIn: ["docs/manual/user-manual.md"],
    take: "map",
  },
  {
    file: "docs/manual/screenshots/object.webp",
    shows: "An object's dialog with Play and Practice",
    usedIn: ["docs/manual/user-manual.md", "src/game/HelpApp.tsx"],
    take: "object",
  },
  {
    file: "docs/manual/screenshots/minigame.webp",
    shows: "A minigame in its window",
    usedIn: ["docs/manual/user-manual.md"],
    take: "minigame",
  },
  {
    file: "docs/manual/screenshots/npc.webp",
    shows: "An NPC's work talk",
    usedIn: ["docs/manual/user-manual.md", "src/game/HelpApp.tsx"],
    take: "npc",
  },
  {
    file: "src/game/help-shots/task.webp",
    shows: "The open task under the character (in-game help)",
    usedIn: ["src/game/GameHelp.tsx"],
    take: "help-task",
  },
  {
    file: "src/game/help-shots/collectible.webp",
    shows: "The Collectibles tab of the character sheet (in-game help)",
    usedIn: ["src/game/GameHelp.tsx"],
    take: "help-collectible",
  },
  {
    file: "src/game/help-shots/ep.webp",
    shows: "The EP count, ringed (in-game help)",
    usedIn: ["src/game/GameHelp.tsx"],
    take: "help-ep",
  },
  {
    file: "src/game/help-shots/pp.webp",
    shows: "The PP count, ringed (in-game help)",
    usedIn: ["src/game/GameHelp.tsx"],
    take: "help-pp",
  },
  {
    file: "src/game/help-shots/reputation.webp",
    shows: "The Reputation bar, ringed (in-game help)",
    usedIn: ["src/game/GameHelp.tsx"],
    take: "help-reputation",
  },
  {
    file: "src/game/help-shots/social.webp",
    shows: "The social capital bars (in-game help)",
    usedIn: ["src/game/GameHelp.tsx"],
    take: "help-social",
  },
  {
    file: "src/game/help-shots/objective.webp",
    shows: "An objective with its check mark (in-game help)",
    usedIn: ["src/game/GameHelp.tsx"],
    take: "help-objective",
  },
  {
    file: "docs/spec/ui/main-menu.jpg",
    shows: "Main menu (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/main-menu",
  },
  {
    file: "docs/spec/ui/play-lobby.jpg",
    shows: "The Play list (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/play-lobby",
  },
  {
    file: "docs/spec/ui/scenario-popup.jpg",
    shows: "The scenario popup (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/scenario-popup",
  },
  {
    file: "docs/spec/ui/play-hud.jpg",
    shows: "The screen during a run (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/play-hud",
  },
  {
    file: "docs/spec/ui/start-menu.jpg",
    shows: "The Menu (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/start-menu",
  },
  {
    file: "docs/spec/ui/character-sheet.jpg",
    shows: "The character sheet (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/character-sheet",
  },
  {
    file: "docs/spec/ui/full-map.jpg",
    shows: "The full map (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/full-map",
  },
  {
    file: "docs/spec/ui/phone-hud.jpg",
    shows: "A run on a phone (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/phone-hud",
  },
  {
    file: "docs/spec/ui/world-inspector.jpg",
    shows: "The World Inspector (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/world-inspector",
  },
  {
    file: "docs/spec/ui/world-editor.jpg",
    shows: "The World Editor (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/world-editor",
  },
  {
    file: "src/app/welcome/team.webp",
    shows: "The Topple & Co. team behind the welcome words",
    usedIn: ["src/app/welcome/WelcomeScreen.tsx"],
    byHand: "A stored render of Topple & Co. with names and marks hidden; no tool retakes it.",
  },
  {
    file: "src/app/welcome/team-narrow.webp",
    shows: "The same for a tall screen",
    usedIn: ["src/app/welcome/WelcomeScreen.tsx"],
    byHand: "A stored render of Topple & Co. with names and marks hidden; no tool retakes it.",
  },
];
