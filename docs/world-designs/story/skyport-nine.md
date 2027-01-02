# Skyport Nine: world design

- **Status:** design approved by the human on 2026-12-27. **Built** (`node tools/build-world.mjs skyport-nine`).
- **World folder:** `content/story/skyport-nine/`. **Style:** `"style": "cyber"`. **Days:** `"days": 5` (Monday to Friday).
- **Difficulty:** Extreme, Extreme, Extreme.
- **Shared rules:** [Story worlds](story-worlds.md): points, objectives, targets, perks and how to build. They are not repeated here.

**Contents:** [The idea](#the-idea) · [Characters](#characters) · [People](#people) ·
[Building](#building) · [Starting point](#starting-point) ·
[Things to find and play](#things-to-find-and-play) ·
[Scenario 1: Festival Rush (Extreme)](#scenario-1-festival-rush-extreme) ·
[Scenario 2: Lost Luggage (Extreme)](#scenario-2-lost-luggage-extreme) ·
[Scenario 3: The Mayor's Flight (Extreme)](#scenario-3-the-mayors-flight-extreme) ·
[Added while building](#added-while-building) · [Task mix](#task-mix) ·
[Target numbers](#target-numbers) ·
[Reputation and social capital](#reputation-and-social-capital) ·
[The look of each week](#the-look-of-each-week) · [Music brief](#music-brief)

## The idea

A rooftop terminal for flying taxis in a neon city, on the busiest week of the year. The announcer system is polite, automated and wrong about once an hour. You keep people, bags and aircraft going the right way.

**Tone:** bright, brisk and kind. Delays are the only danger. No crashes, no weapons, no security threats.

## Characters

| Character  | Looks                                  | `adjust`            |
| ---------- | -------------------------------------- | ------------------- |
| Ari Tan    | medium, neon-blue fringe, black jacket | none                |
| Mika Oren  | tall, white braids, silver coat        | power +10, vibe -5  |
| Nika Ferro | short, buzz cut, pink hoodie           | vibe +10, rules -5  |
| Rafi Khan  | broad, beard, orange vest              | rules +10, skill -5 |

## People

The names below are the ones the tables use. All are invented.

| Name        | Type       | Job            | Where      | What they care about  |
| ----------- | ---------- | -------------- | ---------- | --------------------- |
| Chief Ora   | Captain    | Tower chief    | Tower desk | The schedule          |
| Zip         | Driver     | Pilot          | Pier one   | Leaving now           |
| Lumi        | Host       | Lounge host    | Lounge     | Nobody waiting hungry |
| Gearhart    | Expert     | Mechanic       | Hangar     | Torque                |
| Sable       | Strategist | Fixer          | Kiosk row  | Favors owed           |
| Tally       | Auditor    | Compliance     | Records    | The manifest matching |
| Bo          | Champion   | Baggage lead   | Belt hall  | The team              |
| Mrs. Yarrow | Regular    | Frequent flyer | Lounge     | Her usual seat        |
| Vesper      | Keeper     | Gate officer   | Gate desk  | Boarding order        |

## Building

Four floors of angled rooms, each its own shape, on one lift and one stair that stand at the same
place on every floor. Plan coordinates are in `tools/worlds/skyport-nine/geometry.mjs`, x to the
right and y downwards, in meters. No passage is narrower than the game needs, so the plan is not
enlarged.

| Floor        | Shape                                                                                   | Rooms                                                                           |
| ------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 1. Baggage   | Straight belt aisles with cut corners and a hangar that wraps round the lift            | Arrivals hall (start), west aisle, belt hall, cold store, lost property, hangar |
| 2. Concourse | A ring from radius 9 to 18 m round an open atrium, cut into sectors, 36 straight pieces | Two concourses, kiosk row, lounge, records, office, clinic bench                |
| 3. Gates     | An angled central hall with three piers that bend, each ending in an eight-sided gate   | Gate hall, piers one to three, gates A, B and C                                 |
| 4. Roof      | A many-sided open deck with four landing pads, a pointed tower room and a slanted annex | Deck, tower desk, weather mast                                                  |

## Starting point

The dispatch pylon stands where the computer would, and works the same way ([Story worlds](story-worlds.md#starting-points)).

- **Object:** dispatch pylon: a slim glowing post that throws a holographic board above a ring-shaped counter.

## Things to find and play

- **Collectibles, "The boarding stubs":** eight stubs: the first flight, the dog's ticket, seat zero, the fog night, the wedding party, the cancelled comet tour, a child's drawing pass, the chief's own first ride. One to a room, spread over every floor.
- **Pictures with a clue:** a departures board photo with a gate that no longer exists, the lounge's seating chart, and a mechanic's sketch of which pad hums.
- **Objects with games:** the charging bay (Cable Connect, Hangar); the belt planner (Calendar Tetris, Belt hall); the snack counter (Coffee Run, Lounge); the manifest terminal (Spreadsheet Sum, Records).
- **Minigame words:** Calendar Tetris is "Load the hold", Coffee Run "Lounge orders", Cable Connect "Charge the pad".

## Scenario 1: Festival Rush (Extreme)

The festival brings three times the passengers, and every crew wants you at once.

- **Role:** Dispatcher. **Open** from the start.
- **Start:** Reputation 27, minimum Reputation 22. Social goals use **power** and **rules**.

| Day                   | Main tasks                                                                                                                                         | Meeting                                           | Optional                                                                                                                                                                                                                                                                                                                                             | Opens | To pass the day                                                    |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------ |
| **Mon: Surge**        | Read the roster (Inbox Sort)<br>Pad two power (Cable Connect, Gearhart)<br>Seat Mrs. Yarrow (talk, Mrs. Yarrow)<br>Board the first (fetch, Vesper) |                                                   | Snack run (Coffee Run, Lumi)<br>Tag bags (fetch)<br>Find her cushion (fetch) [Regulars]<br>Fix the belt (Copier Jam, Bo) [Belt Team]<br>Wash the windows (fetch) [Window Seats]                                                                                                                                                                      |       | 24 PP, Reputation 29                                               |
| **Tue: Stacked**      | Reroute Zip (Calendar Tetris, Zip)<br>Bags to Gate A (fetch)<br>Count the manifest (Spreadsheet Sum, Tally)<br>Charger fault (Cable Connect)       | Surge plan, 10:00, Tower desk, Chief Ora invites  | Owe Sable (talk, Sable)<br>Deliver a parcel (fetch) [Favors]<br>Count cups (Spreadsheet Sum, Lumi) [Lounge]<br>Test the lamps (Cable Connect, Vesper) [Signal Lamps]                                                                                                                                                                                 |       | 38 PP, Reputation 34, power 8 and rules 8                          |
| **Wed: Double calls** | Gate B swap (fetch, Vesper)<br>Rebalance the hold (Calendar Tetris, Bo)<br>Fix the announcer (Spot the Typo)<br>Quick turn (Stapler Timing, Zip)   | Pilots' call, 13:00, Gate hall, Chief Ora invites | Lounge orders (Coffee Run)<br>Hold her seat (talk) [Regulars]<br>Fetch torque key (fetch, Gearhart) [Workshop]<br>Sort the tags (Inbox Sort) [Belt Team]<br>Pull records (fetch, Tally) [Audit]<br>Seat the school trip (Calendar Tetris) [Window Seats]<br>Find the log (fetch) [Pilot's Log]                                                       |       | 38 PP, Reputation 40, power 12 and rules 12                        |
| **Thu: Peak**         | Four pads live (Cable Connect, Gearhart)<br>Lost stroller (fetch)<br>Priority list (Inbox Sort)<br>Sum the delays (Spreadsheet Sum)                | City hall link, 15:00, Office, Tally invites      | Cheer the belt team (talk, Bo)<br>Ask no questions (talk) [Favors]<br>Tune the rotor (Stapler Timing) [Workshop]<br>Set the tables (Calendar Tetris) [Lounge]<br>Check stamps (Spot the Typo) [Audit]<br>Note the blink (Meeting Memory) [Signal Lamps]<br>Fill the gaps (Meeting Memory) [Pilot's Log]                                              |       | 38 PP, Reputation 47, power 18 and rules 18                        |
| **Fri: Fireworks**    | Last wave (Calendar Tetris)<br>Clear the roof (fetch)<br>Final manifest (Spreadsheet Sum)<br>Night report (Spot the Typo)                          | Stand down, 14:00, Tower desk, Chief Ora invites  | Share the cake (talk)<br>Walk her up (fetch) [Regulars]<br>Call it in (talk) [Favors]<br>Test hum (Cable Connect) [Workshop]<br>Buy lunch (Coffee Run) [Belt Team]<br>Greet (talk) [Lounge]<br>Sign (talk) [Audit]<br>Count the cushions (Spreadsheet Sum) [Window Seats]<br>Report it (Spot the Typo) [Signal Lamps]<br>Fly it (talk) [Pilot's Log] |       | 38 PP, Reputation 54, power 22 and rules 22, finish “Night report” |

**Paths** (each an epic of three steps; the marker in the table says which): Regulars, with Mrs. Yarrow; Favors, with Sable; Workshop, with Gearhart; Belt Team, with Bo; Lounge, with Lumi; Audit, with Tally; Window Seats, with Lumi; Signal Lamps, with Vesper; Pilot's Log, with Zip.

**The choice and the endings.** On Thursday you choose what gets the last pad.

| Headline      | When               | EP / PP multiplier |
| ------------- | ------------------ | ------------------ |
| Everyone Home | kept a pad free    | 2.0 / 2.0          |
| Full Boards   | sold every pad     | 1.8 / 2.2          |
| Delayed       | missed the meeting | 1.0 / 1.0          |

## Scenario 2: Lost Luggage (Extreme)

A cello, a wedding dress and a very small robot are each on the wrong flight.

- **Role:** Baggage chief. **Opens** after “Festival Rush” is passed.
- **Start:** Reputation 27, minimum Reputation 22. Social goals use **skill** and **vibe**.

| Day               | Main tasks                                                                                                                                                       | Meeting                                         | Optional                                                                                                                                                                                                                                                                                                                                                                           | Opens | To pass the day                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------- |
| **Mon: Missing**  | Take the claims (Inbox Sort)<br>Calm the cellist (talk, Mrs. Yarrow)<br>Read the tags (Spreadsheet Sum, Bo)<br>Search lost property (fetch)                      |                                                 | Tea (Coffee Run, Lumi)<br>Shelve umbrellas (fetch) [Lost and Found]<br>Pull stubs (fetch, Tally) [Paper Trail]<br>Find the hat (fetch, Vesper) [Hat Box]                                                                                                                                                                                                                           |       | 24 PP, Reputation 29                                                  |
| **Tue: Cello**    | Trace the belt (Cable Connect, Gearhart)<br>Recall the faces (Meeting Memory, Vesper)<br>Fetch from Gate B (fetch)<br>Reprint tags (Copier Jam)                  | Claims review, 11:00, Records, Tally invites    | Ask Sable (talk, Sable)<br>Find a battery (fetch) [Robot's Friend]<br>Borrow a cart (fetch) [Favors Again]<br>Read the rules (quiz) [Small Print]                                                                                                                                                                                                                                  |       | 38 PP, Reputation 34, skill 8 and vibe 8                              |
| **Wed: Dress**    | Check the cold store (fetch, Bo)<br>Match the manifest (Spreadsheet Sum, Tally)<br>Reroute the flight (Calendar Tetris, Zip)<br>Press the dress (Stapler Timing) | Wedding call, 14:00, Lounge, Lumi invites       | Flowers (fetch)<br>Log them (Inbox Sort) [Lost and Found]<br>Fetch a chair (fetch, Mrs. Yarrow) [Cello Lessons]<br>Add them (Spreadsheet Sum) [Paper Trail]<br>Lock the gates (fetch, Vesper) [Night Belt]<br>Check the tag (Spot the Typo) [Hat Box]<br>Rescue the cake (fetch) [Cold Chain]                                                                                      |       | 38 PP, Reputation 40, skill 12 and vibe 12                            |
| **Thu: Robot**    | Follow the beeps (Meeting Memory)<br>Charge it (Cable Connect, Gearhart)<br>Carry it up (fetch)<br>Explain it to the tower (talk)                                | Liability, 16:00, Tower desk, Chief Ora invites | Gift wrap (Calendar Tetris)<br>Fit it (Stapler Timing) [Robot's Friend]<br>Listen (talk) [Cello Lessons]<br>Return it (talk) [Favors Again]<br>Test alarms (Cable Connect) [Night Belt]<br>Sort the forms (Inbox Sort) [Small Print]<br>Time it (Stapler Timing) [Cold Chain]                                                                                                      |       | 34 PP, Reputation 47, skill 18 and vibe 18                            |
| **Fri: Delivery** | Cello to pier one (fetch, Zip)<br>Dress to Gate C (fetch, Vesper)<br>Robot to its child (fetch)<br>Close the claims (Spreadsheet Sum)                            | Debrief, 13:00, Records, Tally invites          | Wave them off (talk)<br>Return one (talk) [Lost and Found]<br>Teach it hello (Cable Connect) [Robot's Friend]<br>Remember the tune (Meeting Memory) [Cello Lessons]<br>File (Spot the Typo) [Paper Trail]<br>Pay up (Coffee Run) [Favors Again]<br>Report (talk) [Night Belt]<br>Deliver it (fetch) [Hat Box]<br>Stamp one (talk) [Small Print]<br>Serve (Coffee Run) [Cold Chain] |       | 32 PP, Reputation 54, skill 22 and vibe 22, finish “Close the claims” |

**Paths** (each an epic of three steps; the marker in the table says which): Lost and Found, with Bo; Robot's Friend, with Gearhart; Cello Lessons, with Mrs. Yarrow; Paper Trail, with Tally; Favors Again, with Sable; Night Belt, with Vesper; Hat Box, with Vesper; Small Print, with Tally; Cold Chain, with Lumi.

**The choice and the endings.** On Thursday you decide what goes first on the last flight.

| Headline                     | When                  | EP / PP multiplier |
| ---------------------------- | --------------------- | ------------------ |
| Three Happy Owners           | did all three in turn | 2.2 / 2.0          |
| The Wedding Waits for No One | dress first           | 1.8 / 1.8          |
| Still in Transit             | missed the meeting    | 1.0 / 1.0          |

## Scenario 3: The Mayor's Flight (Extreme)

A departure must stay a surprise, and reporters are working out which gate.

- **Role:** Protocol officer. **Opens** after “Lost Luggage” is passed.
- **Start:** Reputation 27, minimum Reputation 22. Social goals use **rules** and **vibe**.

| Day                 | Main tasks                                                                                                                                           | Meeting                                              | Optional                                                                                                                                                                                                                                                                                                                                              | Opens | To pass the day                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------ |
| **Mon: The secret** | Sealed orders (Inbox Sort)<br>Brief Vesper (talk, Vesper)<br>Quiet route (Calendar Tetris)<br>Sweep Gate C (fetch)                                   |                                                      | Lounge gossip (talk, Lumi)<br>Borrow a hat (fetch, Mrs. Yarrow) [Disguise]<br>Make beds (fetch) [Crew Rest]<br>Unroll it (fetch, Bo) [Red Carpet]                                                                                                                                                                                                     |       | 24 PP, Reputation 29                                               |
| **Tue: Decoys**     | Print decoy passes (Copier Jam)<br>Swap the boards (Spot the Typo, Tally)<br>Fuel the decoy (Cable Connect, Gearhart)<br>Carry the passes (fetch)    | Protocol, 10:00, Office, Chief Ora invites           | Sable's price (talk, Sable)<br>Read their notes (Spot the Typo) [The Press]<br>Check names (Meeting Memory, Vesper) [Manifest Zero]<br>Plan the tour (Calendar Tetris, Lumi) [School Visit]                                                                                                                                                           |       | 38 PP, Reputation 34,                                              |
| **Wed: Reporters**  | Move the lounge (fetch, Lumi)<br>Recall who saw (Meeting Memory)<br>Re-time the flight (Calendar Tetris, Zip)<br>Proof the statement (Spot the Typo) | Press line, 13:00, Gate hall, Tally invites          | Snacks (Coffee Run)<br>Lend a story (talk) [Disguise]<br>Replace a lamp (fetch, Gearhart) [Pad Four]<br>Order meals (Coffee Run) [Crew Rest]<br>Fetch gloves (fetch) [The Driver's Seat]<br>Line the posts (Calendar Tetris) [Red Carpet]<br>Run an errand (fetch, Sable) [Owed]                                                                      |       | 38 PP, Reputation 40, vibe −12 or lower                            |
| **Thu: Leak**       | Find the leak (Spreadsheet Sum, Tally)<br>Intercept the bag (fetch, Bo)<br>Reset the announcer (Cable Connect)<br>Change the pad (talk)              | Change of plan, 15:00, Tower desk, Chief Ora invites | Polish (Stapler Timing)<br>Seat them (Calendar Tetris) [The Press]<br>Wire it (Cable Connect) [Pad Four]<br>Total seats (Spreadsheet Sum) [Manifest Zero]<br>Check the list (Inbox Sort) [The Driver's Seat]<br>Count badges (Spreadsheet Sum) [School Visit]<br>Keep quiet (talk) [Owed]                                                             |       | 34 PP, Reputation 47, vibe −18 or lower                            |
| **Fri: Departure**  | Walk the mayor (fetch)<br>Load the hold (Calendar Tetris, Bo)<br>Power the pad (Cable Connect)<br>The announcement (Spot the Typo)                   | Wheels up, 14:00, Deck, Chief Ora invites            | Cheers (talk)<br>Walk as family (fetch) [Disguise]<br>Feed them (Coffee Run) [The Press]<br>Sign it off (talk) [Pad Four]<br>Wake them (talk) [Crew Rest]<br>Seal it (talk) [Manifest Zero]<br>Start up (Stapler Timing) [The Driver's Seat]<br>Brush it (Stapler Timing) [Red Carpet]<br>Wave them in (talk) [School Visit]<br>Collect (talk) [Owed] |       | 38 PP, Reputation 54, vibe −22 or lower, finish “The announcement” |

**Paths** (each an epic of three steps; the marker in the table says which): Disguise, with Mrs. Yarrow; The Press, with Tally; Pad Four, with Gearhart; Crew Rest, with Lumi; Manifest Zero, with Vesper; The Driver's Seat, with Zip; Red Carpet, with Bo; School Visit, with Lumi; Owed, with Sable.

**The choice and the endings.** On Wednesday you decide what to tell the press.

| Headline      | When                    | EP / PP multiplier |
| ------------- | ----------------------- | ------------------ |
| Not a Word    | kept the secret whole   | 2.2 / 2.0          |
| A Little Wave | let them see one moment | 2.0 / 2.2          |
| Front Page    | missed the meeting      | 1.0 / 1.0          |

## Added while building

- **Monday meetings.** Each scenario also has one on Monday (Surge Briefing, First Claims, Sealed
  Briefing), so that the first day is not mostly idle.
- **Meeting times** are 11:00 or later: the walks are too long for a 10:00 call after the morning
  mail.
- **Late couriers.** Each day one errand arrives at 16:38 (Lost Luggage's Tuesday one a minute later) (20 PP, no objective uses it). It is too
  far to run, so 100 % Completion needs perks: Brisk Walk, Back to Work and Room Hop reach all of
  them.
- **Goals.** The day tables above show the designed goals. The built ones are under Target numbers:
  PP is close to the design, Reputation is higher and the social goals are lower, because a few
  people give each capital and unlucky weeks could not reach the designed values.

- **Friday bonus:** besides the extra PP, clear one whole story by the end of Friday for more EP:
  Belt Team (Festival Rush), Lost and Found (Lost Luggage), Red Carpet (The Mayor's Flight).
  Missing it never fails the day.
- **Furniture:** every piece is Skyport's own model; none is shared with another world.

## Task mix

The week is overlapping meetings as gate calls, long routes and timed minigames. Quizzes are few. Counted over all three scenarios, without meetings and objects:

| Kind            | Tasks |
| --------------- | ----- |
| fetch           | 42    |
| talk            | 31    |
| Cable Connect   | 13    |
| Calendar Tetris | 13    |
| Spreadsheet Sum | 12    |
| Spot the Typo   | 10    |
| Coffee Run      | 9     |
| Inbox Sort      | 8     |
| Stapler Timing  | 8     |
| Meeting Memory  | 7     |
| Copier Jam      | 3     |
| quiz            | 1     |

## Target numbers

Built goals, as `Reputation / first capital / second capital` to pass each day. The PP goals are 24
on Monday and 38 on the other days (34 and 32 on Lost Luggage's Thursday and Friday, 34 on The
Mayor's Flight's Thursday).

| Scenario           | Capitals     | Mon | Tue        | Wed         | Thu         | Fri         |
| ------------------ | ------------ | --- | ---------- | ----------- | ----------- | ----------- |
| Festival Rush      | power, rules | 29  | 37 / 8 / 4 | 43 / 12 / 4 | 52 / 15 / 7 | 58 / 16 / 7 |
| Lost Luggage       | skill, vibe  | 28  | 36 / 8 / 4 | 42 / 12 / 6 | 50 / 17 / 9 | 56 / 17 / 9 |
| The Mayor's Flight | rules, vibe  | 29  | 37 / 4 / 5 | 42 / 4 / 7  | 49 / 7 / 10 | 55 / 7 / 11 |

Measured with `npm run difficulty`, 12 seeds for each of the 4 characters. The level's targets are
idle 22 to 29 %, average player passes 25 to 50 %, careless near 0 %.

| Scenario           | Idle, average | Passes first time: perfect / average / careless |
| ------------------ | ------------- | ----------------------------------------------- |
| Festival Rush      | 25 %          | 100 / 27 / 0 %                                  |
| Lost Luggage       | 27 %          | 96 / 29 / 13 %                                  |
| The Mayor's Flight | 28 %          | 98 / 52 / 0 %                                   |

The first scenario is passable without perks. With all work and the three perks above, a perfect
player reaches 100 % Completion with the best-paying ending (tested). A perfect player misses a
day in a few weeks out of a hundred on an unlucky run of social answers.

<!-- standing:begin (written by test/e2e/standing-docs.test.ts) -->

## Reputation and social capital

Where each comes from, scenario by scenario. The shared rules and perks are in
[story worlds](story-worlds.md#reputation-and-social-capital).

### Ep. 1: Festival Rush (extreme)

Starts at Reputation 27, minimum 22. The highest goals ask Reputation 58, Power 16, Rules 7.

| Source             | What one gives                                                                             | In this week                   |
| ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1                               | 19 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick | up to 5 asked                  |
| Social questions   | one color, −10 to +10                                                                      | up to 9 (1 each from 9 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                   | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors                                            | repeatable, from 9 people      |

Favors for this week's colors: Power from Chief, Zip, Sable, Bo; Rules from Chief, Tally, Vesper.

### Ep. 2: Lost Luggage (extreme)

Starts at Reputation 27, minimum 22. The highest goals ask Reputation 56, Skill 17, Vibe 9.

| Source             | What one gives                                                                             | In this week                   |
| ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1                               | 19 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick | up to 5 asked                  |
| Social questions   | one color, −10 to +10                                                                      | up to 9 (1 each from 9 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                   | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors                                            | repeatable, from 9 people      |

Favors for this week's colors: Skill from Gearhart, Sable, Tally; Vibe from Lumi, Bo.

### Ep. 3: The Mayor's Flight (extreme)

Starts at Reputation 27, minimum 22. The highest goals ask Reputation 55, Vibe −11 or lower.

| Source             | What one gives                                                                                              | In this week                   |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1                                                | 15 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick                  | up to 5 asked                  |
| Social questions   | one color, −10 to +10                                                                                       | up to 9 (1 each from 9 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                                    | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors; on a color a goal wants low it takes that much off instead | repeatable, from 9 people      |

Favors for this week's colors: Vibe down from Lumi, Bo.

<!-- standing:end -->

## The look of each week

The building above is week one's. Weeks two and three change it (`tools/worlds/skyport-nine/looks.mjs`).

| Week               | Starting room (arrivals hall)                                                                                                                                     | Rest of the floor | Through the week                                          |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | --------------------------------------------------------- |
| Festival Rush      | As built                                                                                                                                                          | As built          | The passenger chart, fireworks, then confetti and bunting |
| Lost Luggage       | Lost-bag plum. The pylon is at the west end; luggage carts, a rack and lockers of unclaimed bags; the route plan on the floor and last week's rosette on the wall | As built          | Tags without bags from Wednesday                          |
| The Mayor's Flight | State crimson and gold. The pylon is further in; a red carpet, a second tree and a kiosk; a farewell banner                                                       | As built          | Reporters in the lounge from Wednesday                    |

## Music brief

The world plays its own song, “Departure Chime”, made by Claude in code
(`tools/make-world-music.mjs`). Tracks made from the
[music prompts](../../prompts/scenario-music.md#skyport-nine) can replace it.
