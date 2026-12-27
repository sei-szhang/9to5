# Skyport Nine: world design

- **Status:** design approved by the human on 2026-12-27. **Not built.**
- **World folder:** `content/story/skyport-nine/`. **Style:** `"style": "cyber"`. **Days:** `"days": 5` (Monday to Friday).
- **Difficulty:** Extreme, Extreme, Extreme.
- **Shared rules:** [Story worlds](story-worlds.md): points, objectives, targets, perks and how to build. They are not repeated here.

## The idea

A rooftop terminal for flying taxis in a neon city, on the busiest week of the year. The announcer system is polite, automated and wrong about once an hour. You keep people, bags and aircraft going the right way.

**Tone:** bright, brisk and kind. Delays are the only danger. No crashes, no weapons, no security threats.

## Characters

| Character | Looks                                  | `adjust`            |
| --------- | -------------------------------------- | ------------------- |
| Ari Tan   | medium, neon-blue fringe, black jacket | none                |
| Mika Oren | tall, white braids, silver coat        | power +10, vibe -5  |
| Juno Vale | short, buzz cut, pink hoodie           | vibe +10, rules -5  |
| Rafi Khan | broad, beard, orange vest              | rules +10, skill -5 |

## People

The names below are the ones the tables use. All are invented.

| Name      | Type       | Job            | Where      | What they care about  |
| --------- | ---------- | -------------- | ---------- | --------------------- |
| Chief Ora | Captain    | Tower chief    | Tower desk | The schedule          |
| Zip       | Driver     | Pilot          | Pier one   | Leaving now           |
| Lumi      | Host       | Lounge host    | Lounge     | Nobody waiting hungry |
| Gearhart  | Expert     | Mechanic       | Hangar     | Torque                |
| Sable     | Strategist | Fixer          | Kiosk row  | Favors owed           |
| Quill     | Auditor    | Compliance     | Records    | The manifest matching |
| Bo        | Champion   | Baggage lead   | Belt hall  | The team              |
| Mrs. Pell | Regular    | Frequent flyer | Lounge     | Her usual seat        |
| Vesper    | Keeper     | Gate officer   | Gate desk  | Boarding order        |

## Building

Four large floors, each its own shape, around lifts and a stair that serve them all. The far gate is always far. Plan coordinates: x to the right, y downwards, from the top left corner. Stairs and lift sit at the same place on every floor they serve. Corridors are 3 m wide where there are any, so that the game does not enlarge the plan.

### 1. Baggage: the grid

Straight belt aisles in a grid.

Footprint 50 × 36 m.

| Room           | x, y (m) | Width × depth (m) | Door to       | For                  |
| -------------- | -------- | ----------------- | ------------- | -------------------- |
| Arrivals hall  | 0, 0     | 50 × 6            |               | Start desk and doors |
| West aisle     | 0, 6     | 3 × 30            | Arrivals hall | Corridor             |
| Belt hall      | 3, 6     | 30 × 14           | West aisle    | Sorting belts        |
| Lift and stair | 33, 6    | 6 × 8             | Arrivals hall | Up                   |
| Cold store     | 39, 6    | 11 × 14           | Arrivals hall | Perishables          |
| Lost property  | 3, 20    | 14 × 16           | West aisle    | Shelves              |
| Hangar         | 17, 20   | 33 × 16           | Lost property | Aircraft being fixed |

### 2. Concourse: the ring

A ring concourse from radius 9 to 18 m around an open atrium, cut into sectors. Draw the circles as 32 short straight walls. The atrium is a void.

