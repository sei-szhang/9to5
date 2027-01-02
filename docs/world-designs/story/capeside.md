# Capeside Support: world design

- **Status:** design approved by the human on 2026-12-27. **Built** (`node tools/build-world.mjs capeside`).
- **World folder:** `content/story/capeside/`. **Style:** `"style": "comic"`. **Days:** `"days": 5` (Monday to Friday).
- **Difficulty:** Medium, Hard, Hard.
- **Shared rules:** [Story worlds](story-worlds.md): points, objectives, targets, perks and how to build. They are not repeated here.

**Contents:** [The idea](#the-idea) · [Characters](#characters) · [People](#people) ·
[Building](#building) · [What sets it apart](#what-sets-it-apart) ·
[Starting point](#starting-point) · [Things to find and play](#things-to-find-and-play) ·
[Scenario 1: Gadget Monday (Medium)](#scenario-1-gadget-monday-medium) ·
[Scenario 2: Secret Identities (Hard)](#scenario-2-secret-identities-hard) ·
[Scenario 3: The Villain's Intern (Hard)](#scenario-3-the-villains-intern-hard) ·
[Meetings, errands and locks](#meetings-errands-and-locks) · [Task mix](#task-mix) ·
[Target numbers](#target-numbers) ·
[Reputation and social capital](#reputation-and-social-capital) ·
[The look of each week](#the-look-of-each-week) · [Music brief](#music-brief)

## The idea

Somebody has to run the help desk at a superhero headquarters. Capes snag in the printer, the shrink ray is stuck on small and the heroes are very sensitive about it. You fix the gear where it breaks and keep its owners calm.

**Tone:** bright, silly and affectionate. Nobody gets hurt: the worst a gadget does is turn something purple.

## Characters

| Character   | Looks                            | `adjust`            |
| ----------- | -------------------------------- | ------------------- |
| Sam Kestrel | medium, black quiff, blue hoodie | none                |
| Ola Bright  | short, red bob, yellow shirt     | vibe +10, skill -5  |
| Jun Mirelle | tall, silver streak, grey suit   | rules +10, vibe -5  |
| Bas Herrera | broad, shaved, green tee         | skill +10, power -5 |

## People

The names below are the ones the tables use. All are invented.

| Name             | Type     | Job             | Where       | What they care about       |
| ---------------- | -------- | --------------- | ----------- | -------------------------- |
| Captain Meridian | Captain  | Team leader     | Hero lounge | Posing while being briefed |
| Dr. Fizz         | Expert   | Gadget inventor | Lab         | The gadget, not the user   |
| Tuck             | Champion | Sidekick        | Vehicle bay | Promotion                  |
| Nan Ledger       | Auditor  | Accounts        | Call desk   | Who pays for the wall      |
| The Gust         | Driver   | Fastest hero    | Rooftop     | Why is this not done       |
| Marigold         | Host     | Reception       | Call desk   | Everyone's birthday        |
| Stone            | Keeper   | Security        | Vault       | Badges, worn visibly       |
| Mothwing         | Diplomat | Retired hero    | Hero lounge | How it was in the old days |

## Building

Built 1.145 times as large as planned here, 1800 m² in all ([sizes](story-worlds.md#sizes)).

A narrow tower on one lift and one stair, with a different plan on every floor. Plan coordinates: x to the right, y downwards, from the top left corner. Stairs and lift sit at the same place on every floor they serve. The "Lift and stair" rows below are two rooms, a lift (the north 6.25 × 2.5 m) and the stairs (the south
6.25 × 2.5 m), both opening onto the floor's open room. On the round floor the ring holds the lift at 38 to 79
degrees and the stairs at 79 to 101, facing due east so that the flight fits. The open rooms (bay, call desk, lab, lounge, deck) have no door.

### 1. Vehicle bay

One open garage with two small rooms.

Footprint 20 × 15 m.

| Room           | x, y (m)  | Width × depth (m) | Door to     | For                         |
| -------------- | --------- | ----------------- | ----------- | --------------------------- |
| Vehicle bay    | 0, 0      | 13.75 × 15        |             | The hero van and a jet bike |
| Lift and stair | 13.75, 0  | 6.25 × 5          | Vehicle bay | Up                          |
| Tool store     | 13.75, 5  | 6.25 × 5          | Vehicle bay | Spares                      |
| Fuel cupboard  | 13.75, 10 | 6.25 × 5          | Vehicle bay | Odd smells                  |

### 2. Call desk

A front desk and a row of little booths.

Footprint 20 × 15 m.

| Room           | x, y (m) | Width × depth (m) | Door to   | For                      |
| -------------- | -------- | ----------------- | --------- | ------------------------ |
| Call desk      | 0, 0     | 13.75 × 10        |           | Your start desk and mail |
| Lift and stair | 13.75, 0 | 6.25 × 5          | Call desk | Up and down              |
| Booth one      | 0, 10    | 5 × 5             | Call desk | Private complaints       |
| Booth two      | 5, 10    | 5 × 5             | Call desk | Accounts                 |
| Booth three    | 10, 10   | 5 × 5             | Call desk | Phone                    |
| Post nook      | 13.75, 5 | 6.25 × 5          | Call desk | Fan mail                 |

### 3. Lab maze

Small rooms that open into one another, with no corridor.

Footprint 20 × 15 m.

| Room           | x, y (m)  | Width × depth (m) | Door to   | For              |
| -------------- | --------- | ----------------- | --------- | ---------------- |
| Lift and stair | 13.75, 0  | 6.25 × 5          | Lab       | Up and down      |
| Lab            | 7.5, 0    | 6.25 × 8.75       |           | Dr. Fizz's bench |
| Test cell      | 0, 0      | 7.5 × 6.25        | Lab       | Scorch marks     |
| Parts maze     | 0, 6.25   | 7.5 × 8.75        | Test cell | Shelves          |
| Vault          | 7.5, 8.75 | 6.25 × 6.25       | Lab       | Locked gadgets   |
| Cooling room   | 13.75, 5  | 6.25 × 10         | Vault     | The shrink ray   |

### 4. Hero lounge

One round lounge, radius 8 m, with a ring of small rooms inside its wall. Angles run clockwise from north.

| Room           | Ring (inner to outer radius, m) | Angles (degrees) | Door to | For                       |
| -------------- | ------------------------------- | ---------------- | ------- | ------------------------- |
| Lounge         | 0 to 4.75                       | 0 to 360         |         | Sofas and the trophy wall |
| Lift and stair | 4.75 to 8                       | 38 to 101        | Lounge  | Up and down               |
| Costume room   | 4.75 to 8                       | 101 to 180       | Lounge  | Capes                     |
| Kitchenette    | 4.75 to 8                       | 180 to 260       | Lounge  | Protein shakes            |
| Memorial hall  | 4.75 to 8                       | 260 to 38        | Lounge  | Old posters               |

### 5. Rooftop

An open deck with two huts and the signal lamp.

Footprint 20 × 15 m.

| Room           | x, y (m)  | Width × depth (m) | Door to | For                              |
| -------------- | --------- | ----------------- | ------- | -------------------------------- |
| Deck           | 0, 0      | 13.75 × 15        |         | Landing spot and the signal lamp |
| Lift and stair | 13.75, 0  | 6.25 × 5          | Deck    | Down                             |
| Radio hut      | 13.75, 5  | 6.25 × 5          | Deck    | Weather and radio                |
| Pigeon loft    | 13.75, 10 | 6.25 × 5          | Deck    | A backup messenger               |

## What sets it apart

- **Building:** a tower with a different plan on every floor, one of them round.
- **Bonus:** besides the extra PP, on parade day (Friday) leave Reputation 3 above the day's goal.
- **Furniture:** steel blue.

## Starting point

The hero hotline stands where the computer would, and works the same way ([Story worlds](story-worlds.md#starting-points)).

- **Object:** hero hotline: a domed console with a big red handset, blinking lamps and a little cape on its hook.

## Things to find and play

- **Collectibles, "The action figures":** eight one-of-a-kind figures: Meridian with the wrong cape, Gust mid-blur, baby Stone, Mothwing 1971, Tuck with no mask, the recalled Dr. Fizz, the villain nobody remembers, Marigold at her desk. One to a room, spread over every floor.
- **Pictures with a clue:** a costume sketch showing Tuck's birthmark, a staff photo with one hero too many, and the damage map on the accounts wall.
- **Objects with games:** the fuse panel (Cable Connect, Tool store); the fan mail bin (Inbox Sort, Post nook); the vault lock (Mini Sudoku, Vault); the soup of the day (Coffee Run, Kitchenette).
- **Minigame words:** Cable Connect is "Rewire the ray", Copier Jam "Cape in the works", Mini Sudoku "Vault code", Stapler Timing "Percussive repair".

## Scenario 1: Gadget Monday (Medium)

Friday is the city parade, and nothing with a plug is behaving.

- **Role:** Support technician. **Open** from the start.
- **Start:** Reputation 40, minimum Reputation 10. Social goals use **skill** and **power**.

| Day               | Main tasks                                                                                                             | Meeting                                                           | Optional                                                                                                                                                                                                                                                      | Opens | To pass the day                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------- |
| **Mon: Tickets**  | The ticket pile (Inbox Sort)<br>Fix the signal lamp (Cable Connect, The Gust)<br>Unjam the cape (Copier Jam)           | Welcome Tea, 14:00 to 16:30, Lounge, Marigold invites             | Shakes for Meridian (fetch, Captain Meridian)<br>Fan mail (fetch)<br>Charge the radios (fetch)<br>Borrow the manual (fetch, Tuck) [Sidekick Exam]<br>New bulb (fetch) [Lamp Duty]<br>Sort the Toolbox (Inbox Sort)                                            | Lab   | 15 PP; bonus 29 PP                                                                           |
| **Tue: Shrink**   | Find the small wrench (fetch)<br>Unshrink it (Cable Connect, Dr. Fizz)<br>Log the damage (Spreadsheet Sum, Nan Ledger) | Key Briefing, 13:30 to 16:00, Call desk, Stone invites            | Polish the van (Stapler Timing, Tuck)<br>Count the bricks (Spreadsheet Sum) [The Invoice]<br>Print the badges (Copier Jam, Marigold) [Visitor Day]<br>The Patrol Rota (Calendar Tetris)                                                                       | Vault | 13 PP, one of Reputation 45 or skill 4 (any 2 of 3); bonus 27 PP                             |
| **Wed: Purple**   | Carry the dye tank (fetch)<br>Reset the sprayer (Stapler Timing, Stone)<br>Calm the Gust (talk, The Gust)              | Parade Planning, 11:00 to 13:30, Lounge, Captain Meridian invites | Birthday cake (fetch, Marigold)<br>Badge audit (Spot the Typo)<br>Practice the knot (Stapler Timing) [Sidekick Exam]<br>Find the old cape (fetch, Mothwing) [Old Glory]<br>Aim the beam (Cable Connect) [Lamp Duty]                                           |       | 32 PP, one of Reputation 48 or skill 8 (any 2 of 3); bonus 46 PP                             |
| **Thu: Blackout** | Trace the fault (Cable Connect, Dr. Fizz)<br>The fuse code (Mini Sudoku, Stone)<br>Reassure Meridian (talk)            | Blackout Huddle, 11:00 to 13:30, Lounge, Marigold invites         | Van keys (fetch, Tuck)<br>Find the receipt (fetch) [The Invoice]<br>Stitch it (Stapler Timing) [Old Glory]<br>Lay the chairs (fetch) [Visitor Day]<br>Printer by Candlelight (Copier Jam)                                                                     |       | 34 PP, one of Reputation 59 or skill 14 (any 2 of 3); bonus 48 PP                            |
| **Fri: Parade**   | Last cape (Copier Jam)<br>Hand out radios (fetch, Marigold)<br>Light the signal (Cable Connect)                        | Go or No Go, 10:00 to 12:30, Call desk, Nan Ledger invites        | Wave (talk, Mothwing)<br>Recommend them (talk) [Sidekick Exam]<br>Argue it down (talk) [The Invoice]<br>Hear the story (talk) [Old Glory]<br>Test at noon (talk) [Lamp Duty]<br>Greet the school (talk) [Visitor Day]<br>Count the Confetti (Spreadsheet Sum) |       | 49 PP, one of Reputation 64 or skill 19, finish the last main task (any 3 of 4); bonus 58 PP |

**Paths** (each an epic of three steps; the marker in the table says which): Sidekick Exam, with Tuck; The Invoice, with Nan Ledger; Old Glory, with Mothwing; Lamp Duty, with The Gust; Visitor Day, with Marigold.

**The choice and the endings.** On Thursday you decide who leads the parade.

| Headline             | When               | EP / PP multiplier |
| -------------------- | ------------------ | ------------------ |
| The Sidekick Leads   | chose Tuck         | 1.2 / 1.2          |
| A Very Shiny Captain | chose Meridian     | 1.0 / 1.3          |
| Everyone Walks       | missed the meeting | 1.0 / 1.0          |

## Scenario 2: Secret Identities (Hard)

A reporter is in the building all week. No hero may be seen out of costume by the wrong person.

- **Role:** Records clerk. **Opens** after “Gadget Monday” is passed.
- **Start:** Reputation 30, minimum Reputation 20. Social goals use **rules** and **vibe**.

| Day                    | Main tasks                                                                                                                                                  | Meeting                                                             | Optional                                                                                                                                                                                                                                                     | Opens | To pass the day                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | -------------------------------------------------------------------------------------------- |
| **Mon: Visitor**       | Sort the clearance mail (Inbox Sort)<br>Hide the photo album (fetch)<br>Warn Meridian (talk, Captain Meridian)<br>Redact the roster (Spot the Typo)         | Records Briefing, 13:00 to 16:15, Call desk, Nan Ledger invites     | Guest badge (fetch, Stone)<br>Tea for the visitor (Coffee Run, Marigold)<br>Collect the stories (talk) [Alibis]<br>Pull the invoices (fetch, Nan Ledger) [Paper Trail]                                                                                       |       | 40 PP; bonus 54 PP                                                                           |
| **Tue: Cover stories** | Carry the civvies (fetch, Tuck)<br>Match names to masks (Meeting Memory, Nan Ledger)<br>Prep the Gust (talk, The Gust)<br>Blur the footage (Cable Connect)  | Cover Briefing, 13:00 to 16:15, Lounge, Stone invites               | Lost glasses (fetch, Dr. Fizz)<br>Build a decoy (fetch) [Decoy]<br>Set the camera (Cable Connect) [Lookout]                                                                                                                                                  |       | 45 PP, Reputation 36; bonus 59 PP                                                            |
| **Wed: Near miss**     | Move the trophy (fetch, Mothwing)<br>Fix the door lock (Mini Sudoku, Stone)<br>Rewrite the plaque (Spot the Typo)<br>Distract at reception (talk, Marigold) | Near Miss Review, 11:00 to 14:15, Lounge, Dr. Fizz invites          | Shred day (Stapler Timing)<br>Make them agree (Mini Sudoku) [Alibis]<br>Find the diary (fetch) [Mothwing's Secret]<br>Rename the rows (Spreadsheet Sum) [Paper Trail]<br>Cover the desk (Inbox Sort, Tuck) [Sidekick Shift]                                  |       | 40 PP, Reputation 41, rules 10, vibe 10 (any 3 of 4); bonus 54 PP                            |
| **Thu: Leak**          | Find who printed it (Copier Jam)<br>Check the logs (Spreadsheet Sum, Nan Ledger)<br>Ask Tuck gently (talk, Tuck)<br>Fetch the page (fetch)                  | Damage Control, 11:00 to 14:15, Call desk, Captain Meridian invites | Feed the pigeons (fetch, The Gust)<br>Wire its voice (Cable Connect) [Decoy]<br>Keep it closed (talk) [Mothwing's Secret]<br>Note the hours (Calendar Tetris) [Lookout]<br>Run the errand (fetch) [Sidekick Shift]                                           |       | 54 PP, Reputation 47, rules 14, vibe 14 (any 3 of 4); bonus 68 PP                            |
| **Fri: Deadline**      | Final redaction (Spot the Typo)<br>Swap the files (fetch)<br>Schedule the exits (Calendar Tetris)<br>Say goodbye to the reporter (talk)                     | Final Sweep, 11:00 to 14:15, Call desk, Stone invites               | Cape check (Copier Jam)<br>Deliver them (fetch) [Alibis]<br>Walk it past (talk) [Decoy]<br>Lock it away (Mini Sudoku) [Mothwing's Secret]<br>File deep (Inbox Sort) [Paper Trail]<br>Report back (talk) [Lookout]<br>Keep the secret (talk) [Sidekick Shift] |       | 36 PP, Reputation 49, rules 17, vibe 17, finish the last main task (any 4 of 5); bonus 50 PP |

**Paths** (each an epic of three steps; the marker in the table says which): Alibis, with Marigold; Decoy, with Dr. Fizz; Mothwing's Secret, with Mothwing; Paper Trail, with Nan Ledger; Lookout, with Stone; Sidekick Shift, with Tuck.

**The choice and the endings.** On Thursday you choose what the reporter gets.

| Headline           | When                     | EP / PP multiplier |
| ------------------ | ------------------------ | ------------------ |
| Nobody Saw a Thing | gave a decoy story       | 1.5 / 1.2          |
| A Friendly Profile | told a true, small story | 1.2 / 1.5          |
| Front Page         | missed the meeting       | 1.0 / 1.0          |

## Scenario 3: The Villain's Intern (Hard)

The new hire used to work for the other side, and somebody is meddling with the gadgets. It is not the obvious somebody.

- **Role:** Onboarding lead. **Opens** after “Secret Identities” is passed.
- **Start:** Reputation 30, minimum Reputation 20. Social goals use **vibe** and **skill**.

| Day                | Main tasks                                                                                                                                                  | Meeting                                                       | Optional                                                                                                                                                                                                                                                     | Opens | To pass the day                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ------------------------------------------------------------------------------------------------------ |
| **Mon: Day one**   | Welcome the intern (talk, Marigold)<br>Issue the badge (fetch, Stone)<br>Teach the ticket system (Inbox Sort)<br>Fix the toaster ray (Copier Jam)           | Onboarding, 13:00 to 16:15, Lounge, Nan Ledger invites        | Desk plant (fetch, Mothwing)<br>Who sits where (Meeting Memory)<br>Plan a welcome (talk) [Fair Chance]<br>Audit the shelves (Spreadsheet Sum, Nan Ledger) [Parts]                                                                                            |       | 28 PP; bonus 42 PP                                                                                     |
| **Tue: Suspicion** | Hear Stone out (talk)<br>Test the lamp (Cable Connect, The Gust)<br>Check the parts count (Spreadsheet Sum, Dr. Fizz)<br>Fetch the log (fetch)              | Security Concerns, 11:00 to 14:15, Call desk, Stone invites   | Lunch with the intern (talk, Tuck)<br>Spot the pattern (Mini Sudoku) [The Real Culprit]<br>Set the course (Calendar Tetris) [Trust Fall]                                                                                                                     |       | 40 PP, Reputation 35; bonus 54 PP                                                                      |
| **Wed: Sabotage**  | Mend the van (Stapler Timing, Tuck)<br>Rewire the lab (Cable Connect, Dr. Fizz)<br>Crack the locker (Mini Sudoku)<br>Carry the evidence (fetch, Nan Ledger) | Night Report, 11:00 to 14:15, Call desk, Stone invites        | Soothe Meridian (talk, Captain Meridian)<br>Find a cake (fetch) [Fair Chance]<br>Read the file (Spot the Typo, Mothwing) [Old Rivals]<br>Order spares (Inbox Sort) [Parts]<br>Take the binoculars (fetch) [Rooftop Watch]                                    |       | 33 PP, Reputation 40, vibe 8, skill −8 or lower (any 3 of 4); bonus 47 PP                              |
| **Thu: Truth**     | Compare the badge times (Calendar Tetris)<br>Ask the retired hero (talk, Mothwing)<br>Recover the remote (fetch)<br>Spot the forged note (Spot the Typo)    | The Hearing, 13:00 to 16:15, Lounge, Captain Meridian invites | Patch the cape (Copier Jam)<br>Catch the timer (Stapler Timing) [The Real Culprit]<br>Call the villain (talk) [Old Rivals]<br>Run it (Stapler Timing) [Trust Fall]<br>Log the lights (Meeting Memory) [Rooftop Watch]                                        |       | 48 PP, Reputation 46, vibe 12, skill −12 or lower (any 3 of 4); bonus 56 PP                            |
| **Fri: Trust**     | Hand back the keys (fetch, Stone)<br>Parade wiring (Cable Connect)<br>Introduce them to everyone (talk)                                                     | Team Breakfast, 11:00 to 14:15, Lounge, Mothwing invites      | Group photo (Meeting Memory)<br>Gather signatures (Inbox Sort) [Fair Chance]<br>Own up kindly (talk) [The Real Culprit]<br>Return the hat (fetch) [Old Rivals]<br>Stock them (fetch) [Parts]<br>Debrief (talk) [Trust Fall]<br>Report (talk) [Rooftop Watch] |       | 22 PP, Reputation 48, vibe 17, skill −17 or lower, finish the last main task (any 4 of 5); bonus 36 PP |

**Paths** (each an epic of three steps; the marker in the table says which): Fair Chance, with Marigold; The Real Culprit, with Dr. Fizz; Old Rivals, with Mothwing; Parts, with Nan Ledger; Trust Fall, with Tuck; Rooftop Watch, with The Gust.

**The choice and the endings.** On Thursday the team votes on the intern, and you speak first.

| Headline             | When                 | EP / PP multiplier |
| -------------------- | -------------------- | ------------------ |
| One of Us            | spoke for the intern | 1.5 / 1.5          |
| Probation, With Cake | asked for more time  | 1.3 / 1.3          |
| Back to the Lair     | missed the meeting   | 1.0 / 1.0          |

## Meetings, errands and locks

- **A meeting every day.** Where the story has none, the day has a short briefing with its own two
  quiz questions. Ep. 1's meetings take 105 minutes, those of Ep. 2 130 and those of Ep. 3 140. Without them a week is far more idle than its level allows.
- **Five o'clock couriers** (Ep. 2 and 3): a fetch worth 20 PP arrives by mail at 16:44 each day. It
  is too far to run without movement perks, so 100 % Completion needs them.
- **Locks:** only in Ep. 1. The test cell opens Monday at 12:00 and the vault on Tuesday.
- **The choice of Ep. 1** is made on Thursday in a talk with Captain Meridian.
- The reporter is Dana Quill of the Capeside Courant. The intern is Robin Slate, who used to file for
  Professor Gloom. The meddler is Dr. Fizz's own self-tuning. None of the three is a person you meet.

## Task mix

The week is games played at the broken gadget, and tense work talks. There are no quizzes in the main
tasks: the quiz questions are about what was said in the day's meeting.

## Target numbers

Measured with `npm run difficulty` (25 seeds, four characters, no perks, objectives only). PP counts
main tasks with meetings, and optional tasks with the couriers.

| Scenario             | Level  | PP main / optional | Idle, average player | Passes every day first time: perfect / average / careless |
| -------------------- | ------ | ------------------ | -------------------- | --------------------------------------------------------- |
| Gadget Monday        | Medium | 186 / 194          | 49 %                 | 100 % / 89 % / 64 %                                       |
| Secret Identities    | Hard   | 210 / 278          | 37 %                 | 100 % / 76 % / 9 %                                        |
| The Villain's Intern | Hard   | 206 / 278          | 37 %                 | 100 % / 83 % / 26 %                                       |

Ep. 2 meets the targets of [Story worlds](story-worlds.md#difficulty-levels). Ep. 1 is a point short
of the idle target and a careless player passes every day 64 % of the time (target under 60 %). Ep. 3
is a little easy to pass: an average player passes every day 83 % of the time (target 50 to 80 %) and
a careless one 26 % (target under 20 %). A perfect player misses a day rarely, when the day's social
questions fall badly.

<!-- standing:begin (written by test/e2e/standing-docs.test.ts) -->

## Reputation and social capital

Where each comes from, scenario by scenario. The shared rules and perks are in
[story worlds](story-worlds.md#reputation-and-social-capital).

### Ep. 1: Gadget Monday (medium)

Starts at Reputation 40, minimum 10. The highest goals ask Reputation 64, Skill 19.

| Source             | What one gives                                                                             | In this week                   |
| ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick | 20 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1                               | up to 5 asked                  |
| Social questions   | one color, −10 to +10                                                                      | up to 8 (1 each from 8 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                   | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors                                            | repeatable, from 8 people      |

Favors for this week's colors: Skill from Dr., Nan.

### Ep. 2: Secret Identities (hard)

Starts at Reputation 30, minimum 20. The highest goals ask Reputation 49, Vibe 17, Rules 17.

| Source             | What one gives                                                                             | In this week                   |
| ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick | 20 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick | up to 5 asked                  |
| Social questions   | one color, −10 to +10                                                                      | up to 8 (1 each from 8 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                   | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors                                            | repeatable, from 8 people      |

Favors for this week's colors: Vibe from Tuck, Marigold, Mothwing; Rules from Captain, Nan, Stone, Mothwing.

### Ep. 3: The Villain's Intern (hard)

Starts at Reputation 30, minimum 20. The highest goals ask Reputation 48, Skill −17 or lower, Vibe 17.

| Source             | What one gives                                                                                              | In this week                   |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick                  | 21 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick                  | up to 5 asked                  |
| Social questions   | one color, −10 to +10                                                                                       | up to 8 (1 each from 8 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                                    | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors; on a color a goal wants low it takes that much off instead | repeatable, from 8 people      |

Favors for this week's colors: Skill down from Dr., Nan; Vibe from Tuck, Marigold, Mothwing.

<!-- standing:end -->

## The look of each week

The building above is week one's. Weeks two and three change it (`tools/worlds/capeside/looks.mjs`).

| Week                 | Starting room (front desk)                                                                                                                                                                                                  | Rest of the floor | Through the week                           |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------ |
| Gadget Monday        | As built                                                                                                                                                                                                                    | As built          | Parade banner, the gear list, then bunting |
| Secret Identities    | Press-week violet. The hotline is at the far end of the north wall; masks on a rack, the witness pigeon and the float trophy are in; the parade's streamers are still on the floor; the Courant's front page is on the wall | The bay at dusk   | Masks on from Tuesday; the print deadline  |
| The Villain's Intern | Bottle green. The hotline is over on the west side; the shrink ray that went off, Gloom's crates and a fuse panel stand in the room; a scorch mark; a wanted poster and a welcome banner                                    | The bay at dusk   | A team vote from Wednesday                 |

## Music brief

The world plays its own song, “Heroic, Mostly”, made by Claude in code
(`tools/make-world-music.mjs`). Tracks made from the
[music prompts](../../prompts/scenario-music.md#capeside-support) can replace it.
