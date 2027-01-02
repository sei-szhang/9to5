# Bitmap Basement: world design

- **Status:** design approved by the human on 2026-12-27. **Built** (SCR-2070, D-2110 to D-2112); the tables below match the game.
- **World folder:** `content/story/bitmap-basement/`. **Style:** `"style": "pixel"`. **Days:** `"days": 4` (Monday to Thursday).
- **Difficulty:** Hard, Hard, Extreme.
- **Shared rules:** [Story worlds](story-worlds.md): points, objectives, targets, perks and how to build. They are not repeated here.

**Contents:** [The idea](#the-idea) · [Characters](#characters) · [People](#people) ·
[Building](#building) · [What sets it apart](#what-sets-it-apart) ·
[Starting point](#starting-point) · [Things to find and play](#things-to-find-and-play) ·
[Scenario 1: Going Gold (Hard)](#scenario-1-going-gold-hard) ·
[Scenario 2: The Box Art War (Hard)](#scenario-2-the-box-art-war-hard) ·
[Scenario 3: The Cursed Cartridge (Extreme)](#scenario-3-the-cursed-cartridge-extreme) ·
[Deliveries after half past four](#deliveries-after-half-past-four) ·
[Built differently](#built-differently) · [Task mix](#task-mix) · [Measured](#measured) ·
[Reputation and social capital](#reputation-and-social-capital) ·
[The look of each week](#the-look-of-each-week) · [Music brief](#music-brief)

## The idea

It is 1987. A tiny game studio must send its cartridge to the factory on Thursday, and the last level does not end. You play, find what breaks and get each fix signed off.

**Tone:** fond and nerdy without in-jokes that need the era. Everyone is tired and delighted.

## Characters

| Character   | Looks                               | `adjust`            |
| ----------- | ----------------------------------- | ------------------- |
| Kim Sato    | short, black bob, purple sweatshirt | none                |
| Devi Rao    | medium, long braid, red flannel     | skill +10, vibe -5  |
| Ollie Frost | tall, blond mop, green jacket       | vibe +10, rules -5  |
| Max Ibarra  | broad, curls, orange tee            | power +10, skill -5 |

## People

The names below are the ones the tables use. All are invented.

| Name        | Type       | Job                | Where            | What they care about      |
| ----------- | ---------- | ------------------ | ---------------- | ------------------------- |
| Vic         | Driver     | Founder            | Founder's office | Thursday                  |
| Nova        | Champion   | Composer           | Sound booth      | The boss theme            |
| Hex         | Expert     | Lead programmer    | Code pit         | Memory, counted in bytes  |
| Lumen       | Strategist | Pixel artist       | Art corner       | Sixteen colors, used well |
| Parity      | Auditor    | Tester lead        | Test arcade      | Steps to reproduce        |
| Daisy Wheel | Host       | Office manager     | Front desk       | Pizza                     |
| The Factory | Keeper     | Voice on the phone | Phone room       | The form, signed          |
| Tape        | Regular    | Night intern       | Cable tunnels    | Where the backups are     |

## Building

Two large floors that play differently: a square grid above and twisting tunnels below. Plan coordinates: x to the right, y downwards, from the top left corner. Stairs sit at the same place on both floors, in a narrow room (the stairs fill it). The tunnels close into a loop: the south tunnel runs on to the stairs. Corridors are 3 m wide where there are any, so that the game does not enlarge the plan.

### Ground floor: the grid

Three rows of rooms separated by two straight corridors, like a game map.

Footprint 44 × 32 m.

| Room             | x, y (m) | Width × depth (m) | Door to        | For              |
| ---------------- | -------- | ----------------- | -------------- | ---------------- |
| Front desk       | 0, 0     | 11 × 9            | North corridor | Start desk       |
| Founder's office | 11, 0    | 11 × 9            | North corridor | Deals            |
| Art corner       | 22, 0    | 11 × 9            | North corridor | Light tables     |
| Sound booth      | 33, 0    | 11 × 9            | North corridor | Foam walls       |
| North corridor   | 0, 9     | 44 × 3            |                | Corridor         |
| Code pit         | 0, 12    | 22 × 8            | North corridor | Desks in rows    |
| Phone room       | 22, 12   | 11 × 8            | North corridor | The factory line |
| Kitchen          | 33, 12   | 11 × 8            | North corridor | Pizza            |
| South corridor   | 0, 20    | 44 × 3            | Code pit       | Corridor         |
| Meeting room     | 0, 23    | 15 × 9            | South corridor | Whiteboard       |
| Manual room      | 15, 23   | 23 × 9            | South corridor | Box and booklet  |
| Stair            | 38, 23   | 6 × 9             | South corridor | Down             |

### Basement: the tunnels

Narrow runs that double back, opening into one big arcade and a few hidden rooms.

Footprint 44 × 32 m.

| Room            | x, y (m) | Width × depth (m) | Door to      | For                  |
| --------------- | -------- | ----------------- | ------------ | -------------------- |
| Stair           | 38, 23   | 6 × 9             | South tunnel | Up                   |
| East tunnel     | 35, 3    | 3 × 20            |              | Cables               |
| North tunnel    | 6, 3     | 29 × 3            | East tunnel  | Cables               |
| West tunnel     | 6, 6     | 3 × 20            | North tunnel | Cables               |
| South tunnel    | 9, 23    | 29 × 3            | West tunnel  | Cables               |
| Test arcade     | 12, 9    | 20 × 11           | Spur         | Cabinets in a square |
| Spur            | 20, 6    | 3 × 3             | North tunnel | Arcade door          |
| Backup room     | 0, 9     | 6 × 8             | West tunnel  | Tapes                |
| Server closet   | 38, 9    | 3 × 8             | East tunnel  | Humming              |
| Nap room        | 9, 26    | 10 × 6            | South tunnel | A mattress           |
| Prototype vault | 19, 26   | 10 × 6            | South tunnel | Locked cartridges    |

## What sets it apart

- **Building:** a square grid upstairs, like a level map. Below, the tunnels cut their corners and
  the arcade is eight-sided.
- **Bonus:** besides the extra PP, one game at the machines on gold day (Thursday). A bonus every
  day, or a last task that waited for the others, cost too much walking time.
- **Furniture:** beige.

## Starting point

The terminal stands where the computer would, and works the same way ([Story worlds](story-worlds.md#starting-points)).

- **Object:** terminal: a chunky beige computer of the 1980s with a green screen, floppy disks and a sticker on its side.

## Things to find and play

- **Collectibles, "The lost sprites":** eight printed sprites: the first hero, the square dragon, the key with teeth, the cloud that was a bush, the unused boss, the two-frame cat, the debug skull, the ending star. One to a room, spread over every floor.
- **Pictures with a clue:** a level map pinned upside down, the high score board with initials nobody admits to, and a memory chart with one block marked "do not".
- **Objects with games:** the old arcade cabinet (Mini Sudoku, Test arcade); the dot-matrix printer (Copier Jam, Front desk); the tape shelf (Meeting Memory, Backup room); the patch panel (Cable Connect, Server closet).
- **Minigame words:** Spot the Typo is "Find the bug", Calendar Tetris "Pack the memory", Stapler Timing "Frame perfect", Cable Connect "Patch the bus".

## Scenario 1: Going Gold (Hard)

The last level loops forever. Find why, fix everything else on the way and get the form to the factory.

- **Role:** Playtester. **Open** from the start.
- **Start:** Reputation 30, minimum Reputation 20. Social goals use **skill** and **rules**.

| Day                | Main tasks                                                                                                                                                                                 | Meeting                                     | Optional                                                                                                                                                                                                                                                                                                                                                | Opens | To pass the day                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------- |
| **Mon: Build one** | Read the bug mail (Inbox Sort)<br>Play level one (Stapler Timing, Parity)<br>Log the crash (Spot the Typo)<br>Patch the text (Spot the Typo)                                               |                                             | Pizza order (Coffee Run, Daisy Wheel)<br>Tapes to Hex (fetch, Tape)<br>Sound check (Meeting Memory, Nova)<br>Draft the booklet (Spot the Typo) [The Manual]<br>Find the old disk (fetch) [Secret Level]<br>Measure it (Spreadsheet Sum, Hex) [Byte Diet]<br>Learn their form (quiz) [Factory Friends]                                                   |       | 36 PP                                                                      |
| **Tue: Build two** | Pack the sprites (Calendar Tetris, Lumen)<br>Count the bytes (Spreadsheet Sum, Hex)<br>Jump test (Stapler Timing)<br>Fix the menu (Spot the Typo)<br>Phone the factory (talk, The Factory) | Triage, 11:00, Meeting room, Parity invites | Coffee for Hex (fetch, Daisy Wheel)<br>Hear the takes (Meeting Memory) [Boss Theme]<br>Pick colors (Meeting Memory) [Box Art]<br>Set the cabinets (Cable Connect) [Arcade Night]                                                                                                                                                                        |       | 40 PP, Reputation 38                                                       |
| **Wed: The loop**  | Trace the loop (Mini Sudoku, Hex)<br>Rewire the dev kit (Cable Connect, Tape)<br>Retest the boss (Stapler Timing)<br>Sign off art (Meeting Memory, Lumen)<br>Carry the build (fetch)       | Cut list, 15:00, Meeting room, Vic invites  | Snack run (Coffee Run)<br>Fit the pictures (Calendar Tetris) [The Manual]<br>Fit the loop (Calendar Tetris) [Boss Theme]<br>Restore it (Mini Sudoku) [Secret Level]<br>Fix the title (Spot the Typo) [Box Art]<br>Trim the text (Spot the Typo) [Byte Diet]<br>Beat the score (Stapler Timing) [Arcade Night]<br>Send samples (fetch) [Factory Friends] |       | 46 PP, Reputation 40, one of skill 8 or rules 8                            |
| **Thu: Gold**      | Last pass (Spot the Typo, Parity)<br>Fill the form (Spreadsheet Sum, The Factory)<br>Burn the cartridge (Cable Connect)<br>Hand it to Vic (talk)                                           | Go gold, 13:00, Meeting room, Vic invites   | Label it (Stapler Timing)<br>Print it (Copier Jam) [The Manual]<br>Cue it in (talk) [Boss Theme]<br>Hide the door (Stapler Timing) [Secret Level]<br>Deliver it (fetch) [Box Art]<br>Report (talk) [Byte Diet]<br>Record it (Inbox Sort) [Arcade Night]<br>Say thanks (talk) [Factory Friends]                                                          |       | 40 PP, Reputation 43, one of skill 12 or rules 12, finish “Hand it to Vic” |

**Paths** (each an epic of three steps; the marker in the table says which): The Manual, with Daisy Wheel; Boss Theme, with Nova; Secret Level, with Tape; Box Art, with Lumen; Byte Diet, with Hex; Arcade Night, with Parity; Factory Friends, with The Factory.

**The choice and the endings.** On Wednesday you say what gets cut.

| Headline       | When                  | EP / PP multiplier |
| -------------- | --------------------- | ------------------ |
| Ships Complete | cut the extras        | 1.5 / 1.3          |
| Ships Strange  | kept the secret level | 1.3 / 1.6          |
| Ships Late     | missed the meeting    | 1.0 / 1.0          |

## Scenario 2: The Box Art War (Hard)

Art, music and code each want the last four kilobytes.

- **Role:** Producer. **Opens** after “Going Gold” is passed.
- **Start:** Reputation 30, minimum Reputation 20. Social goals use **vibe** and **power**.

| Day             | Main tasks                                                                                                                                                                                  | Meeting                                        | Optional                                                                                                                                                                                                                                                                                                                                             | Opens | To pass the day                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------- |
| **Mon: Claims** | Hear Nova (talk, Nova)<br>Hear Lumen (talk, Lumen)<br>Hear Hex (talk, Hex)<br>Sort the memos (Inbox Sort)<br>Chart the memory (Spreadsheet Sum)                                             |                                                | Lunch (Coffee Run, Daisy Wheel)<br>Borrow chairs (fetch, Tape)<br>Count sprites (Meeting Memory)<br>Take orders (Meeting Memory) [Peace Pizza]<br>Pick sixteen (Mini Sudoku) [Palette]<br>Find three (Inbox Sort) [Bug Bounty]<br>Read the rules (quiz) [Fine Print]                                                                                 |       | 36 PP                                                                       |
| **Tue: Trades** | Try the small font (Spot the Typo)<br>Compress the theme (Stapler Timing, Nova)<br>Repack the art (Calendar Tetris, Lumen)<br>Patch the loader (Cable Connect, Hex)<br>Carry proofs (fetch) | Budget fight, 10:30, Meeting room, Vic invites | Tea round (Coffee Run)<br>Record it (Stapler Timing) [Demo Tape]<br>Read the code (Spot the Typo) [Refactor]<br>Back it up (Copier Jam, Tape) [Night Shift]                                                                                                                                                                                          |       | 54 PP, Reputation 38                                                        |
| **Wed: Deals**  | Offer a swap (talk, Lumen)<br>Verify the savings (Mini Sudoku)<br>Check the credits (Spot the Typo, Daisy Wheel)<br>Fetch the mockup (fetch, Tape)<br>Build the demo (Cable Connect)        | Demo, 15:00, Test arcade, Parity invites       | Vote buttons (Stapler Timing)<br>Plan the table (Calendar Tetris) [Peace Pizza]<br>Label it (Spot the Typo) [Demo Tape]<br>Test them (Meeting Memory) [Palette]<br>Untangle it (Cable Connect) [Refactor]<br>Reproduce (Stapler Timing) [Bug Bounty]<br>Check the tapes (Meeting Memory) [Night Shift]<br>Fix the label (Spot the Typo) [Fine Print] |       | 55 PP, Reputation 38, one of vibe 6 or power 6                              |
| **Thu: Ruling** | Final fit (Calendar Tetris, Hex)<br>Proof the box (Spot the Typo)<br>Ship the files (fetch)<br>Call the factory (talk, The Factory)                                                         | The ruling, 13:00, Meeting room, Vic invites   | Celebrate (talk, Nova)<br>Deliver (fetch) [Peace Pizza]<br>Send it (fetch) [Demo Tape]<br>Sign (talk) [Palette]<br>Show it off (talk) [Refactor]<br>File (Spreadsheet Sum) [Bug Bounty]<br>Shelve them (fetch) [Night Shift]<br>Confirm (talk) [Fine Print]                                                                                          |       | 55 PP, Reputation 42, one of vibe 10 or power 10, finish “Call the factory” |

**Paths** (each an epic of three steps; the marker in the table says which): Peace Pizza, with Daisy Wheel; Demo Tape, with Nova; Palette, with Lumen; Refactor, with Hex; Bug Bounty, with Parity; Night Shift, with Tape; Fine Print, with The Factory.

**The choice and the endings.** On Wednesday you rule.

| Headline                 | When               | EP / PP multiplier |
| ------------------------ | ------------------ | ------------------ |
| Everybody Gives a Little | split the bytes    | 1.5 / 1.5          |
| One Great Thing          | backed one side    | 1.2 / 1.8          |
| The Founder Decides      | missed the meeting | 1.0 / 1.0          |

## Scenario 3: The Cursed Cartridge (Extreme)

One bug appears only after three others are fixed, and the order you fix them in matters.

- **Role:** Debugger. **Opens** after “The Box Art War” is passed.
- **Start:** Reputation 27, minimum Reputation 22. Social goals use **skill** and **rules**.

| Day                 | Main tasks                                                                                                                                                                                   | Meeting                                         | Optional                                                                                                                                                                                                                                                                                                                                                                                         | Opens | To pass the day                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | -------------------------------------------------------------------- |
| **Mon: Symptoms**   | Read the reports (Inbox Sort, Parity)<br>Reproduce the freeze (Stapler Timing)<br>Map the memory (Mini Sudoku, Hex)<br>Note the pattern (Spot the Typo)<br>Open the vault log (quiz)         |                                                 | Coffee (Coffee Run, Daisy Wheel)<br>Find the beta (fetch, Tape)<br>Note the song glitch (Meeting Memory, Nova)<br>Spare joystick (fetch)<br>Find initials (fetch) [Who Wrote This]<br>Find the key (fetch) [The Vault]<br>Write steps (Spot the Typo) [Tester's Oath]<br>Read the terms (quiz) [Recall Plan]                                                                                     |       | 42 PP, Reputation 31                                                 |
| **Tue: First fix**  | Patch the bus (Cable Connect, Tape)<br>Fix the palette (Meeting Memory, Lumen)<br>Retest all (Stapler Timing, Parity)<br>Rewrite the table (Spreadsheet Sum)<br>Fetch the schematics (fetch) | Theory, 10:00, Meeting room, Hex invites        | Call the factory (talk, The Factory)<br>Pizza (Coffee Run)<br>Isolate it (Stapler Timing) [Ghost Track]<br>Comment the code (Spot the Typo) [Clean Room]<br>Unjam the printer (Copier Jam) [Old Hardware]<br>Find the first build (fetch) [The Founder's Demo]                                                                                                                                   |       | 50 PP, Reputation 39, rules 8                                        |
| **Wed: Second fix** | Order the patches (Mini Sudoku, Hex)<br>Check the save file (Spot the Typo)<br>Time the frames (Stapler Timing)<br>Recover the tape (fetch, Tape)<br>Rebuild (Calendar Tetris)               | Risk review, 14:00, Meeting room, Vic invites   | Calm Nova (talk, Nova)<br>Match the style (Meeting Memory) [Who Wrote This]<br>Reverse it (Mini Sudoku) [Ghost Track]<br>Open it (Cable Connect) [The Vault]<br>Draw the flow (Calendar Tetris) [Clean Room]<br>Run them (Stapler Timing) [Tester's Oath]<br>Dust the kit (fetch) [Old Hardware]<br>Count stock (Spreadsheet Sum) [Recall Plan]<br>Play it (Stapler Timing) [The Founder's Demo] |       | 56 PP, Reputation 52, skill 2 and rules 12                           |
| **Thu: Third fix**  | Final trace (Mini Sudoku)<br>Sign the checksum (Spreadsheet Sum, Parity)<br>Burn it (Cable Connect)<br>Play to the end (Stapler Timing)                                                      | Ship or scrap, 12:00, Meeting room, Vic invites | Breathe (talk, Daisy Wheel)<br>Ask gently (talk) [Who Wrote This]<br>Credit it (talk) [Ghost Track]<br>Catalogue (Spreadsheet Sum) [The Vault]<br>Teach it (talk) [Clean Room]<br>Sign (Inbox Sort) [Tester's Oath]<br>Power on (Cable Connect) [Old Hardware]<br>Phone them (talk) [Recall Plan]<br>Say why it matters (talk) [The Founder's Demo]                                              |       | 50 PP, Reputation 56, skill 2 and rules 12, finish “Play to the end” |

**Paths** (each an epic of three steps; the marker in the table says which): Who Wrote This, with Lumen; Ghost Track, with Nova; The Vault, with Tape; Clean Room, with Hex; Tester's Oath, with Parity; Old Hardware, with Daisy Wheel; Recall Plan, with The Factory; The Founder's Demo, with Vic.

**The choice and the endings.** On Thursday you say whether it ships.

| Headline           | When                       | EP / PP multiplier |
| ------------------ | -------------------------- | ------------------ |
| No Known Bugs      | shipped after every fix    | 1.8 / 1.8          |
| One Friendly Ghost | shipped and listed the bug | 2.0 / 1.5          |
| Back in the Vault  | missed the meeting         | 1.0 / 1.0          |

## Deliveries after half past four

Every day of every scenario has one more optional task, sent by mail at 16:38 and worth 20 PP: a
delivery to the night intern or the tester that is too far to run in the time left. No objective
needs it. It is what makes 100 % Completion need perks (the recipe is in
[best practices](../best-practices.md#hard-and-extreme-weeks-making-100--need-perks)).

## Built differently

- The Factory is a figure standing by the phone. Its talk tasks, like the “Hear” tasks, arrive by mail.
- Extreme social goals are low (skill 2), because a perfect week can reach no higher for every character.

## Task mix

The week is minigames against deadlines, many of them repeatable. There is little fetching. Counted over all three scenarios, without meetings and objects:

| Kind            | Tasks |
| --------------- | ----- |
| talk            | 22    |
| fetch           | 21    |
| Stapler Timing  | 17    |
| Spot the Typo   | 17    |
| Meeting Memory  | 11    |
| Cable Connect   | 10    |
| Spreadsheet Sum | 9     |
| Calendar Tetris | 8     |
| Mini Sudoku     | 8     |
| Inbox Sort      | 6     |
| Coffee Run      | 6     |
| quiz            | 4     |
| Copier Jam      | 3     |

## Measured

`npm run difficulty -- content/story/bitmap-basement --seeds 6` (24 weeks for each player, no perks):

| Scenario             | Level   | Target idle / passes, average player | Measured idle / passes, average player | Careless passes (target) | Perfect player passes |
| -------------------- | ------- | ------------------------------------ | -------------------------------------- | ------------------------ | --------------------- |
| Going Gold           | Hard    | 36 to 43 % / 50 to 80 %              | 40 % / 79 %                            | 8 % (under 20)           | 100 %                 |
| The Box Art War      | Hard    | 36 to 43 % / 50 to 80 %              | 33 % / 60 % (10 seeds)                 | 15 % (under 20)          | 100 %                 |
| The Cursed Cartridge | Extreme | 22 to 29 % / 25 to 50 %              | 28 % / 42 %                            | 0 % (near 0)             | 100 %                 |

<!-- standing:begin (written by test/e2e/standing-docs.test.ts) -->

## Reputation and social capital

Where each comes from, scenario by scenario. The shared rules and perks are in
[story worlds](story-worlds.md#reputation-and-social-capital).

### Ep. 1: Going Gold (hard)

Starts at Reputation 30, minimum 20. The highest goals ask Reputation 43, Skill 12, Rules 12.

| Source             | What one gives                                                                             | In this week                   |
| ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1                               | 15 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick | up to 3 asked                  |
| Social questions   | one color, −10 to +10                                                                      | up to 8 (1 each from 8 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                   | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors                                            | repeatable, from 8 people      |

Favors for this week's colors: Skill from Hex, Lumen, Parity; Rules from Parity, The.

### Ep. 2: The Box Art War (hard)

Starts at Reputation 30, minimum 20. The highest goals ask Reputation 42, Vibe 10, Power −10 or lower.

| Source             | What one gives                                                                                              | In this week                   |
| ------------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1                                                | 20 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick                  | up to 3 asked                  |
| Social questions   | one color, −10 to +10                                                                                       | up to 8 (1 each from 8 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                                    | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors; on a color a goal wants low it takes that much off instead | repeatable, from 8 people      |

Favors for this week's colors: Vibe from Nova, Daisy; Power down from Vic, Nova, Lumen.

### Ep. 3: The Cursed Cartridge (extreme)

Starts at Reputation 27, minimum 22. The highest goals ask Reputation 56, Skill 2, Rules 12.

| Source             | What one gives                                                                             | In this week                   |
| ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------ |
| Work talks         | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1                               | 18 offered                     |
| Meeting questions  | Reputation +6 (40 %) or −4; +4 (65 %) or −2; +3 (90 %) or −1. A few: +3 whichever you pick | up to 3 asked                  |
| Social questions   | one color, −10 to +10                                                                      | up to 8 (1 each from 8 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                   | once a day per person          |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors                                            | repeatable, from 8 people      |

Favors for this week's colors: Skill from Hex, Lumen, Parity; Rules from Parity, The.

<!-- standing:end -->

## The look of each week

The building above is week one's. Weeks two and three change it (`tools/worlds/bitmap-basement/looks.mjs`).

| Week                 | Starting room (front room)                                                                                                                                                    | Rest of the floor        | Through the week                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------- |
| Going Gold           | As built                                                                                                                                                                      | As built                 | The Thursday calendar, the bug list, then the gold rosette and bunting |
| The Box Art War      | Hot pink. The terminal is by the east wall; a board, a light table and pizza boxes are in; the shipped game's boxes are stacked and framed; a title screen taped on the floor | Late-night purple halls  | Box art ideas, then the byte budget                                    |
| The Cursed Cartridge | Cold teal. The terminal faces the other way; a server rack, cable reels and tapes are out; a scorch mark with a chalk outline where board three died                          | Teal halls, a darker pit | Returned cartridges arrive on Tuesday                                  |

## Music brief

The world plays its own song, “One More Coin”, made by Claude in code
(`tools/make-world-music.mjs`). Tracks made from the
[music prompts](../../prompts/scenario-music.md#bitmap-basement) can replace it.