| Room           | Ring (inner to outer radius, m) | Angles (degrees) | Door to        | For            |
| -------------- | ------------------------------- | ---------------- | -------------- | -------------- |
| Lift and stair | 9 to 18                         | 0 to 30          | East concourse | Up and down    |
| East concourse | 9 to 13                         | 30 to 180        |                | Walkway        |
| West concourse | 9 to 13                         | 180 to 360       | East concourse | Walkway        |
| Kiosk row      | 13 to 18                        | 30 to 110        | East concourse | Shops          |
| Lounge         | 13 to 18                        | 110 to 180       | East concourse | Seats and food |
| Records        | 13 to 18                        | 180 to 230       | West concourse | Manifests      |
| Office         | 13 to 18                        | 230 to 290       | West concourse | Mail           |
| Clinic bench   | 13 to 18                        | 290 to 360       | West concourse | A sit down     |

### 3. Gates: the piers

A central hall with three long piers that bend. Draw each bend as short straight walls; the table gives the rectangle each part fits in.

Footprint 50 × 36 m.

| Room           | x, y (m) | Width × depth (m) | Door to    | For                      |
| -------------- | -------- | ----------------- | ---------- | ------------------------ |
| Gate hall      | 20, 12   | 12 × 12           |            | Boards and the gate desk |
| Lift and stair | 32, 14   | 6 × 8             | Gate hall  | Up and down              |
| Pier one       | 0, 16    | 20 × 4            | Gate hall  | Bends north at the end   |
| Gate A         | 0, 8     | 8 × 8             | Pier one   | Aircraft stand           |
| Pier two       | 24, 0    | 4 × 12            | Gate hall  | Bends east               |
| Gate B         | 28, 0    | 9 × 8             | Pier two   | Aircraft stand           |
| Pier three     | 24, 24   | 4 × 8             | Gate hall  | Bends south              |
| Gate C         | 28, 28   | 12 × 8            | Pier three | VIP stand                |

### 4. Roof: the pads

Open deck, few walls.

Footprint 50 × 36 m.

| Room           | x, y (m) | Width × depth (m) | Door to        | For               |
| -------------- | -------- | ----------------- | -------------- | ----------------- |
| Deck           | 0, 0     | 30 × 36           |                | Four landing pads |
| Lift and stair | 30, 14   | 6 × 8             | Deck           | Down              |
| Tower desk     | 36, 8    | 10 × 10           | Lift and stair | The tower         |
| Weather mast   | 36, 18   | 10 × 10           | Lift and stair | Instruments       |

## Starting point

