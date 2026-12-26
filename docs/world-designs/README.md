# World designs

One design per world, and one for what all Challenge worlds share, written and approved before
the world is built. A design says
what the player does, meets and learns; the files in `content/themed/<name>/` carry it out.

| Design                                                                 | World folder                           | Status                             |
| ---------------------------------------------------------------------- | -------------------------------------- | ---------------------------------- |
| [Topple & Co.](themed/topple-and-co.md)                                | `content/themed/topple-and-co/`        | Ep. 1 and Ep. 2 approved and built |
| [Night Shift at Tern Relay](themed/night-shift.md)                     | `content/themed/night-shift/`          | Draft for review                   |
| [Opening Night](themed/opening-night.md)                               | `content/themed/opening-night/`        | Draft for review                   |
| [Storm Lodge](themed/storm-lodge.md)                                   | `content/themed/storm-lodge/`          | Draft for review                   |
| [Traditional office proposals](themed/traditional-office-proposals.md) | two of six, to be chosen               | Draft for review                   |
| [Challenge worlds](challenge/challenge-worlds.md)                      | `content/challenge/<name>/`            | Built                              |
| [Video Game 1](challenge/video-game-trivia.md)                         | `content/challenge/video-game-trivia/` | Built                              |
| [Sports 1](challenge/sports-1.md)                                      | `content/challenge/sports-1/`          | Draft for review                   |
| [Cinema 1](challenge/cinema-1.md)                                      | `content/challenge/cinema-1/`          | Draft for review                   |
| [Culinary 1](challenge/culinary-1.md)                                  | `content/challenge/culinary-1/`        | Draft for review                   |

## How a world gets made

1. **Design.** Write `<name>.md` in `themed/` (a Challenge world's goes in `challenge/`): the story, who the player is, the building, the people, each
   day with its objective, what opens when, points, and the ending. The human reviews and approves it.
2. **Game changes first.** Check the design against [the world format](../spec/04-world-format.md)
   and [the gameplay](../spec/05-gameplay.md). Anything missing is added to the game as a general feature,
   with a sample in a test world.
3. **Build.** The world itself is only configuration: JSON files, models and pictures. No code.
4. **Check.** Play the whole week with the [playtest harness](../engineering/playtest-harness.md) and in a browser.
   Measure how hard it is with [simulated play testing](../engineering/simulated-playtesting.md), and put
   the results in the design.

5. **Learn.** Add what you learned to [best-practices.md](best-practices.md). Create from AI hands that
   page to the AI that writes the next world.

**One design per world, with all its scenarios.** A new scenario, also one that is only proposed, is
a section of its world's design, marked proposed until the human approves it. It does not get a
file of its own.

Keep a design in step with the world: when one changes, change the other. Leave out what the files
already say and what changes with every edit, such as how many people, tasks, questions or points there
are. Say what they are for instead.
