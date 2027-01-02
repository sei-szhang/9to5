# Documents that brief other AIs

Everything written in this project for another AI to read, and where it lives. Files the app or its
tests read stay next to the code that uses them; this page is the one list of all of them.

**Contents:** [For an AI that adds content to the game](#for-an-ai-that-adds-content-to-the-game) ·
[Music briefs](#music-briefs) · [Voice briefs](#voice-briefs) ·
[For an AI that builds the game](#for-an-ai-that-builds-the-game) ·
[Keeping this in order](#keeping-this-in-order)

## For an AI that adds content to the game

| Document                                                                                                      | Brief for                                                            | Where the player gets it                                                                                                      |
| ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [Create from AI instructions](../../src/app/worlds/ai-prompts.ts)                                             | Writing one element of a world, or a whole one                       | World Editor, **Create from AI**. [The package](../../src/app/worlds/ai-pack.ts) adds the schemas, examples and current files |
| [Best practices for world design](../world-designs/best-practices.md)                                         | Designing a world that is good to play                               | `BEST-PRACTICES.md` in the whole-world package                                                                                |
| [Blueprint spec](../blueprint-spec/README.md) and [authoring handoff](../blueprint-spec/authoring-handoff.md) | Turning floor plans into a building file                             | Create from AI on the Blueprint tab packs the schema and example                                                              |
| [Sound file prompts](../../src/app/worlds/sound-list.ts)                                                      | Making the music, effects and greetings of a world with any audio AI | Audio element, **Create from AI**: one prompt per file, with technical requirements                                           |

[World designs](../world-designs/README.md) are the approved design of each story world.
They are written for the human first; the best practices page is what the next AI gets.

## Music briefs

Prompts the human uses to make more music: [one for each story world and follow-ups](scenario-music.md). The
worlds' songs were written as code instead ([`tools/music/`](../../tools/make-world-music.mjs)).

Kept as they were sent. The tracks in the repository are compressed further than the briefs ask.

| Brief                                           | Made by                    | Tracks in the game                                                                                                                                                                                                                                             |
| ----------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Main menu theme](audio.md#main-menu-music)     | ChatGPT, Gemini and Claude | Clock In, First Light, Coffee Before the Elevator and The Door Ajar (ChatGPT); Desk Bell Routine, Before the First Cup, Ink and Morning Light and Arrival at Desk Four (Gemini); Paper Trail and Window Seat (Claude, [from code](../../tools/make-music.mjs)) |
| [Topple & Co. theme](audio.md#topple--co-music) | Gemini                     | Wind-up Waltz. The optional floor versions in the brief are not used                                                                                                                                                                                           |

## Voice briefs

| Brief                                       | For                                       | Voices in the game                                                                        |
| ------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| [Greeting voices](audio.md#greeting-voices) | Nine more built-in wordless NPC greetings | None from this brief. The eight built-in female and male voices were made with ElevenLabs |

## For an AI that builds the game

| Document                                                      | Use                                                                                               |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [Implementation kickoff](rebuild.md#implementation-kickoff)   | Given with the whole `docs/` folder to a model that is to build 9to5 again from the specification |
| [Model comparison rubric](rebuild.md#model-comparison-rubric) | Scores what different models build from the same kickoff                                          |

Neither has been run against the current specification.

## Keeping this in order

- A new brief that the app or tests do not read goes in this folder. Add every new one to this page.
- Never put real floor plans, or anything that describes a real building, in a brief.
