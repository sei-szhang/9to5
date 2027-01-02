# Night Shift at Tern Relay: world design

- **Status:** draft for review. High level; nothing is built. It grows to the detail of
  [Topple & Co.](topple-and-co.md) after review.
- **For:** players who have finished a first world. Difficulty Medium.
- **Folder, when built:** `content/story/night-shift/`.

**Contents:** [The idea](#the-idea) · [The building](#the-building) · [People](#people) ·
[The week](#the-week) · [New gameplay: station readings](#new-gameplay-station-readings) ·
[Other interactions](#other-interactions) · [Scenarios by crisis](#scenarios-by-crisis) ·
[How it differs](#how-it-differs) · [Questions for review](#questions-for-review)

## The idea

Tern Relay is a small space station that passes messages between ships and home. A crew of nine
keeps it running on a long, quiet night rotation, with a kettle that everyone is very attached to.
On the first night the station starts losing a little air and a little power, and nobody can say why.

You are the new **Watch Officer**. Over five nights you keep the station comfortable while you find
the cause. Nobody is ever in danger: the worst that happens is that it gets cold and dim, the kettle
is switched off and the relief ship takes you home early.

- **Tone:** calm, curious and dry. Late-night radio, house plants in odd places, notes on the fridge.
- **The answer, hidden in plain sight:** the station's gardener has been growing tomatoes in a sealed
  service bay, on borrowed air and a borrowed heat lamp.
- **Calendar:** the game's five days are five nights. The clock keeps its 9 to 5 range, read as hours
  of the watch (to be decided, see the questions below).

## The building

Three decks, each a **ring**: one corridor goes all the way round, with rooms on the outside and a
core in the middle that holds the lift and the ladder. There is no dead end. The choice is always
"left way or right way round".

| Deck       | Rooms                                               | Feel                          |
| ---------- | --------------------------------------------------- | ----------------------------- |
| Operations | Watch desk, radio room, mess, sleep cabins, stores  | Warm lamps, handwritten signs |
| Systems    | Air plant, power room, workshop, water recycling    | Pipes, dials, humming         |
| Garden     | Greenhouse, observation window, lab, the sealed bay | Green light, quiet            |

A ring of rooms fits the current rectangle-based blueprint as a square loop. A truly curved ring
would be a new drawing feature, and is not needed to start.

## People

| Person (working names)       | Type     | What they care about                    |
| ---------------------------- | -------- | --------------------------------------- |
| The station commander        | Keeper   | The log is filled in, in order          |
| The engineer                 | Expert   | Numbers, not feelings about numbers     |
| The radio operator           | Host     | Who has eaten and who has called home   |
| The cargo pilot, stuck here  | Driver   | Leaving on time                         |
| The gardener                 | Diplomat | Tomatoes, and not being found out       |
| The station computer's voice | Auditor  | Reads out readings at the worst moments |

A few more people who only chat round out the crew.

## The week

| Night | Main thread                                             | Objective introduced                |
| ----- | ------------------------------------------------------- | ----------------------------------- |
| 1     | Learn the ring, log the first readings                  | Earn PP                             |
| 2     | Patch what is easy to find. The numbers still drop      | Keep **air** above a line           |
| 3     | Power dips at the same hour each night                  | Keep air and **power** above a line |
| 4     | Trace the draw to the Garden deck. The sealed bay opens | A choice of goals                   |
| 5     | The relief ship calls. Decide what goes in the report   | Hand over a healthy station         |

**The choice:** report the garden as a fault, propose it as an official crew garden, or help the
gardener move it somewhere safe first. The ending follows the choice.

## New gameplay: station readings

Air and power are two bars that fall slowly through the night and rise when a system is serviced.

- Each system (air scrubber, power coupling, heat loop) is an **object with a minigame**. Playing it
  raises its bar. Better scores raise it more.
- Deciding the order of rounds is the game: a ring offers two ways round, and the systems are spread
  so that no single loop is best every night.
- The daily objective can require a bar above a mark at the end of the night, next to the usual goals.
- A bar below its mark never ends the run at once. It dims the lights and shows in the results.

**What it needs:** a new kind of world value (a named bar with a drain rate), objects that raise it
and can be played more than once a night, and an objective type that reads it. Built as a general
feature, any world could use it (a shop's stock, a kitchen's clean plates).

## Other interactions

- **Radio calls:** a ship calls at a set time; answer at the radio room. This is today's meeting.
- **Log entries:** short quizzes on what you read on the dials and notes, not on general knowledge.
- **Minigames:** Cable Connect for the power bus, Copier Jam for the air filters, Coffee Run for the
  night's kettle round, Meeting Memory for the crew, Inbox Sort for the message queue.
- **Collectibles:** postcards from ships that passed, one per room worth a second look.

## Scenarios by crisis

| Scenario          | What changes                                                      |
| ----------------- | ----------------------------------------------------------------- |
| **The Slow Leak** | The story above. Air is the pressure.                             |
| **Long Shadow**   | Power is rationed: not every system can stay on, so you choose    |
| **Full House**    | A stranded ferry docks. More people to look after, less spare air |

## How it differs

The pressure is **upkeep**: something runs down while you do other things. Topple opens new places
day by day; here the whole ring is familiar early and the question is what to tend next.

## Questions for review

1. Should the night read as 9 PM to 5 AM on the clock, or keep 9:00 to 17:00 as in every world?
2. Are two bars (air, power) enough, or is one clearer for a first version?
3. Should the gardener's secret be found by clues only, or also by following them on a walk?