The dispatch pylon stands where the computer would, and works the same way ([Story worlds](story-worlds.md#starting-points)).

- **Object:** dispatch pylon: a slim glowing post that throws a holographic board above a ring-shaped counter.
- **Its desktop is called:** Tower Console.

| Usual name | Name in this world |
| ---------- | ------------------ |
| Inbox      | Calls              |
| Help!      | Flight Rules       |
| AI Chat    | Co-pilot           |
| Map        | Deck Chart         |
| Tasks      | Manifest           |
| Calendar   | Departures         |
| Directory  | Crew               |
| Me         | Crew Pass          |
| Leave Work | Clock Off          |

## Things to find and play

- **Collectibles, "The boarding stubs":** eight stubs: the first flight, the dog's ticket, seat zero, the fog night, the wedding party, the cancelled comet tour, a child's drawing pass, the chief's own first ride. One to a room, spread over every floor.
- **Pictures with a clue:** a departures board photo with a gate that no longer exists, the lounge's seating chart, and a mechanic's sketch of which pad hums.
- **Objects with games:** the charging bay (Cable Connect, Hangar); the belt planner (Calendar Tetris, Belt hall); the snack counter (Coffee Run, Lounge); the manifest terminal (Spreadsheet Sum, Records).
- **Minigame words:** Calendar Tetris is "Load the hold", Coffee Run "Lounge orders", Cable Connect "Charge the pad".

## Scenario 1: Festival Rush (Extreme)

The festival brings three times the passengers, and every crew wants you at once.

- **Role:** Dispatcher. **Open** from the start.
- **Start:** Reputation 27, minimum Reputation 22, Help every 8 hours. Social goals use **power** and **rules**.

| Day                   | Main tasks                                                                                                                                       | Meeting                                           | Optional                                                                                                                                                                                                                                                                                                                                             | Opens | To pass the day                                                    |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------ |
| **Mon: Surge**        | Read the roster (Inbox Sort)<br>Pad two power (Cable Connect, Gearhart)<br>Seat Mrs. Pell (talk, Mrs. Pell)<br>Board the first (fetch, Vesper)   |                                                   | Snack run (Coffee Run, Lumi)<br>Tag bags (fetch)<br>Find her cushion (fetch) [Regulars]<br>Fix the belt (Copier Jam, Bo) [Belt Team]<br>Wash the windows (fetch) [Window Seats]                                                                                                                                                                      |       | 24 PP, Reputation 29                                               |
| **Tue: Stacked**      | Reroute Zip (Calendar Tetris, Zip)<br>Bags to Gate A (fetch)<br>Count the manifest (Spreadsheet Sum, Quill)<br>Charger fault (Cable Connect)     | Surge plan, 10:00, Tower desk, Chief Ora invites  | Owe Sable (talk, Sable)<br>Deliver a parcel (fetch) [Favors]<br>Count cups (Spreadsheet Sum, Lumi) [Lounge]<br>Test the lamps (Cable Connect, Vesper) [Signal Lamps]                                                                                                                                                                                 |       | 38 PP, Reputation 34, power 8 and rules 8                          |
| **Wed: Double calls** | Gate B swap (fetch, Vesper)<br>Rebalance the hold (Calendar Tetris, Bo)<br>Fix the announcer (Spot the Typo)<br>Quick turn (Stapler Timing, Zip) | Pilots' call, 13:00, Gate hall, Chief Ora invites | Lounge orders (Coffee Run)<br>Hold her seat (talk) [Regulars]<br>Fetch torque key (fetch, Gearhart) [Workshop]<br>Sort the tags (Inbox Sort) [Belt Team]<br>Pull records (fetch, Quill) [Audit]<br>Seat the school trip (Calendar Tetris) [Window Seats]<br>Find the log (fetch) [Pilot's Log]                                                       |       | 38 PP, Reputation 40, power 12 and rules 12                        |
| **Thu: Peak**         | Four pads live (Cable Connect, Gearhart)<br>Lost stroller (fetch)<br>Priority list (Inbox Sort)<br>Sum the delays (Spreadsheet Sum)              | City hall link, 15:00, Office, Quill invites      | Cheer the belt team (talk, Bo)<br>Ask no questions (talk) [Favors]<br>Tune the rotor (Stapler Timing) [Workshop]<br>Set the tables (Calendar Tetris) [Lounge]<br>Check stamps (Spot the Typo) [Audit]<br>Note the blink (Meeting Memory) [Signal Lamps]<br>Fill the gaps (Meeting Memory) [Pilot's Log]                                              |       | 38 PP, Reputation 47, power 18 and rules 18                        |
| **Fri: Fireworks**    | Last wave (Calendar Tetris)<br>Clear the roof (fetch)<br>Final manifest (Spreadsheet Sum)<br>Night report (Spot the Typo)                        | Stand down, 14:00, Tower desk, Chief Ora invites  | Share the cake (talk)<br>Walk her up (fetch) [Regulars]<br>Call it in (talk) [Favors]<br>Test hum (Cable Connect) [Workshop]<br>Buy lunch (Coffee Run) [Belt Team]<br>Greet (talk) [Lounge]<br>Sign (talk) [Audit]<br>Count the cushions (Spreadsheet Sum) [Window Seats]<br>Report it (Spot the Typo) [Signal Lamps]<br>Fly it (talk) [Pilot's Log] |       | 38 PP, Reputation 54, power 22 and rules 22, finish “Night report” |

**Paths** (each an epic of three steps; the marker in the table says which): Regulars, with Mrs. Pell; Favors, with Sable; Workshop, with Gearhart; Belt Team, with Bo; Lounge, with Lumi; Audit, with Quill; Window Seats, with Lumi; Signal Lamps, with Vesper; Pilot's Log, with Zip.

**The choice and the endings.** On Thursday you choose what gets the last pad.

| Headline      | When               | EP / PP multiplier |
| ------------- | ------------------ | ------------------ |
| Everyone Home | kept a pad free    | 2.0 / 2.0          |
| Full Boards   | sold every pad     | 1.8 / 2.2          |
| Delayed       | missed the meeting | 1.0 / 1.0          |

## Scenario 2: Lost Luggage (Extreme)

A cello, a wedding dress and a very small robot are each on the wrong flight.

- **Role:** Baggage chief. **Opens** after “Festival Rush” is passed.
- **Start:** Reputation 27, minimum Reputation 22, Help every 8 hours. Social goals use **skill** and **vibe**.

| Day               | Main tasks                                                                                                                                                       | Meeting                                         | Optional                                                                                                                                                                                                                                                                                                                                                                           | Opens | To pass the day                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------- |
| **Mon: Missing**  | Take the claims (Inbox Sort)<br>Calm the cellist (talk, Mrs. Pell)<br>Read the tags (Spreadsheet Sum, Bo)<br>Search lost property (fetch)                        |                                                 | Tea (Coffee Run, Lumi)<br>Shelve umbrellas (fetch) [Lost and Found]<br>Pull stubs (fetch, Quill) [Paper Trail]<br>Find the hat (fetch, Vesper) [Hat Box]                                                                                                                                                                                                                           |       | 24 PP, Reputation 29                                                  |
| **Tue: Cello**    | Trace the belt (Cable Connect, Gearhart)<br>Recall the faces (Meeting Memory, Vesper)<br>Fetch from Gate B (fetch)<br>Reprint tags (Copier Jam)                  | Claims review, 11:00, Records, Quill invites    | Ask Sable (talk, Sable)<br>Find a battery (fetch) [Robot's Friend]<br>Borrow a cart (fetch) [Favors Again]<br>Read the rules (quiz) [Small Print]                                                                                                                                                                                                                                  |       | 38 PP, Reputation 34, skill 8 and vibe 8                              |
| **Wed: Dress**    | Check the cold store (fetch, Bo)<br>Match the manifest (Spreadsheet Sum, Quill)<br>Reroute the flight (Calendar Tetris, Zip)<br>Press the dress (Stapler Timing) | Wedding call, 14:00, Lounge, Lumi invites       | Flowers (fetch)<br>Log them (Inbox Sort) [Lost and Found]<br>Fetch a chair (fetch, Mrs. Pell) [Cello Lessons]<br>Add them (Spreadsheet Sum) [Paper Trail]<br>Lock the gates (fetch, Vesper) [Night Belt]<br>Check the tag (Spot the Typo) [Hat Box]<br>Rescue the cake (fetch) [Cold Chain]                                                                                        |       | 38 PP, Reputation 40, skill 12 and vibe 12                            |
| **Thu: Robot**    | Follow the beeps (Meeting Memory)<br>Charge it (Cable Connect, Gearhart)<br>Carry it up (fetch)<br>Explain it to the tower (talk)                                | Liability, 16:00, Tower desk, Chief Ora invites | Gift wrap (Calendar Tetris)<br>Fit it (Stapler Timing) [Robot's Friend]<br>Listen (talk) [Cello Lessons]<br>Return it (talk) [Favors Again]<br>Test alarms (Cable Connect) [Night Belt]<br>Sort the forms (Inbox Sort) [Small Print]<br>Time it (Stapler Timing) [Cold Chain]                                                                                                      |       | 34 PP, Reputation 47, skill 18 and vibe 18                            |
| **Fri: Delivery** | Cello to pier one (fetch, Zip)<br>Dress to Gate C (fetch, Vesper)<br>Robot to its child (fetch)<br>Close the claims (Spreadsheet Sum)                            | Debrief, 13:00, Records, Quill invites          | Wave them off (talk)<br>Return one (talk) [Lost and Found]<br>Teach it hello (Cable Connect) [Robot's Friend]<br>Remember the tune (Meeting Memory) [Cello Lessons]<br>File (Spot the Typo) [Paper Trail]<br>Pay up (Coffee Run) [Favors Again]<br>Report (talk) [Night Belt]<br>Deliver it (fetch) [Hat Box]<br>Stamp one (talk) [Small Print]<br>Serve (Coffee Run) [Cold Chain] |       | 32 PP, Reputation 54, skill 22 and vibe 22, finish “Close the claims” |

**Paths** (each an epic of three steps; the marker in the table says which): Lost and Found, with Bo; Robot's Friend, with Gearhart; Cello Lessons, with Mrs. Pell; Paper Trail, with Quill; Favors Again, with Sable; Night Belt, with Vesper; Hat Box, with Vesper; Small Print, with Quill; Cold Chain, with Lumi.

**The choice and the endings.** On Thursday you decide what goes first on the last flight.

| Headline                     | When                  | EP / PP multiplier |
| ---------------------------- | --------------------- | ------------------ |
| Three Happy Owners           | did all three in turn | 2.2 / 2.0          |
| The Wedding Waits for No One | dress first           | 1.8 / 1.8          |
| Still in Transit             | missed the meeting    | 1.0 / 1.0          |

## Scenario 3: The Mayor's Flight (Extreme)

A departure must stay a surprise, and reporters are working out which gate.

- **Role:** Protocol officer. **Opens** after “Lost Luggage” is passed.
- **Start:** Reputation 27, minimum Reputation 22, Help every 8 hours. Social goals use **rules** and **vibe**.

| Day                 | Main tasks                                                                                                                                           | Meeting                                              | Optional                                                                                                                                                                                                                                                                                                                                              | Opens | To pass the day                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------- |
| **Mon: The secret** | Sealed orders (Inbox Sort)<br>Brief Vesper (talk, Vesper)<br>Quiet route (Calendar Tetris)<br>Sweep Gate C (fetch)                                   |                                                      | Lounge gossip (talk, Lumi)<br>Borrow a hat (fetch, Mrs. Pell) [Disguise]<br>Make beds (fetch) [Crew Rest]<br>Unroll it (fetch, Bo) [Red Carpet]                                                                                                                                                                                                       |       | 24 PP, Reputation 29                                                  |
| **Tue: Decoys**     | Print decoy passes (Copier Jam)<br>Swap the boards (Spot the Typo, Quill)<br>Fuel the decoy (Cable Connect, Gearhart)<br>Carry the passes (fetch)    | Protocol, 10:00, Office, Chief Ora invites           | Sable's price (talk, Sable)<br>Read their notes (Spot the Typo) [The Press]<br>Check names (Meeting Memory, Vesper) [Manifest Zero]<br>Plan the tour (Calendar Tetris, Lumi) [School Visit]                                                                                                                                                           |       | 38 PP, Reputation 34, rules 8 and vibe 8                              |
| **Wed: Reporters**  | Move the lounge (fetch, Lumi)<br>Recall who saw (Meeting Memory)<br>Re-time the flight (Calendar Tetris, Zip)<br>Proof the statement (Spot the Typo) | Press line, 13:00, Gate hall, Quill invites          | Snacks (Coffee Run)<br>Lend a story (talk) [Disguise]<br>Replace a lamp (fetch, Gearhart) [Pad Four]<br>Order meals (Coffee Run) [Crew Rest]<br>Fetch gloves (fetch) [The Driver's Seat]<br>Line the posts (Calendar Tetris) [Red Carpet]<br>Run an errand (fetch, Sable) [Owed]                                                                      |       | 38 PP, Reputation 40, rules 12 and vibe 12                            |
| **Thu: Leak**       | Find the leak (Spreadsheet Sum, Quill)<br>Intercept the bag (fetch, Bo)<br>Reset the announcer (Cable Connect)<br>Change the pad (talk)              | Change of plan, 15:00, Tower desk, Chief Ora invites | Polish (Stapler Timing)<br>Seat them (Calendar Tetris) [The Press]<br>Wire it (Cable Connect) [Pad Four]<br>Total seats (Spreadsheet Sum) [Manifest Zero]<br>Check the list (Inbox Sort) [The Driver's Seat]<br>Count badges (Spreadsheet Sum) [School Visit]<br>Keep quiet (talk) [Owed]                                                             |       | 34 PP, Reputation 47, rules 18 and vibe 18                            |
| **Fri: Departure**  | Walk the mayor (fetch)<br>Load the hold (Calendar Tetris, Bo)<br>Power the pad (Cable Connect)<br>The announcement (Spot the Typo)                   | Wheels up, 14:00, Deck, Chief Ora invites            | Cheers (talk)<br>Walk as family (fetch) [Disguise]<br>Feed them (Coffee Run) [The Press]<br>Sign it off (talk) [Pad Four]<br>Wake them (talk) [Crew Rest]<br>Seal it (talk) [Manifest Zero]<br>Start up (Stapler Timing) [The Driver's Seat]<br>Brush it (Stapler Timing) [Red Carpet]<br>Wave them in (talk) [School Visit]<br>Collect (talk) [Owed] |       | 38 PP, Reputation 54, rules 22 and vibe 22, finish “The announcement” |

**Paths** (each an epic of three steps; the marker in the table says which): Disguise, with Mrs. Pell; The Press, with Quill; Pad Four, with Gearhart; Crew Rest, with Lumi; Manifest Zero, with Vesper; The Driver's Seat, with Zip; Red Carpet, with Bo; School Visit, with Lumi; Owed, with Sable.

**The choice and the endings.** On Wednesday you decide what to tell the press.

| Headline      | When                    | EP / PP multiplier |
| ------------- | ----------------------- | ------------------ |
| Not a Word    | kept the secret whole   | 2.2 / 2.0          |
| A Little Wave | let them see one moment | 2.0 / 2.2          |
| Front Page    | missed the meeting      | 1.0 / 1.0          |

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

Measure with `npm run difficulty` and tune the goals above until they fit. The goals are starting values.

| Scenario           | Level   | PP in main tasks and meetings | PP in optional tasks | Idle, average player | Passes first time: average / careless |
| ------------------ | ------- | ----------------------------- | -------------------- | -------------------- | ------------------------------------- |
| Festival Rush      | Extreme | 222                           | 244                  | 22 to 29 %           | 25 to 50 % / near 0 %                 |
| Lost Luggage       | Extreme | 208                           | 236                  | 22 to 29 %           | 25 to 50 % / near 0 %                 |
| The Mayor's Flight | Extreme | 216                           | 232                  | 22 to 29 %           | 25 to 50 % / near 0 %                 |

**Needs first:** the `extreme` level in the format ([Story worlds](story-worlds.md#game-changes-needed)).

## Music brief

The human will generate the theme. Until the track arrives, use the built-in track “Arrival at Desk Four”. Paste everything between the two lines into an AI that makes audio.

---

Compose the theme of **Skyport Nine**, a friendly video game about a week of work. You dispatch a rooftop air-taxi terminal in a neon city during its busiest week, running between floors as calls overlap.

**Feeling and style:** Bright synthwave with a calm pulse: warm analog pads, a plucked arpeggio, soft four-on-the-floor kick and a little vocoder-free chime motif like a departure announcement, about 108 BPM. Instrumental only: no vocals, spoken words, humming, whistling or sampled voices.

**Shape:** start straight on the theme with no intro. A first part, a softer second part, then the first again with one new color. It must loop seamlessly: no fade, no final chord, no silence at either end. It plays for minutes while someone reads and thinks, so keep it gentle, with no loud hits or big build-ups.

**File:** 60 to 90 seconds, MP3, 44.1 kHz, stereo, 128 kbps constant, about -18 LUFS, peaks below -1 dBFS. File name: `skyport-nine.mp3`

---
