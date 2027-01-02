# World designs

One design per world, and one for what all Challenge worlds share, written and approved before
the world is built. A design says
what the player does, meets and learns; the files in `content/story/<name>/` carry it out.

| Design                                                     | World folder                           | Status                     |
| ---------------------------------------------------------- | -------------------------------------- | -------------------------- |
| [Story worlds: shared rules](story/story-worlds.md)        | all eight                              | Approved                   |
| [Topple & Co.](story/topple-and-co.md)                     | `content/story/topple-and-co/`         | Ep. 1 to 3 built, all easy |
| [The Millwheel Bakery](story/millwheel-bakery.md)          | `content/story/millwheel-bakery/`      | Built                      |
| [The Little Museum](story/little-museum.md)                | `content/story/little-museum/`         | Built                      |
| [Two Names on the Door](story/two-names.md)                | `content/story/two-names/`             | Built                      |
| [Capeside Support](story/capeside.md)                      | `content/story/capeside/`              | Built                      |
| [Bitmap Basement](story/bitmap-basement.md)                | `content/story/bitmap-basement/`       | Built                      |
| [The Harbor Gazette](story/harbor-gazette.md)              | `content/story/harbor-gazette/`        | Built                      |
| [Skyport Nine](story/skyport-nine.md)                      | `content/story/skyport-nine/`          | Built                      |
| [Night Shift at Tern Relay](story/night-shift.md)          | `content/story/night-shift/`           | Draft, needs new mechanics |
| [Opening Night](story/opening-night.md)                    | `content/story/opening-night/`         | Draft, needs new mechanics |
| [Storm Lodge](story/storm-lodge.md)                        | `content/story/storm-lodge/`           | Draft, needs new mechanics |
| [Challenge worlds](challenge/challenge-worlds.md)          | `content/challenge/<name>/`            | Built                      |
| [Video Game 1](challenge/challenge-worlds.md#video-game-1) | `content/challenge/video-game-trivia/` | Built                      |
| [Sports 1](challenge/challenge-worlds.md#sports-1)         | `content/challenge/sports-1/`          | Built                      |
| [Cinema 1](challenge/challenge-worlds.md#cinema-1)         | `content/challenge/cinema-1/`          | Built                      |
| [Culinary 1](challenge/challenge-worlds.md#culinary-1)     | `content/challenge/culinary-1/`        | Built                      |
| [Minigames 1](challenge/challenge-worlds.md#minigames-1)   | `content/challenge/minigames-1/`       | Built                      |

## How a world gets made

1. **Design.** Write `<name>.md` in `story/` (a Challenge world's is a section of
   `challenge/challenge-worlds.md`): the story, who the player is, the building, the people, each
   day with its objective, what opens when, points, and the ending. The human reviews and approves it.
2. **Game changes first.** Check the design against [the world format](../spec/04-world-format.md)
   and [the gameplay](../spec/05-gameplay.md). Anything missing is added to the game as a general feature,
   with a sample in the Full World Test.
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
