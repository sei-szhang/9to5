/**
 * Every picture in the repository that shows the game: what it shows, where it is used and how to
 * retake it. `take` is its name in tools/screenshots.mjs (`npm run screenshots <name>`); a picture
 * without one has `byHand` instead. test/docs/pictures.test.ts fails when a picture is missing here.
 */
export const PICTURES = [
  {
    file: "docs/manual/screenshots/main-menu.webp",
    shows: "The main menu",
    usedIn: ["docs/manual/user-manual.md"],
    take: "main-menu",
  },
  {
    file: "docs/manual/screenshots/start-popup.webp",
    shows: "The start popup: avatars, variants and details",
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
    file: "docs/manual/screenshots/character-sheet.webp",
    shows: "The character sheet's Identity tab",
    usedIn: ["docs/manual/user-manual.md"],
    take: "character-sheet",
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
    file: "docs/manual/screenshots/tasks.webp",
    shows: "The task list",
    usedIn: ["docs/manual/user-manual.md"],
    take: "tasks",
  },
  {
    file: "docs/manual/screenshots/coworker.webp",
    shows: "A coworker's work talk",
    usedIn: ["docs/manual/user-manual.md", "src/game/HelpApp.tsx"],
    take: "coworker",
  },
  {
    file: "docs/manual/screenshots/people.webp",
    shows: "The People directory",
    usedIn: ["docs/manual/user-manual.md"],
    take: "people",
  },
  {
    file: "docs/manual/screenshots/calendar.webp",
    shows: "The calendar with a meeting",
    usedIn: ["docs/manual/user-manual.md"],
    take: "calendar",
  },
  {
    file: "docs/manual/screenshots/computer.webp",
    shows: "The computer's desktop",
    usedIn: ["docs/manual/user-manual.md"],
    take: "computer",
  },
  {
    file: "docs/manual/screenshots/editor.webp",
    shows: "The Scenario Editor",
    usedIn: ["docs/manual/user-manual.md"],
    take: "editor",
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
    file: "docs/spec/ui/variant-popup.jpg",
    shows: "The variant popup (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/variant-popup",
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
    file: "docs/spec/ui/scenario-inspector.jpg",
    shows: "The Scenario Inspector (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/scenario-inspector",
  },
  {
    file: "docs/spec/ui/scenario-editor.jpg",
    shows: "The Scenario Editor (style guide)",
    usedIn: ["docs/spec/09-ui-style-guide.md"],
    take: "ui/scenario-editor",
  },
  {
    file: "src/app/welcome/team.webp",
    shows: "The Launch Week team behind the welcome words",
    usedIn: ["src/app/welcome/WelcomeScreen.tsx"],
    byHand: "A stored render of Launch Week with names and marks hidden; no tool retakes it.",
  },
  {
    file: "src/app/welcome/team-narrow.webp",
    shows: "The same for a tall screen",
    usedIn: ["src/app/welcome/WelcomeScreen.tsx"],
    byHand: "A stored render of Launch Week with names and marks hidden; no tool retakes it.",
  },
];
