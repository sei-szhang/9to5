# Scenario designs

One design per premade scenario, written and approved before the scenario is built. A design says
what the player does, meets and learns; the files in `content/premade/<name>/` carry it out.

| Design                        | Scenario folder                | Status                                                   |
| ----------------------------- | ------------------------------ | -------------------------------------------------------- |
| [Launch Week](launch-week.md) | `content/premade/launch-week/` | Approved, built; a second variant is approved, not built |

## How a scenario gets made

1. **Design.** Write `<name>.md` here: the story, who the player is, the building, the people, each
   day with its objective, what opens when, points, and the ending. The human reviews and approves it.
2. **Game changes first.** Check the design against [the scenario format](../spec/04-scenario-format.md)
   and [the gameplay](../spec/05-gameplay.md). Anything missing is added to the game as a general feature,
   with a sample in a test scenario.
3. **Build.** The scenario itself is only configuration: JSON files, models and pictures. No code.
4. **Check.** Play the whole week with the [playtest harness](../engineering/playtest-harness.md) and in a browser.
   Measure how hard it is with [simulated play testing](../engineering/simulated-playtesting.md), and put
   the results in the design.

5. **Learn.** Add what you learned to [best-practices.md](best-practices.md). Create from AI hands that
   page to the AI that writes the next scenario.

**One design per scenario, with all its variants.** A new variant, also one that is only proposed, is
a section of its scenario's design, marked proposed until the human approves it. It does not get a
file of its own.

Keep a design in step with the scenario: when one changes, change the other. Leave out what the files
already say and what changes with every edit, such as how many people, tasks, questions or points there
are. Say what they are for instead.
