# Work Week handoff for Claude

The files under this directory specify the agreed Work Week MVP. The original docs keep their structure, with targeted updates where earlier instructions conflict with the MVP. Use the existing camera, renderer, editor and movement documentation for those systems.

## Read this overlay for agreed Work Week changes

| Area | New authority for Work Week |
|---|---|
| Delivery phases and runtime behavior | [Phase requirements](requirements.md) and [gameplay design](gameplay-design.md) |
| Content and placement | [Formats](content-formats.md), [authoring](authoring-guide.md), [schemas](schemas) and [example setup](../../content/preset/full-scenario-test/full-scenario-test.scnr) |
| Minigames | [Five-format scope, Work Week 1.1 fixture and offline sources](minigames.md) |
| Verification | [Acceptance checks](acceptance-checks.md) |

Work Week subphases **1.1–1.4** are scoped increments for this handoff. Keep the repo’s existing milestone names and use the explicitly requested increment. The original project phases and legacy gameplay/content designs retain their historical meaning. If their Work Week instructions conflict, the current requirements and gameplay guide take precedence. Use the structured floorplan JSON path and synthetic fixtures for Claude and GitHub. Real plans and their derived JSON remain in the private authoring and local-play workflow.

## What to implement

1. Audit the current repo's plan compiler, Work Week/Play entry point, computer modal, clock and interaction APIs. Use the existing behavior as the integration baseline. The original archive documents a structured plan compiler, a random starting room, a temporary computer with AI Chat, and weekday rollover. Confirm the current checkout before assuming those exact details.
2. Work Week 1.1 adds **Work Week Demo** in the existing Play entry point and uses the synthetic fixture. Exercise fixed furnishings and finishes, the authored computer, Inbox and timed notification, coworker interactions, one five-choice quiz, and one **6×6 Sudoku module** with both supplied levels. Keep later fixture data valid so its references and world approaches can be checked. Preserve plan-only modes.
3. Work Week 1.2 adds EP/PP, deadlines, needs, global Reputation, fetch, seeded draws, morning checkpoints and the full week. Add local **Chat** and **Ask for help** in trivia and Sudoku and count displayed replies. Work Week 1.3 adds Calendar, meetings and their late PP cap. Skill purchases remain deferred.
4. Work Week 1.4 is the separately scoped procedural-window renderer follow-up. For 1.1, reuse the existing renderer for authored colors and furnishings. If a prerequisite would require camera, parser, editor or unrelated renderer work, flag it before expanding the requested increment.

Keep external banks and generators in the offline authoring workflow. Task execution uses local prebuilt JSON. No minigame-specific content generation is part of the implementation milestone.
