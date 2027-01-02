# Changelog

Every change names the commits on `main` that made it (short hashes; `git show <hash>`). The
tables at the end of each version list every commit, oldest first. Behavior detail for a change is
in [spec-change-requests.md](spec-change-requests.md) (SCR) and
[decisions-log.md](decisions-log.md) (D).

**Contents:** [2.9 (2027-01-02)](#29-2027-01-02) · [2.8 (2026-12-27)](#28-2026-12-27) ·
[2.6 (2026-12-27)](#26-2026-12-27) · [2.5 (2026-12-27)](#25-2026-12-27) ·
[2.4 (2026-12-27)](#24-2026-12-27) · [2.3 (2026-12-26)](#23-2026-12-26) ·
[2.2 (2026-12-24)](#22-2026-12-24) · [2.1 (2026-12-23)](#21-2026-12-23) ·
[2.0 (2026-12-22)](#20-2026-12-22) ·
[1.2 (2026-12-15, commit `64c5935`, #25)](#12-2026-12-15-commit-64c5935-25) ·
[1.1 — 2026-12-14](#11--2026-12-14)

## 2.9 (2027-01-02)

The documents and pictures brought up to date with the waves of 12-28, 12-29 and 01-01, and the
folders tidied: a `README.md` in each, a table of contents in every page with sections, the decision
records, audio briefs, rebuild briefs and Challenge designs each on one page, and the log entries
folded into the logs.

### Changes since 2.8

- Nothing once started can be abandoned and nothing can be declined; late tasks expire; one social
  question per person (SCR-2540 to 2544).
- Networking with coworkers, and Network and Collectibles columns in Play (SCR-2670, 2671).
- Emotes, your own body in first person, and people who stroll (SCR-2660 to 2663).
- Each scenario has its own look; doors to outside are for leaving work; collectibles lie by walls
  (SCR-2590 to 2593, 2650).
- Challenge trophy rooms, where PP counts only by a trophy (SCR-2640 to 2642); the Minigames 1
  Challenge (SCR-2390).
- The Editor menu, a visual Decor editor and the Studio (SCR-2560, 2561, 2600, 2601, 2611).
- The hosted version as separate files (SCR-2550).
- Help! and the manual rewritten for new players, with a tips page and install steps.
- In-game help, controls per device and rules from the first playtests (SCR-2360 to 2510).

### Commits after 2.8

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| bc4e0bb | 2026-12-28 | #448 | Time runs in menus, Play list marks and a leave-early notice | SCR-2360 to 2363 |
| a48a808 | 2026-12-28 | #450 | Remove the Hold the Door perk; robot button matches the hint button | SCR-2370, D-2410 |
| 887a533 | 2026-12-28 | #451 | Survive a crash while the office loads on a phone | SCR-2380, D-2420 |
| 0b73def | 2026-12-28 | #452 | Add the minigame Challenge world, Minigames 1 | SCR-2390, D-2430 |
| 5d22534 | 2026-12-28 | #453 | Docs: tracker workflow, roles, status and CI diagrams |  |
| 449f21f | 2026-12-28 | #454 | Hold phone page zoom, restore settings tabs, closer camera | SCR-2430 to 2432, D-2470 |
| 115f7e4 | 2026-12-28 | #455 | Make help clear for new players | SCR-2410, D-2450 |
| f01d750 | 2026-12-28 | #456 | Social and task cues from the first outside playtest | SCR-2420 to 2423 |
| 14fc57c | 2026-12-28 | #457 | Retake help pictures and update wording after the first playtest wave |  |
| 73321a2 | 2026-12-28 | #460 | Meetings: people talk in the interaction panel, under a meeting picture | SCR-2460, D-2500 |
| eb24b47 | 2026-12-28 | #459 | Auto play runs the clock while it waits | SCR-2450, 2451 |
| d82d628 | 2026-12-28 | #458 | Controls per device, Customize waits for EP, full reset, Play first | SCR-2440 to 2442 |
| 4f00292 | 2026-12-29 | #462 | Floating joystick on phones; no shortcut keys there | SCR-2470, 2471 |
| 8048f59 | 2026-12-29 | #461 | World dialogs talk about their own week and what you have done | SCR-2510, D-2550 |
| f1481cf | 2026-12-29 | #463 | Use things only from their own room, and fix collectibles, directory, mail popup and objective text | SCR-2490 to 2495, D-2530 |
| c9c0a4e | 2026-12-29 | #464 | Joystick sideways steps sideways | SCR-2472 |
| a6cd7f5 | 2026-12-29 | #465 | In-game help: a setting, and a dialog for each first of a run | SCR-2480, D-2520 |
| f5839f3 | 2026-12-29 | #466 | Make the story worlds larger than Topple and fix the Millwheel stairs | SCR-2500, D-2540 |
| 3bdd271 | 2026-12-29 | #467 | Raise bonus EP and ask more scenarios for low social capital | SCR-2501, D-2541 |
| 362a94c | 2026-12-29 | #468 | Manual, spec and pictures after the 12-29 feedback wave |  |
| 3ebc2b7 | 2027-01-02 | #469 | Refactor before the next features: one file per window, shared floors, no unused code | D-2570 to 2573 |
| f8d3458 | 2027-01-02 | #470 | Hosted version as separate files, single file kept for local use | SCR-2550, D-2590 |
| 4f06e42 | 2027-01-02 | #472 | Editor and main menu: rename, menu text, blueprint test teleport, dependency rows | SCR-2560, 2561 |
| b3b4f6e | 2027-01-02 | #473 | Harder Coffee Run, swipeable sheets and clearer minigame windows | SCR-2570 to 2572, D-2610 |
| 69a1476 | 2027-01-02 | #474 | Add the visual Decor editor | SCR-2600, 2601, D-2640 |
| a6bc984 | 2027-01-02 | #475 | Remove abandoning and declining, show expired tasks, one social question per person, same app names everywhere | SCR-2540 to 2544, D-2580 |
| 24dd14e | 2027-01-02 | #471 | Keep the time bar bottom center; start days standing; rewards fly on phones | SCR-2580 to 2582 |
| 1aead49 | 2027-01-02 | #476 | Doors out for leaving work, clearer locked doors, hidden collectibles (points 1, 2, 48) | SCR-2590 to 2593, D-2630 |
| e215c32 | 2027-01-02 | #477 | Fix code findings, count lines in full, and report CodeQL metrics | SCR-2620, 2621, D-2660 |
| ca8d546 | 2027-01-02 | #479 | Add a Studio for music and sounds, and perk sounds | SCR-2610, 2611, D-2650 |
| fcaf880 | 2027-01-02 | #480 | Let each scenario change finishes, furnishings and pictures | SCR-2650 |
| e8bcc71 | 2027-01-02 | #482 | Split the six most tangled functions (R11) | D-2661 |
| 75452c3 | 2027-01-02 | #481 | Add trophy rooms to Challenge worlds | SCR-2640 to 2642, D-2680 |
| 8d12de9 | 2027-01-02 | #483 | Add emotes and show your own body in first person | SCR-2660 to 2662 |
| 2a65b27 | 2027-01-02 | #478 | Clean up the task window, dialogs, marks and tooltips | SCR-2630 to 2633, D-2670 |
| bf5b494 | 2027-01-02 | #484 | Give each week of Two Names on the Door its own look |  |
| a1e5d1e | 2027-01-02 | #485 | Split saved progress into files by concern (R10) |  |
| 71045dc | 2027-01-02 | #487 | Add game and world context to the music prompts | D-2720 |
| 33f8cb8 | 2027-01-02 | #486 | Give each week of six more story worlds its own look |  |
| c25b77b | 2027-01-02 | #488 | Add a follow-up prompt for more songs per world | D-2721 |
| 5f0f8d1 | 2027-01-02 | #491 | Ask for one song per follow-up music prompt | D-2721 |
| c463d56 | 2027-01-02 | #489 | People in story worlds walk from object to object | SCR-2663 |
| 578153c | 2027-01-02 | #490 | Give Topple & Co.'s second and third weeks their own look |  |
| a81dba9 | 2027-01-02 | #493 | Move follow-up music prompts to one section and add Song N | D-2721 |
| bd7c9bd | 2027-01-02 | #495 | Keep the Song N prompt independent of songs 1 to 3 |  |
| acd6f8d | 2027-01-02 | #494 | Lay every minigame out in one centered column | SCR-2574 |
| a7423c5 | 2027-01-02 | #492 | Add networking with coworkers and Network and Collectibles columns | SCR-2670, 2671, D-2710 |
| ff3cb1d | 2027-01-02 | #496 | Test the live play session; Networker lands beside the person | D-2730 |
| e8de381 | 2027-01-02 | #497 | Split the large rule files into folders (R10) | D-2711 |
| 6475cc5 | 2027-01-02 | #498 | Test the renderer, sound, offers, object use and loading; higher coverage minimums | D-2731 |
| d683831 | 2027-01-02 | #499 | A scenario sets how far networking needs move | SCR-2672 |

## 2.8 (2026-12-27)

The documents and pictures brought up to date with the feedback and polish waves after 2.7.

### Changes since 2.7

- Favors, offered once the day's other goals are met (`bcce700`, `466e506`; SCR-2250, 2270).
- A ceiling for each rendering style (`8618689`; SCR-2260).
- Light follows the clock (`b830347`; SCR-2290).
- Rewards are felt, with a phone buzz setting (`cfadf89`; SCR-2300).
- Day results count up, mark a new best and tease tomorrow (`10c2680`; SCR-2280).
- X leaves from the Exit dialog, Challenge doors start closed, the time bar stays clear over the map
  (`ae3b63d`; SCR-2330 to 2332).
- Lighter drawing, a slow-game notice and a load test (`ad7cb9f`; SCR-2320).
- Goals for a low social result (`b362371`; SCR-2340).

### Commits after 2.7

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| 778b843 | 2026-12-27 | #434 | Docs: the 12-point feedback wave (2.7) |  |
| bcce700 | 2026-12-27 | #436 | Favors: a sure way to Reputation and social capital | SCR-2250, D-2290 |
| 8618689 | 2026-12-27 | #437 | Per-style ceilings | SCR-2260 |
| 616144f | 2026-12-27 | #438 | From idea to verified in best practices |  |
| b830347 | 2026-12-27 | #439 | Light follows the clock | SCR-2290, D-2330 |
| 17451e9 | 2026-12-27 | #440 | The CI gate is required to merge |  |
| cfadf89 | 2026-12-27 | #441 | Felt rewards | SCR-2300, D-2340 |
| 466e506 | 2026-12-27 | #442 | Favors only after the day's other goals | SCR-2270, D-2310 |
| 10c2680 | 2026-12-27 | #443 | A bigger end of day | SCR-2280, D-2320 |
| ae3b63d | 2026-12-27 | #444 | Exit with X, challenge doors closed, time bar over the map | SCR-2330 to 2332, D-2370 |
| ad7cb9f | 2026-12-27 | #445 | Lighter drawing, slow-game notice, load test | SCR-2320, D-2360 |
| b362371 | 2026-12-27 | #446 | Goals for a low social result | SCR-2340, D-2380 |



The documents and pictures brought up to date with the feedback wave after 2.6.

### Changes since 2.6

- Story worlds listed by difficulty with their style's icon, time played, no Interact button
  (`0e107f1`; SCR-2180 to 2182).
- A goodbye chat before the week's results (`11be677`; SCR-2220).
- A base library of models that worlds reference (`5e8c242`; SCR-2200).
- Story world pictures drawn in their world's style (`ef0c049`; D-2250).
- Ceilings, High graphics by default, a roomier Capeside (`807e890`; SCR-2190 to 2192).
- Reputation answers look and roll like social ones (`c7349f3`; SCR-2240).

### Commits after 2.6

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| 6927c28 | 2026-12-27 | #428 | Docs: world songs, audio player and credits (2.6) |  |
| 0e107f1 | 2026-12-27 | #429 | Order story worlds, show style and time played, tidy phone controls | SCR-2180 to 2182, D-2220 |
| ef0c049 | 2026-12-27 | #430 | Redraw story world pictures in each world's style | D-2250 |
| 11be677 | 2026-12-27 | #432 | Say goodbye before the week's results | SCR-2220, D-2260 |
| 5e8c242 | 2026-12-27 | #431 | A base library of models that worlds reference | SCR-2200, D-2240 |
| 807e890 | 2026-12-27 | #433 | Ceilings, High graphics by default, a roomier Capeside | SCR-2190 to 2192 |
| c7349f3 | 2026-12-27 | #435 | Match Reputation bars to social answers | SCR-2240 |

## 2.6 (2026-12-27)

The documents brought up to date with the new music and credits.

### Changes since 2.5

- Each story world plays its own song (`08da526`; SCR-2140).
- The World Editor's audio preview is a media player (`c357ce3`; SCR-2150).
- About has a Credits button with scrolling credits (`0208840`; SCR-2160).

### Commits after 2.5

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| f8e76f2 | 2026-12-27 | #424 | Docs: bring the documents up to date with the eight story worlds (2.5) |  |
| 1afe1ab | 2026-12-27 | #425 | Give each story world its own song | SCR-2140, D-2180 |
| a0e08c3 | 2026-12-27 | #426 | The audio preview is a media player | SCR-2150, D-2190 |
| 22a1df7 | 2026-12-27 | #427 | Scrolling video game credits in About | SCR-2160 |

## 2.5 (2026-12-27)

The documents brought up to date with the eight story worlds.

### Changes since 2.4

- Eight story worlds, one per rendering style, each with three scenarios, its own building and
  starting point (`87151e7` to `df15491`; SCR-2020 to 2120).
- A fourth difficulty, extreme (`9bc92cc`; SCR-1990).
- Walls may run at any angle, and stair treads are drawn in stairwells only (`9bc92cc`, `d7d57fc`;
  SCR-1992, SCR-2050).
- One hint cooldown in every scenario (`7a03ae5`; SCR-2090).

### Commits after 2.4

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| 9bc92cc | 2026-12-27 | #405 | Curved and slanted walls, the extreme difficulty, perks in the difficulty check | SCR-1990 to 1992, D-2030, D-2031 |
| 87151e7 | 2026-12-27 | #406 | Two Names on the Door and the story world builder | SCR-2030, D-2070, D-2071 |
| ebaec62 | 2026-12-27 | #407 | Topple & Co. is three easy episodes | SCR-2020, D-2060 |
| 5d9e572 | 2026-12-27 | #408 | Two Names: late errands make 100 % need perks | D-2072 |
| d7d57fc | 2026-12-27 | #409 | The Millwheel Bakery; stair treads in stairwells only | SCR-2050, 2051, D-2090 |
| bc234dc | 2026-12-27 | #410 | Millwheel Bakery: meetings in the medium week | D-2091, D-2092 |
| bc40de7 | 2026-12-27 | #411 | The Little Museum | SCR-2040, D-2080 |
| 1d1cd74 | 2026-12-27 | #412 | Bitmap Basement | SCR-2070, D-2110 to 2112 |
| 98ade54 | 2026-12-27 | #413 | Capeside Support | SCR-2060, D-2100, D-2101 |
| c3e8174 | 2026-12-27 | #414 | One design file per story world |  |
| 6646132 | 2026-12-27 | #415 | Little Museum: more to do on easy | SCR-2041 |
| d5fe307 | 2026-12-27 | #416 | A music prompt for each scenario | D-2150 |
| 7a03ae5 | 2026-12-27 | #417 | One hint cooldown in every scenario | SCR-2090 |
| 5951176 | 2026-12-27 | #418 | Bitmap Basement retune | D-2113 |
| be2afea | 2026-12-27 | #419 | A music prompt for each story world | D-2150 |
| afa6c10 | 2026-12-27 | #421 | The story worlds differ in bonus goals, task paths, talk and walls | SCR-2100, D-2140 |
| 02bea45 | 2026-12-27 | #420 | Skyport Nine | SCR-2120, D-2160 |
| 0111683 | 2026-12-27 | #422 | Two difficulty misses closed | D-2141 |
| df15491 | 2026-12-27 | #423 | The Harbor Gazette | SCR-2080, D-2120 |

## 2.4 (2026-12-27)

The spec, the READMEs, the manual, the Help! pages and every game picture brought up to date with
the work since 2.3.

### Changes since 2.3

- Eight rendering styles with Lifelike as the default, and a world's own default (`aa46647`,
  `e0c1d68`; SCR-1840 to 1844, 1890, 1891, 1950).
- People and objects are used in a panel above the time bar, with an Interact button and the F key
  (`8ebb5c0`, `7301a05`; SCR-1880 to 1882, 1900 to 1902, 1959).
- Social answers show their odds and can gain or lose (`661ea1c`, `e04d930`; SCR-1830, SCR-1940).
- Completion replaces the PP record, EP is paid only where perks are, and perks climb by tier
  (`1111e0c`, `ff9a468`; SCR-1870, SCR-1961, SCR-1962).
- Themed worlds are Story worlds, three more trivia worlds ship, and the Test worlds are Tutorial
  worlds of one mechanic each (`72185f1`, `61f8ef6`, `8adc200`, `ab3e4ec`; SCR-1920, 1930, 1972 to
  1974).
- Kept items, meeting briefings, and a world's own starting point (`65f7e39`, `e04d930`,
  `00d912b`; SCR-1913, SCR-1941, SCR-2000, SCR-2001).

### Commits after 2.3

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| 63fd77e | 2026-12-26 | #370 | Docs: bring the manual, Help! pages and spec up to date with batches 1 to 8 |  |
| 4aa0377 | 2026-12-26 | #371 | Fix the Directory's key in the Menu and the music player covering the main menu |  |
| 13e1f4b | 2026-12-26 | #372 | Raise the built file's size budget to 100 MB | SCR-1820 |
| 083bb69 | 2026-12-26 | #373 | Add a style gallery test world for comparing rendering styles |  |
| 661ea1c | 2026-12-26 | #374 | Social test shows odds per color and rolls one with a bouncing slider | SCR-1830 |
| 847d847 | 2026-12-26 | #375 | Upgrade old worlds from the World Editor | SCR-1831 |
| e000fe8 | 2026-12-26 | #376 | Add a frame rate limit and tile props on big floors | SCR-1840 |
| 1111e0c | 2026-12-26 | #377 | Replace the PP record with Completion | SCR-1870 |
| aa46647 | 2026-12-26 | #378 | Add rendering styles with Lifelike as the default | SCR-1841 |
| 9405a31 | 2026-12-26 | #379 | Add the Comic and Pixel styles | SCR-1842 |
| d35c258 | 2026-12-26 | #380 | Add the Storybook style | SCR-1843 |
| b3b225a | 2026-12-26 | #381 | Add the Sketch, Noir, Papercraft and Cyber styles | SCR-1844 |
| 8ebb5c0 | 2026-12-26 | #382 | Talk to people and use objects in a bottom-center panel; pin the chat window | SCR-1880 |
| 44c2c64 | 2026-12-26 | #385 | Docs: add the visual editors proposal |  |
| f99f6f6 | 2026-12-26 | #383 | Fix style feedback: one typeface, light and dark, quieter floors, no Toybox | SCR-1890 |
| 72185f1 | 2026-12-26 | #387 | Rename Themed worlds to Story | SCR-1920 |
| cbae466 | 2026-12-26 | #384 | Fix the chat pin, panel buttons, task facts, game results and social strip | SCR-1900 |
| 0c4a071 | 2026-12-26 | #389 | Give every style its own walk, particles and portraits | SCR-1891 |
| e05f7db | 2026-12-26 | #386 | Fix menus, perk teleports and the phone display | SCR-1910 |
| 65f7e39 | 2026-12-26 | #390 | Add items to take and keep without a task |  |
| 61f8ef6 | 2026-12-26 | #388 | Add three trivia worlds and two scenarios a world | SCR-1930 |
| e0c1d68 | 2026-12-26 | #391 | Give worlds a default rendering style | SCR-1950 |
| 0cd85f1 | 2026-12-26 | #392 | Offer Upgrade a copy wherever an old blueprint is | SCR-1960 |
| 5c388cc | 2026-12-26 | #393 | Retake the welcome screen pictures in Lifelike | SCR-1980 |
| 7bdcf4b | 2026-12-26 | #394 | Faster world copy, title-case names, no blueprint schema world | SCR-1970 |
| dff3ae9 | 2026-12-27 | #395 | Give Lifelike portraits their larger head back | SCR-1981 |
| e04d930 | 2026-12-27 | #396 | Let social answers gain or lose, and brief each meeting step | SCR-1940 |
| d2d98b9 | 2026-12-27 | #398 | Add the approved designs of the eight story worlds |  |
| 7301a05 | 2026-12-27 | #399 | Keep dialog buttons in view, add Interact and About, and fix turning |  |
| 3527679 | 2026-12-27 | #400 | Give each new story world its own starting point in the designs |  |
| 8adc200 | 2026-12-27 | #401 | Rename the Test worlds to Tutorial worlds; days can end themselves | SCR-1973 |
| ff9a468 | 2026-12-27 | #397 | EP only with perks, quiz result screens and perk tiers | SCR-1961..1964 |
| 00d912b | 2026-12-27 | #402 | Give each world its own starting point | SCR-2000, SCR-2001, D-2040 |
| ab3e4ec | 2026-12-27 | #403 | Rework the tutorial worlds so each teaches one mechanic | SCR-1974 |

## 2.3 (2026-12-26)

The spec, the manual, the Help! pages and every game picture brought up to date with feedback
batches 1 to 8.

### Changes since 2.2

- A switched-off button says why when pressed; UI scale runs from 60 to 140 %; meetings cannot be
  deleted (`e971b5d`; SCR-1730 to 1734).
- Blueprint version 3 with floor and room labels, one question bank, one Access, Schedule and Sounds
  file per world, and no authored faces (`90191e4`; SCR-1740, SCR-1741).
- One hint button, 4 hour cooldowns, five new perks and tester chat codes (`aab9453`; SCR-1750,
  SCR-1751).
- One result screen for every minigame (`3efe9ad`; SCR-1760).
- Rooms are discovered by entering, People is now the Directory, the map zooms (`94610b6`;
  SCR-1770).
- Only trivia and minigames can be abandoned; Reputation is a bonus on the week's EP and PP; Exit,
  a mail popup and other popups (`ffa675e`; SCR-1780 to 1783).
- World Editor: saved-only views, held Discard changes, searchable Help (`0c6bddb`; SCR-1790).
- Video Game 1 has three rooms a path (`6cdb2b4`; SCR-1800, SCR-1801).

### Commits after 2.2

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| 6092854 | 2026-12-23 | #355 | Docs: sync with main and fold the log entries | |
| 525af8b | 2026-12-25 | #356 | Docs: one feedback tracker as the source of truth | |
| fa372c4 | 2026-12-25 | #357 | Draft designs for three trivia worlds | |
| 9597d91 | 2026-12-25 | #359 | Video Game Trivia gets its own design file | |
| 9b6cb5f | 2026-12-25 | #360 | Fix the lost Esc; skip smoke tests for docs-only changes | D-1760 |
| 73969f2 | 2026-12-25 | #358 | Draft designs for themed worlds and office proposals | |
| 3ffe7e7 | 2026-12-26 | #361 | Remove unused code and split the largest files | D-1770 |
| e971b5d | 2026-12-26 | #362 | Batch 1 bugs | SCR-1730 to 1734 |
| 90191e4 | 2026-12-26 | #363 | Blueprint and world file formats | SCR-1740, SCR-1741 |
| aab9453 | 2026-12-26 | #364 | Hints and perks | SCR-1750, SCR-1751, D-1800 |
| 3efe9ad | 2026-12-26 | #365 | Minigames | SCR-1760, D-1810 |
| 94610b6 | 2026-12-26 | #366 | Map and Directory | SCR-1770, D-1820 |
| ffa675e | 2026-12-26 | #367 | Game UI | SCR-1780 to 1783 |
| 0c6bddb | 2026-12-26 | #368 | World Editor feedback | SCR-1790, D-1840 |
| 6cdb2b4 | 2026-12-26 | #369 | Video Game 1 rooms, Topple swings | SCR-1800, SCR-1801 |

## 2.2 (2026-12-24)

The player manual is now a short guide in the style of a video game manual, with the pages for world
makers in [world-making.md](../manual/world-making.md).

### Changes since 2.1

- New names: a world (was scenario) holds scenarios (was variants), played as a character (was
  avatar) among NPCs (was coworkers); premade worlds are Themed, and a Challenge class is added
  (`726a590`, `7777d2e`; SCR-1530, SCR-1531, SCR-1610).
- Questions are timed and, like minigames, can only be answered or abandoned; each Help charge has
  its own button (`f0057a2`; SCR-1540 to 1542).
- One button style colored by what a press does, one Start and Submit for every minigame, and
  talk dialogs titled by the kind of talk, with social gains as bars (`b021819`, `d48d815`,
  `1a60e0b`; SCR-1550 to 1552, SCR-1560 to 1564).
- Weeks of 1 to 5 days, a minimum Reputation, ending multipliers and locked scenarios (`f1e2f33`,
  `6864e6b`, `24f9e11`; SCR-1585, SCR-1450, SCR-1510, SCR-1511).
- Perks bought with EP (`67b0d8e`, `3287a6c`, `77d1a9d`; SCR-1290 to 1300, SCR-1400, SCR-1401).
- Topple & Co. gains "Ep. 2: Return to Sender" (`751a58a`, `209cc48`; SCR-1520, SCR-1521).
- A welcome screen, one logo, a UI scale for each screen area, a phone map that zooms, and pictures
  that open larger (SCR-1380, SCR-1480, SCR-1462, SCR-1590, SCR-1430).
- The first Challenge world, the Video Game Trivia Challenge: four paths with a few lives, PP per
  answer, a trophy and a keepsake per path (`a5593412`, `b491ddd7`, `949eda2b`; SCR-1630,
  SCR-1670 to 1672).
- Walks end facing what they were for, unread pictures show a blue "i", doors have knobs, rooms have
  readable signs, perk descriptions pop up at the icon, and a building with no scenario is known
  from the start (`a39b034e`, `51684fb8`, `de114dc5`, `ef621630`, `0bd6671b`; SCR-1641, SCR-1650,
  SCR-1660, SCR-1685, SCR-1690, SCR-1691).

### Commits after 2.1

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| c7ce144 | 2026-12-23 | #287 | Docs: refresh the manual and screenshots |  |
| 06ef92a | 2026-12-23 | #288 | Add greeting voices by gender and character, and AI credits |  |
| 7bfe7a2 | 2026-12-23 | #290 | Polish game screen and Play table | SCR-1220 to 1222 |
| 8f2d746 | 2026-12-23 | #289 | Fix the game speed setting having no effect | D-1280 |
| 7b746f0 | 2026-12-23 | #291 | Add four menu tracks and store menu music at 80 kbps | SCR-1250 |
| a080fec | 2026-12-23 | #292 | Make voices easy to hear and set, and preview coworkers |  |
| fb0d341 | 2026-12-23 | #293 | Raise the built file's size budget to 35 MB | SCR-1270 |
| cc5a792 | 2026-12-23 | #294 | Smoke test: wait for the clock before reading the game speed |  |
| 9ff7c37 | 2026-12-23 | #295 | Download the web version's songs when they play | SCR-1280 |
| c6bd28f | 2026-12-23 | #297 | Edit coworkers visually, mark previewer tabs, drop the wordless voices | SCR-1310 to 1312 |
| 68a87f6 | 2026-12-23 | #299 | Remove the unused importer and content-pack code | SCR-1340, D-1390 |
| 67b0d8e | 2026-12-23 | #296 | Add perks bought with EP: the tree, equipping and the first eight | SCR-1290, SCR-1291 |
| 3287a6c | 2026-12-23 | #301 | Add the other twelve perks and offer all of them in Launch Week | SCR-1300, D-1350 |
| 1a22de2 | 2026-12-23 | #300 | Show the menu player as silent when the browser blocks sound | SCR-1320 |
| b5b388a | 2026-12-23 | #298 | Halve the confirming hold to 1 second | SCR-1350 |
| 97583f3 | 2026-12-23 | #303 | Remove the remaining unused leftovers | SCR-1341, D-1391 |
| 52e1c8e | 2026-12-23 | #305 | Arrange docs/ in subfolders under one master README | D-1420 |
| 0c6fc56 | 2026-12-23 | #304 | Harden scenario files and API key storage, audit dependencies in CI | SCR-1360, SCR-1361, D-1410 |
| 289d530 | 2026-12-23 | #306 | Add a security section to the software engineering page |  |
| d88c0c6 | 2026-12-23 | #310 | Polish social questions, test scenarios and the top right corner | SCR-1410 to 1412 |
| 7015ebd | 2026-12-23 | #302 | Measure difficulty with auto play; propose a second Launch Week variant | SCR-1330, D-1380 |
| 386b276 | 2026-12-23 | #307 | Add a welcome screen before the main menu | SCR-1380, D-1430 |
| 9b04063 | 2026-12-23 | #312 | Show PP Record with a tooltip, add Leave Work, calm the sparkles | SCR-1420, SCR-1421, D-1470 |
| 4c6f460 | 2026-12-23 | #314 | Document simulated play testing as a repeatable design step | D-1490 |
| 54d7653 | 2026-12-23 | #311 | Parse and check each scenario folder once, so the Play list opens at once | D-1450 |
| abe8f48 | 2026-12-23 | #308 | Manual: People editor, voices and other recent changes |  |
| 7a6d09c | 2026-12-23 | #315 | Give the game one purple logo |  |
| 6864e6b | 2026-12-23 | #319 | Add a minimum Reputation per variant and clearer day results | SCR-1450, SCR-1451 |
| 12f4165 | 2026-12-23 | #317 | Show "Click to start" on the welcome screen as plain text |  |
| 2e5ce8c | 2026-12-23 | #313 | Start notifications in the bottom right corner; make the use prompt a button | SCR-1460, SCR-1461 |
| a16bde3 | 2026-12-23 | #316 | Name table units once, in the column heading |  |
| 45d1502 | 2026-12-23 | #321 | Zoomable pictures everywhere and a numbered Help screen list | SCR-1430, SCR-1431 |
| 232694a | 2026-12-23 | #320 | Open the start popup once the office has loaded, with the day held | SCR-1500 |
| 77d1a9d | 2026-12-23 | #309 | Redesign the perk screen, add Remote Work and fix perks on reload | SCR-1390, SCR-1400, SCR-1401 |
| 886ed10 | 2026-12-23 | #318 | Make the player's face follow Reputation | SCR-1470 |
| c239270 | 2026-12-23 | #324 | Fix the smoke test's reload step on main |  |
| f692699 | 2026-12-23 | #323 | Propose Ep. 2: Return to Sender in the Launch Week design | SCR-1520 |
| 24f9e11 | 2026-12-23 | #325 | Endings multiply the week's EP and PP, and variants can require another | SCR-1510, SCR-1511 |
| b122e25 | 2026-12-23 | #326 | One picture list, and the manual for the new screens | D-1481 |
| a0e9829 | 2026-12-23 | #322 | Add a UI tab with a scale for each area of the screen | SCR-1462 |
| 726a590 | 2026-12-23 | #327 | Rename Scenario to World, Variant to Scenario and related names | SCR-1530, SCR-1531, D-1580 |
| f1e2f33 | 2026-12-23 | #330 | Shorten test worlds and add day counts | SCR-1585 |
| 08942cb | 2026-12-23 | #329 | Make the phone map usable and tidy the phone screen | SCR-1590, SCR-1591, SCR-1595, D-1640 |
| f0057a2 | 2026-12-23 | #331 | Time the questions, keep them open until answered, and show each Help charge | SCR-1540, SCR-1541, SCR-1542, D-1590 |
| b021819 | 2026-12-23 | #333 | Give every button one style, colored by what a press does | SCR-1550 |
| 751a58a | 2026-12-23 | #332 | Build Ep. 2: Return to Sender | SCR-1520 |
| 0fbe6ca | 2026-12-23 | #328 | Add the game vision and the Challenge worlds design |  |
| d48d815 | 2026-12-23 | #335 | Polish the minigames: one Start and Submit, Play again at the foot, retry after Abandon | SCR-1551, SCR-1552 |
| 933c2a7 | 2026-12-23 | #337 | Fill the upright phone's row with the clock bar | SCR-1596, D-1646 |
| 1a60e0b | 2026-12-23 | #336 | Polish talk dialogs and hints | SCR-1560 |
| 209cc48 | 2026-12-23 | #334 | Share config between Topple & Co.'s episodes |  |
| 7777d2e | 2026-12-23 | #338 | Rename colleague to NPC; offer Random only with a choice | SCR-1610, SCR-1611, D-1660 |
| 90c9917 | 2026-12-23 | #339 | Make the manual a short player's guide and retake the pictures | SCR-1620 |
| fc2ca77 | 2026-12-23 | #340 | Keep the upright phone's clock bar from staying short | SCR-1640 |
| a559341 | 2026-12-23 | #341 | Add the Video Game Trivia Challenge, the first Challenge world | SCR-1630 |
| 51684fb | 2026-12-23 | #342 | Mark unread pictures with a blue "i" | SCR-1650 |
| ef62163 | 2026-12-23 | #343 | Perk descriptions pop up beside the icon; checkbox under +/- | SCR-1660 |
| a39b034 | 2026-12-23 | #344 | Walk up to things in front of them, facing them | SCR-1641 |
| b491ddd | 2026-12-23 | #346 | Rebuild the Trivia Challenge as four paths with trophies | SCR-1670 |
| de114dc | 2026-12-23 | #347 | Door knobs and room signs | SCR-1690, SCR-1691 |
| 7ea4643 | 2026-12-23 | #345 | Polish questions, perk tree, tooltip and test worlds | SCR-1680 to 1684 |
| 0bd6671 | 2026-12-23 | #348 | Know every floor of a building with no scenario | SCR-1685 |
| 949eda2 | 2026-12-23 | #349 | Add a collectible at the end of each Challenge path | SCR-1672 |

## 2.1 (2026-12-23)

The design documents are tidied and brought in line with the code on `main`: game speed in place of
a day length, phone layout and light or dark mode, the computer's apps, the character sheet and
sound in [05](../spec/05-gameplay.md), [04](../spec/04-world-format.md) grouped by section, a "Where to look"
table, and no stale parts. The page that only said it had moved (`ai-showcase.md`) is gone.

### Changes since 2.0

- Auto play and hints on the task list (`f8c5efb`, `7a5e2f4`; SCR-1020 to 1022, #258, #267).
- Task goals on the maps and silhouettes of unvisited floors (`3bd2149`; SCR-1040, SCR-1041, D-1090,
  #259).
- Door and stairs state, a dotted walking path, window doors, door colors, wandering coworkers, and
  the player's arrow in the leading social capital's color (`01b9b84`, `1b52795`; SCR-970 to 977,
  D-1020, #256, #262).
- Popups keep between the stats and the clock, a tighter phone layout, 100 % as the default scale,
  and minigames that fit it (`9d7c906`, `6876f83`; SCR-960 to 962, D-1010, #254, #264).
- Scenario Inspector and editor: less text, hold buttons, minigame levels in each game's tab, dark
  mode (`1620d75`; SCR-990 to 993, D-1040, D-1041, #253).
- Launch Week: every room has a purpose, lines and pictures of one day, insights, objects with
  games, pocket toys and its own minigame look (`842b939`, `559fc40`, `3aa5c16`, `0e06a29`;
  SCR-1060 to 1066, #261, #266, #268, #271).
- A scenario can give minigames a title and a line of its own (SCR-1053), and show the company logo behind
  them (`5eafeb6`; SCR-1054, #270).
- A tracker on screen shows the day's objectives and open tasks; the menu counts open tasks and
  marks a new meeting invitation (`829c846`; SCR-1030, SCR-1031, D-1080, #260).
- The Menu's windows are apps on the computer, with a company picture behind the desktop, click
  sounds, grayed-out trivia answers and song progress on the music player (`d928002`; SCR-1000 to 1004,
  D-1050, #263).
- Less text on Settings, character and day screens: objective bars, plain-word character sheet, a
  Display and an LLM API tab, no units setting, no sandbox check (`b58a75a`; SCR-980 to 985, D-1030, D-1031, #255).
- Objects in rooms offer minigames: a little EP once a day and free practice, with a built-in model
  per game (`37bcdcd`; SCR-1050 to 1052, D-1100, #265).
- A locked door can open when a task is accepted; Launch Week keeps a new player at the desk until
  then (`58de9fc`; SCR-1010, D-1060, #257).
- Collectibles with a visual inventory and records across runs, and EP and a map bar for exploring
  floors (`f3e5274`; SCR-1070 to 1072, D-1120, #269).
- MIT license, and project rules on violence, real people and real building data (SCR-940, D-990).
- Music and sound effects: an audio bank and a sound layout, volume settings, and audio prompts in
  Create from AI (SCR-820, D-870).
- Built-in music, effects and greetings, a music player on the main menu, and floor music in the
  test scenarios (SCR-821, D-871).
- Avatars have their own file (`cfg/avatars.json`), variants file version 3, and a visual avatar
  editor (SCR-700, SCR-701).
- Avatars are separate from variants, with optional strengths and weaknesses; variants file
  version 2 (`dc5efd8`; SCR-620, D-670, #212).
- Minigame offers can be repeatable (`repeatable` in the task bank); the Scenario Editor has one
  Minigames tab with a puzzle Preview (`939359d`; SCR-650 to 652, #216).
- A coworker's dialog starts an accepted task, work talk odds are a bar, and the chat triangle no
  longer disappears (`5e8d748`; SCR-640 to 642, D-690, #217).
- Personality types, per-person greetings, work talks and chat manner, and one scored AI chat per
  coworker per day beside the offline question (`03e0b11`; SCR-670, SCR-671, D-720, #219).
- A blue circle shows that today's AI chat with a coworker has counted (`ca28c6e`; SCR-672,
  #220).
- The Help! pages and the manual show in-game screenshots where they showed the screen, taken by
  `npm run screenshots`.
- Minigame polish: feedback in every game, Submit for Cable Connect and Spot the Typo, drag and
  drop in Calendar Tetris, a longer Coffee Run, and one coworker per game in Test: Minigames
  (SCR-690 to SCR-693, #222).
- Every minigame has 10 easy, 10 medium and 10 hard levels built in, with time limits and new
  mechanics to make them harder; a task only names a game and a difficulty, and AI no longer writes
  levels (SCR-760, SCR-761, D-810).
- A work talk can name its prompt for a day (SCR-710). Designs of premade scenarios live in
  [scenario-designs/](../world-designs/README.md), Launch Week first.
- A Meeting Memory level can say whose faces to match: coworkers or people made up for the level
  (SCR-711).
- Launch Week, the first premade scenario; inbox mails keep their line breaks (D-760).
- Social questions can belong to a person or type, and their answers say how they land (SCR-800).
- A lobby or open work area behind doors hides its contents like any other room (SCR-890). Launch
  Week has pictures in its hallways and uses the built-in minigame levels.
- One kind of user scenario wherever it is kept; Copy replaces Import and "Copy to my scenarios"; Location, EP and size columns (SCR-840, D-890).
- Which element uses which is listed in each schema (`x-uses`, SCR-841).
- Scenarios kept in the browser can be moved to the connected folder (SCR-842).
- Launch Week has floor music, outfits, themed thoughts and ending lines for social capital
  (SCR-920).
- Launch Week plays "Wind-up Waltz" on every floor; a sound can say who made it (SCR-930).
- The full map and the Blueprint View have a legend (`c3083d1`; SCR-864, #244).
- Every floor loads at the start, with a floor dropdown on the map of a tall building (`a45154e`;
  SCR-770, SCR-771, #234).
- The daily popup holds the game, figures have facing arrows, and phones scale the UI (`2b1211e`;
  SCR-860 to 863, D-910, #241).
- Social capitals are Skill, Vibe, Power and Rules everywhere (`2b2d107`; SCR-870, D-920).
- People filters by capital, "Scenario Tester" title, and AI chat scored across the coworker's own
  range (`b851025`; SCR-871 to 873, D-921).
- Doors open only when someone heads through them (`5420533`; SCR-830, #238).
- Inbox marks, an Events tab, and a reload that restores the chat window (`b2e2bb6`; SCR-780 to
  782, #236).
- Start popup bars and day tabs, and the social results layout (`3515a7e`; SCR-790 to 792, D-840).
- Avatars have first and last names and clothes, as do coworkers (`664f8d6`; SCR-850 to 853,
  D-900, #243).
- Minigames score by time and care, and a closed game can be resumed (`8f79356`; SCR-810, SCR-880,
  #242).
- Thought bubbles (`4852257`; SCR-854, D-901, #245).
- One small test scenario per feature (`7cc0c17`; SCR-900, D-950, #246).
- The music player shows on every menu screen (`a0213e1`; SCR-910, D-960, #248).
- The play screen's clock stays clear of the mail line in a narrow window; the manual and its
  screenshots are refreshed (D-1000).
- Every room of Launch Week has a purpose at least once in the week (`842b939`; SCR-1060, #261).
- Pictures, decorations and lines can be there on some days only, and a work talk can have a better
  answer for a player who has read a picture. Launch Week uses all three (`559fc40`; SCR-1061 to 1063, #266).
- Launch Week has ten objects with a minigame, harder as the week goes on (`3aa5c16`; SCR-1064, #268).
- Launch Week hides a set of pocket toys, and its minigames carry the company logo and their own words
  (SCR-1065, SCR-1066).

### Commits after 2.0

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| 30983d7 | 2026-12-22 | #214 | Design spec 2.0: rewrite from the code, UI style guide, commit IDs | SCR-610, D-660 |
| 939359d | 2026-12-22 | #216 | Minigames: easy testing and puzzle previews in the editor | SCR-650, SCR-651, SCR-652 |
| a79f6a1 | 2026-12-22 | #213 | Sample a PNG picture in the Full Scenario Test | D-710, D-711 |
| 64dbcc5 | 2026-12-22 | #215 | Showcase: add key wins and the design review |  |
| 5e8d748 | 2026-12-22 | #217 | NPC task start, odds bars, inventory boxes, chat triangle fix | SCR-640, SCR-641, SCR-642, D-690 |
| dc5efd8 | 2026-12-22 | #212 | Split avatars from variants | SCR-620, D-670 |
| 03e0b11 | 2026-12-22 | #219 | Personality types and one scored AI chat a day | SCR-670, SCR-671, D-720 |
| ca28c6e | 2026-12-22 | #220 | A circle over the head for today's AI chat | SCR-672 |
| c1e0137 | 2026-12-22 | #221 | Manual and Help: recent features and in-game screenshots |  |
| bb2c18d | 2026-12-22 | #224 | Visual avatar editor; avatars in their own file | SCR-700, SCR-701, D-750 |
| 071abcc | 2026-12-22 | #222 | Polish the minigames | SCR-690, SCR-691, SCR-692, SCR-693, D-740 |
| 41bb80d | 2026-12-22 | #226 | CI: move actions off the deprecated Node 20 runtime |  |
| aba6101 | 2026-12-22 | #223 | Launch Week design in docs, talks tied to a day, chosen faces in Meeting Memory | SCR-710, SCR-711 |
| dfd63ee | 2026-12-22 | #225 | Settings: live preview, fixed top, tab order, no Data in game | SCR-730, D-780 |
| 49b9821 | 2026-12-22 | #227 | Blueprint editor: View and Test tabs, floor dropdown, pan and zoom | SCR-740, D-790 |
| 7f06bcc | 2026-12-22 | #229 | Launch Week, the first premade scenario | D-760 |
| c62b861 | 2026-12-22 | #230 | Eleven personality types: pairs and a neutral one | SCR-750, D-800 |
| be7af59 | 2026-12-22 | #231 | Best practices for scenario design, in the Create from AI package |  |
| 5de5163 | 2026-12-22 | #228 | Color-code scenario sections, order Dependencies like the tabs, folder status top right | SCR-720, D-770 |
| 66ebb0f | 2026-12-22 | #232 | Social answers that depend on what they say; new Launch Week questions | SCR-800 |
| 3515a7e | 2026-12-22 |  | Start popup bars and day tabs, social results layout, weekday popup heading | SCR-790, SCR-791, SCR-792, D-840 |
| d4a2851 | 2026-12-22 |  | Merge main |  |
| bc3af31 | 2026-12-22 | #233 | Shared minigame levels: 30 per game | SCR-760, SCR-761, D-810 |
| 0dea377 | 2026-12-22 |  | Merge main |  |
| 5420533 | 2026-12-22 |  | Doors open only when someone heads through them | SCR-830 |
| 24ffe99 | 2026-12-22 |  | Merge main |  |
| 7f67087 | 2026-12-22 | #237 | Launch Week: hidden rooms behind doors, hallway pictures, shared levels | SCR-890 |
| a45154e | 2026-12-22 | #234 | Fast maps on tall buildings: load every floor at start, floor dropdown | SCR-770, SCR-771, D-820 |
| 9420a90 | 2026-12-22 |  | Merge main |  |
| 2b1211e | 2026-12-22 | #241 | Day popup holds the game, facing arrows, scenario name, phone scale | SCR-860, SCR-861, SCR-862, SCR-863, D-910 |
| 2b2d107 | 2026-12-22 |  | Social capitals are Skill, Vibe, Power and Rules everywhere; old files still load | SCR-870, D-920 |
| e58d2d8 | 2026-12-22 |  | Fix lint in axis-names |  |
| c3083d1 | 2026-12-22 | #244 | Compact legend under the Blueprint View and the full map | SCR-864 |
| b851025 | 2026-12-22 |  | People capital filters, tester title, Stats tab last, AI chat scored across the coworker's range | SCR-871, SCR-872, SCR-873, D-921 |
| cbe7939 | 2026-12-22 |  | Merge the doors branch (#238, SCR-830) |  |
| edcbd89 | 2026-12-22 |  | Merge main |  |
| b2e2bb6 | 2026-12-22 | #236 | Inbox marks, no invites in Tasks, Events tab, reload restores the chat window | SCR-780, SCR-781, SCR-782, D-830 |
| d803bcf | 2026-12-22 |  | Merge main |  |
| 925c9a2 | 2026-12-22 |  | Merge pull request #235 from sei-szhang/claude/project-thread-xcv9e5 |  |
| 6f3c997 | 2026-12-22 | #239 | Music, sound effects and a menu music player | SCR-820, SCR-821, D-870, D-871 |
| 664f8d6 | 2026-12-22 | #243 | Avatar first and last name, clothes for avatars and coworkers, white portraits, bar-colored sliders | SCR-850, SCR-851, SCR-852, SCR-853, D-900 |
| 8f79356 | 2026-12-22 | #242 | Minigames: score by time and care, no replay after Abandon, Resume, smaller window | SCR-810, SCR-880, D-860, D-930 |
| 17cabbe | 2026-12-22 | #240 | One kind of user scenario, move to folder, Copy, new list columns, x-uses | SCR-840, SCR-841, SCR-842, D-890 |
| 4852257 | 2026-12-22 | #245 | Thought bubbles at Reputation and social capital marks and after leaving a minigame | SCR-854, D-901 |
| 7cc0c17 | 2026-12-22 | #246 | One small test scenario per feature | SCR-900, D-950 |
| b40c1fb | 2026-12-22 | #247 | Launch Week: music, outfits, themed thoughts | SCR-920 |
| a0213e1 | 2026-12-22 | #248 | Music player on every menu screen, closer greeting voices, Play first | SCR-910, D-960 |
| 959c389 | 2026-12-22 | #250 | Launch Week plays "Wind-up Waltz"; sounds can say who made them | SCR-930, D-980 |
| af7e044 | 2026-12-22 | #249 | Add the MIT license and acceptable-use rules | SCR-940, D-990 |
| 41b763e | 2026-12-22 | #251 | Turn the AI showcase into Software Engineering Best Practices |  |
| d5b465c | 2026-12-22 | #252 | Manual, Help and docs: refresh for the latest features, retake screenshots | D-1000 |
| 1620d75 | 2026-12-22 | #253 | Scenario Inspector and editor feedback: less text, hold buttons, levels per game, dark mode | SCR-990, SCR-991, SCR-992, SCR-993, D-1040, D-1041 |
| 9d7c906 | 2026-12-22 | #254 | Keep popups between the stats and the clock; tighter phone layout; 100 % default | SCR-960, SCR-961, D-1010 |
| 01b9b84 | 2026-12-22 | #256 | 3D world feedback: door and stairs state, walking path, window doors, wandering coworkers | SCR-970, SCR-971, SCR-972, SCR-973, SCR-974, SCR-975, SCR-976, D-1020 |
| f8c5efb | 2026-12-22 | #258 | Text bubbles fit their text; add the auto play planner | SCR-1020, SCR-1021 |
| 842b939 | 2026-12-22 | #261 | Every room of Launch Week has a purpose | SCR-1060 |
| b58a75a | 2026-12-22 | #255 | Less text on Settings, character and day screens | SCR-980, SCR-981, SCR-982, SCR-983, SCR-984, SCR-985, D-1030, D-1031 |
| 3bd2149 | 2026-12-23 | #259 | Show task goals on the maps | SCR-1040, SCR-1041, D-1090 |
| 829c846 | 2026-12-23 | #260 | Show objectives and open tasks on screen | SCR-1030, SCR-1031, D-1030, D-1031, D-1080 |
| 6876f83 | 2026-12-23 | #264 | Fit every minigame in the game window on phones | SCR-962 |
| 37bcdcd | 2026-12-23 | #265 | Objects in rooms offer minigames: built-in models, EP once a day, practice | SCR-1050, SCR-1051, SCR-1052, D-1100 |
| 1b52795 | 2026-12-23 | #262 | Player arrow and target take the leading social capital's color | SCR-977 |
| 559fc40 | 2026-12-23 | #266 | Hints, changing rooms and insights in Launch Week | SCR-1061, SCR-1062, SCR-1063 |
| 7a5e2f4 | 2026-12-23 | #267 | Auto play and hints | SCR-1022 |
| 3aa5c16 | 2026-12-23 | #268 | Ten objects with minigames in Launch Week | SCR-1064 |
| d928002 | 2026-12-23 | #263 | Menu apps on the computer, desktop logo, click sounds, song progress | SCR-1000, SCR-1001, SCR-1002, SCR-1003, SCR-1004, D-1050 |
| 58de9fc | 2026-12-23 | #257 | Keep new players at the desk until they accept a task | SCR-1010, D-1060 |
| f3e5274 | 2026-12-23 | #269 | Add collectibles, a visual inventory and a discovery bar | SCR-1070, SCR-1071, SCR-1072, D-1120 |
| 5eafeb6 | 2026-12-23 | #270 | Scenario words and logo in minigames | SCR-1053, SCR-1054 |
| 0e06a29 | 2026-12-23 | #271 | Pocket toys and minigame looks in Launch Week | SCR-1065, SCR-1066 |
| b75c399 | 2026-12-23 | #272 | Manual, Help, README and design docs: refresh after the feature wave | D-1130 |
| 7b2c0d8 | 2026-12-23 | #273 | Auto play works only for the objectives and asks before its first start | SCR-1100, D-1150 |
| 799f1d3 | 2026-12-23 | #274 | Docs: index every brief written for other AIs and credit them |  |
| dbea4c1 | 2026-12-23 | #276 | Add a brief for more NPC greeting voices |  |
| 7ee5701 | 2026-12-23 | #275 | Add collectible, pickup and minigame sounds | SCR-1120, SCR-1121 |
| c80b23a | 2026-12-23 | #278 | Bigger-headed, more detailed people | SCR-1140, D-1190 |
| 8912c19 | 2026-12-23 | #279 | List music and sounds apart in the audio preview, with length and size | SCR-1122 |
| f508c63 | 2026-12-23 | #281 | Ask before Back leaves a run, show only a slice through window doors, say what accepting opens | SCR-1130, SCR-1131, SCR-1132 |
| f98b313 | 2026-12-23 | #280 | Tighten the phone layout, make map floors a dropdown | SCR-1090, SCR-1091, SCR-1092 |
| a8dc148 | 2026-12-23 | #277 | Add a game speed setting and coworker greetings | SCR-1110, SCR-1111, D-1160 |
| 50681e5 | 2026-12-23 | #283 | CI: give every commit on main its own run, so quick merges cancel none | D-1230 |
| 9c47900 | 2026-12-23 | #282 | Add two menu tracks made by Claude: Paper Trail and Window Seat | SCR-1170 |
| dfef06d | 2026-12-23 | #284 | Game windows follow light or dark mode | SCR-1093 |
| e7d3baa | 2026-12-23 | #285 | Rearrange the phone game screen; collectibles tab; social results only | SCR-1190, SCR-1191, SCR-1192, SCR-1193 |

## 2.0 (2026-12-22)

The spec is rewritten from the code on `main` (everything after `64c5935`) and describes only what
exists now.

### Product
- Buildings come from a blueprint written by a person or an AI, not from screenshots. The image
  importer, building editor and OCR were removed (`164ba97`, `47683e5`, `1ed0312`).
- The Work Week replaces the earlier Phase 2 plan: Inbox, tasks, coworkers, quiz and Sudoku,
  scorecard, EP and PP (`cd838af`, `8606b29`, `16d7f77`, `4cb6602`, `b7db492`). The needs system
  is gone (`e192e31`).
- Scenarios are `.scnr` packages with variants, in Blueprint, Manifest and Library sections
  (`e98c64e`, `6f456c4`, `2213841`, `0a50d0f`, `c0591a4`, `27a2858`).

### Gameplay
- Reputation risk and social capital (`6ca9aad`, `d90d89e`, `8278d0a`, `31e6312`).
- Meetings and calendar (`9534f56`, `17e4ded`, `6ab26a6`). Task chains, epics, fetch tasks and
  tasks at a place (`d28608e`, `5ec5d93`, `d888975`, `397337d`).
- Access rules for doors and floors (`7be64bc`, `5c9b661`).
- Difficulty, starting values, daily objectives, going home and endings (`b283570`, `af95b24`,
  `397337d`). Variant popup (`f5eb17f`, `ecc28ef`).
- Eleven minigames (`89efbfb`, `33c1b80`, `8048723`). Help with a cooldown (`dd95baf`, `f3c8a54`).
- Saving: a run is dropped when left; high scores and the EP bank stay (`741dc52`, `18bd0ad`,
  `f02cbbf`, `8caaf0c`).
- Coworkers walk, change floors, greet and have appearances (`d705eda`, `c63c497`, `d9899b3`,
  `f5b1c02`).
- First person hides the labels of coworkers out of sight (`3d7786f`).

### World and screens
- First-person view, windows, stairs, wall and floor pictures (`26900a0`, `eb9f3c1`, `c4f02aa`,
  `6e819b4`). Automatic doors and always run (`9948e6f`).
- HUD, character sheet, inventory, People, maps and popups, overhead marks (`80964ee`, `588558a`,
  `ca9d6e7`, `f4e3180`, `aa86df7`, `87b64ed`, `f5abd81`). Phone layout and UI scale (`48f85af`,
  `1424fc4`).
- Play lobby filters, Scenario Inspector and Editor, Create from AI, in-app manual (`020e782`,
  `ba25ce7`, `52f7346`, `0248aca`, `04e16d2`, `e6d1b21`).

### Engineering
- CI shards, build report, longer test timeout (`49dd48c`, `a486da4`, `bdd8418`).

### Documents
- New: [09 UI style guide](../spec/09-ui-style-guide.md) with screenshots, ADR-017, ADR-018,
  [04 Scenario format](../spec/04-world-format.md) (from the scenario folder, content format and
  authoring documents).
- The Work Week documents were merged into documents 01 to 10. Schemas moved from
  `docs/workweek/schemas/` to `docs/schemas/`. The Python fixture checker was removed; the app's
  own checks and the tests cover it.
- Removed: the notation, importer, building editor, Phase 2, content pack, authoring and manual
  outline documents, spikes, ADR-009 and ADR-012 to 014, and the structured floor-plan proposal.
  They are in history at `27a2858`.
- Code comments that cite "doc NN §N" use the 1.2 numbering. Read them with `git show
  64c5935:docs/<file>`.

### Commits after 1.2

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| 32590a8 | 2026-12-15 | #27 | feat(game): full-floor map with room search and cross-floor walking | SCR-022 |
| b21b527 | 2026-12-15 | #28 | fix(render,game): picking hits walls and props before the floor |  |
| ef02b2e | 2026-12-15 | #31 | feat(editor): editor model with undo, save conversion, align and link | SCR-023 |
| 1ca41a4 | 2026-12-15 | #32 | feat(editor): import wizard from screenshots to a playable building |  |
| a22a93c | 2026-12-16 | #38 | feat(importer): re-tune on the floor-plan extraction suite | SCR-024 |
| 2470226 | 2026-12-16 | #41 | World: whole-building scale, solid doorless rooms, safe spawn | SCR-025 |
| 26c5888 | 2026-12-16 | #42 | feat(editor): click the plan to place start points and link stairs/elevators; delete saved buildings |  |
| ec9edc5 | 2026-12-16 | #43 | fix(render): smooth camera look-ahead, stable shadows, red frame on restricted doors |  |
| 2089a6c | 2026-12-16 | #44 | feat(play): 9to5 clock with % bar and 5 PM rollover to the next day | SCR-026 |
| f4429c5 | 2026-12-16 | #45 | feat(play): Free Play and Timed (9to5) modes in the lobby |  |
| eb0b9b3 | 2026-12-16 | #46 | feat(play): computer station at the start point with an AI Chat app | SCR-027 |
| 4883c75 | 2026-12-16 | #47 | fix(editor): plan clicks land under the cursor; hand-placed start points win; easier stair links |  |
| 893a76b | 2026-12-16 | #48 | fix(editor): save moves off-wall doors onto their nearest wall instead of failing |  |
| 060d903 | 2026-12-16 | #49 | feat(app): Edit saved buildings from the Play lobby; blueprint file names on Extract and scale |  |
| b9e6bbf | 2026-12-16 | #50 | feat(editor): Rooms step plan with unlabeled rooms, Next unlabeled, click-to-fill missed rooms |  |
| 0f105e9 | 2026-12-16 | #51 | feat(editor): sanitized geometry export for diagnosing real plans |  |
| e78fd20 | 2026-12-16 | #52 | fix(importer): close doors jamb to jamb; host only walls a door sits in |  |
| bcc3a40 | 2026-12-16 | #53 | fix(importer): cut holes into room outlines; 41-case suite ratchet |  |
| 0b19b82 | 2026-12-16 | #54 | fix(importer): pair gaps at skewed jamb stubs; door gaps 8-96 px |  |
| e418d01 | 2026-12-16 | #55 | fix(play): computer opens only within reach; distinct station prop and minimap mark |  |
| 01134f1 | 2026-12-16 | #56 | Proposal: structured floor-plan input (docs only) |  |
| 164ba97 | 2026-12-16 | #57 | feat(plan): 9to5-floorplan v1 schema, validator, compiler; retire 41-case suite from CI | SCR-028 |
| 47683e5 | 2026-12-16 | #58 | feat(app): Floor Plans viewer: open/paste file, problem list (zoom, copy, download), play |  |
| 21a6de7 | 2026-12-17 | #59 | feat: floorplan spec authoring package in repo and AI-neutral instructions in Floor Plans |  |
| 199c15f | 2026-12-17 | #60 | fix(play): doors swing into rooms, no lintel over openings, plaque at every door, no click pop-up |  |
| f6fd7b9 | 2026-12-17 | #61 | feat(app): footer shows commit and build time (issue #24) |  |
| 68a75f0 | 2026-12-17 | #62 | feat(plans): save/reload specs, JSON box with Clear, Free Play test from a chosen room; Play starts in a random room |  |
| 3c39d5e | 2026-12-17 | #63 | feat(play): loading screen with progress bar |  |
| 1ed0312 | 2026-12-17 | #64 | refactor: remove building editor, image importer, blueprint folder and Tesseract OCR | SCR-029 |
| cd838af | 2026-12-18 | #65 | docs: Work Week MVP docs and revised floorplan handoff; prefix Work Week sample IDs |  |
| b0b782c | 2026-12-18 | #66 | feat(plan): revised floorplan v1 contract, secure and elevator doors | SCR-030 |
| 5d31a8b | 2026-12-18 | #67 | feat(play): usable doors, elevator assemblies, hidden room contents, see-through walls, plaque placement, lintel z-fight fix | SCR-031 |
| 4a1e222 | 2026-12-18 | #68 | feat(plans): Floor Plans tabs, delete saved specs, large JSON editor with search and status bar |  |
| 44e9d2a | 2026-12-18 | #69 | feat(app): settings in the pause menu, Enable LLM, camera speed, perf stats setting, Controls page, Shift toggle, HUD layout, touch gestures, diagnostics Run all | SCR-032 |
| 8606b29 | 2026-12-18 | #70 | feat(workweek): load and validate the Work Week setup, banks, layout and finishes | SCR-033 |
| 16d7f77 | 2026-12-18 | #71 | feat(play): Work Week Demo with GLB furnishings, palettes, finishes and coworkers |  |
| 4cb6602 | 2026-12-19 | #72 | feat(workweek): Inbox, timed mail, coworker talk and offers, quiz and 6x6 Sudoku |  |
| 4b5d5a1 | 2026-12-19 | #73 | docs: Work Week 1.1 status and handoff |  |
| 9948e6f | 2026-12-19 | #75 | feat(play): automatic doors, always run, Q task list, notifications, settings and chat polish | SCR-034 |
| 7925f0c | 2026-12-19 | #76 | feat(workweek): task list details, status/type filters, sort | SCR-035 |
| e98c64e | 2026-12-19 | #74 | feat(content): content/ scenario folders, Scenario Editor and scenario table | SCR-036 |
| 67eee8d | 2026-12-19 | #77 | feat(plan): elevator-door connection kind, static elevator doors | SCR-037 |
| 3a858cb | 2026-12-19 | #78 | feat(game): show discovered computers and people on the maps |  |
| ee1c168 | 2026-12-19 | #79 | Remember chosen scenario folders; add two-floor example to content/ |  |
| 1579516 | 2026-12-19 | #81 | feat(game): Enter chat with bubbles, chat log and nearest coworker LLM replies | SCR-038 |
| d27ca27 | 2026-12-19 | #82 | test: headless playtest harness, scripted Work Week Demo playthroughs, browser smoke test in CI |  |
| b7db492 | 2026-12-19 | #80 | feat(play): end-of-day scorecard, EP/PP awards, in-memory run saves | SCR-039 |
| ef0fec8 | 2026-12-19 | #83 | feat(play): load only the start floor, other floors on first visit with a loading screen | SCR-040 |
| a1526a5 | 2026-12-19 | #84 | fix(build): rename scorecard.ts to run-stats.ts (Windows case collision); CI path-case check |  |
| c04d62e | 2026-12-19 | #85 | feat(world): room-number plaque on an inner wall for rooms without a door |  |
| 1894d99 | 2026-12-19 | #86 | feat(play): start menu, Settings tabs, Log window, camera buttons | SCR-041 |
| 6f456c4 | 2026-12-19 | #87 | Scenario folders, metadata and Scenario Viewer | SCR-042 |
| 8572e51 | 2026-12-19 | #88 | feat(play): chat window with Events tab, task list labels and time left | SCR-043 |
| 832a1b1 | 2026-12-19 | #89 | feat(plan): schema example with a stairwell; compile stair treads | SCR-044 |
| 18609a8 | 2026-12-19 | #90 | feat(play): Timed Play and Free Play for every scenario |  |
| e3f8b27 | 2026-12-19 | #113 | fix(play): chat window starts open on the Chat tab |  |
| 679dfd2 | 2026-12-19 | #114 | Fix Esc, click prompt and stairs |  |
| ba25ce7 | 2026-12-19 | #115 | Overhaul Scenario Editor: Setup/Floor Spec/Library, save/discard, create/import | SCR-045 |
| 49b9a84 | 2026-12-21 | #117 | Fix HUD and input quick wins: T tasks, G settings, Esc menu, clock seconds, letters, name/title label, search n/N | SCR-046 |
| e192e31 | 2026-12-21 | #116 | Remove the needs system and the extra presets | SCR-047 |
| 148d92f | 2026-12-21 | #119 | Render stairs by direction, light floors from above, click-a-coworker smoke test |  |
| 1783434 | 2026-12-21 | #118 | Make the task list a sortable, filterable table; test the offer lifecycle | SCR-048 |
| 26900a0 | 2026-12-21 | #121 | Add a first-person view with W/S walk, A/D turn, Q/E strafe and a touch joystick | SCR-049 |
| 2213841 | 2026-12-21 | #123 | Restructure scenarios into .scnr packages with variants and a content/user folder grant | SCR-050 |
| b2fd2ed | 2026-12-21 | #122 | Chat with the NPC in front of you: frontal cone and aiming triangle | SCR-051 |
| f5b1c02 | 2026-12-21 | #124 | Render person attributes (height, size, colors, hair, face) on the player and coworkers | SCR-052 |
| 52f7346 | 2026-12-21 | #125 | Rework Scenario Inspector and Editor tabs | SCR-054 |
| 741dc52 | 2026-12-21 | #126 | Add variant picker, high scores, EP bank and reload-proof checkpoints | SCR-053 |
| 80964ee | 2026-12-21 | #128 | Add avatar HUD, character sheet and NPC interaction log | SCR-055 |
| 00ab684 | 2026-12-21 | #127 | Grow the Full Scenario Test to cover every schema feature | SCR-056 |
| dd95baf | 2026-12-21 | #120 | Replace LLM help with a cooldown Help button | SCR-056 |
| 037245d | 2026-12-21 | #131 | Ground NPC and AI chat prompts in game state | SCR-057 |
| 2267bd8 | 2026-12-21 | #132 | Renumber help SCR/D entries to SCR-057, D-115 (collided with #127) | SCR-058 |
| 8acc7ab | 2026-12-21 | #130 | Polish character sheet and HUD | SCR-059 |
| 18bd0ad | 2026-12-21 | #134 | Auto-save at day end, End run, Data tab, Just Play | SCR-060 |
| 89efbfb | 2026-12-21 | #145 | Make Sudoku 4x4 and easier | SCR-070 |
| 6ca9aad | 2026-12-21 | #146 | Make reputation answers risky and show gates | SCR-080 |
| 0a50d0f | 2026-12-21 | #133 | Rename to Blueprint, variants file, one Furnishings layout, drop Free Play and OCR | SCR-061 |
| d90d89e | 2026-12-21 | #147 | Add social capital: four axes, LLM scoring, test rolls, 3 awards per coworker | SCR-090 |
| a120235 | 2026-12-21 | #148 | Scenario Editor round 2: map Help, Blueprint Edit/View, Assets tab, reference check, Refresh | SCR-100, SCR-101, SCR-102, SCR-103 |
| 125a76d | 2026-12-21 | #149 | Add start-of-run intro popup and Help! app | SCR-120 |
| f3c8a54 | 2026-12-21 | #150 | Per-variant help cooldown and load malformed JSON files as text | SCR-130, SCR-131 |
| c2fd31a | 2026-12-21 | #153 | Play filters, New/Updated marks and focused test presets | SCR-150 |
| d705eda | 2026-12-21 | #151 | Add walking coworkers | SCR-110 |
| 45ea0c0 | 2026-12-21 | #156 | Add Test: NPC behaviours preset | SCR-111 |
| 8278d0a | 2026-12-21 | #155 | Offline social test asks questions; all LLM calls count as AI usage | SCR-160 |
| d9899b3 | 2026-12-21 | #157 | Add NPC greetings | SCR-170 |
| eb9f3c1 | 2026-12-21 | #158 | Add procedural and manual room windows | SCR-180 |
| d28608e | 2026-12-21 | #159 | Finish fetch tasks and compare Updated badge by timestamp | SCR-190, SCR-191 |
| 49dd48c | 2026-12-21 | #160 | Speed up CI: parallel jobs, sharded tests, smoke test reports leftover dialogs |  |
| 9534f56 | 2026-12-21 | #154 | Add meetings model, Calendar and Test: Meetings preset | SCR-140 |
| 26bf840 | 2026-12-21 | #161 | Centralize keyboard bindings in src/game/keybindings.ts |  |
| 17e4ded | 2026-12-21 | #162 | Add meeting join flow and meeting dialog | SCR-210 |
| 7be64bc | 2026-12-21 | #163 | Add Access config for doors and floors, remove secure areas | SCR-200, SCR-201, SCR-202, SCR-203, SCR-204 |
| 4b5ba3d | 2026-12-21 | #164 | Add full-week scripted playthrough, Monday to Friday (#101) |  |
| 5ec5d93 | 2026-12-21 | #165 | Add task chains and epics with a Test: Epics preset | SCR-240, SCR-241, SCR-242 |
| 9b97ac4 | 2026-12-21 | #167 | Polish settings: confirmations, model dropdown, graphics presets, day length slider | SCR-260 |
| 48f85af | 2026-12-21 | #170 | Fit the Play screen on phones and add a UI scale setting | SCR-250, SCR-251 |
| 5c9b661 | 2026-12-21 | #171 | Unlock doors only for right results and talk answers | SCR-330, SCR-331, SCR-332 |
| f4e3180 | 2026-12-21 | #166 | Add map info popups in place of tooltips | SCR-230 |
| f02cbbf | 2026-12-21 | #172 | Stop saving runs and lay out the quit confirmation on its own line | SCR-310 |
| 2697cfb | 2026-12-21 | #168 | Simplify Play menu columns | SCR-320 |
| d888975 | 2026-12-21 | #174 | Say where to get the next chained task, and notify when it opens | SCR-360 |
| 1a5305c | 2026-12-21 | #173 | Tidy Scenario Editor tab names and help | SCR-280 |
| c4f02aa | 2026-12-21 | #169 | Real window openings and floor labels at stairs and elevators | SCR-270, SCR-271 |
| 33c1b80 | 2026-12-21 | #176 | Improve NPC dialogs, reward notices and Sudoku | SCR-300, SCR-301, SCR-302, SCR-303, SCR-304, SCR-305 |
| 04e16d2 | 2026-12-21 | #179 | Rewrite the Create from AI instructions | SCR-380 |
| 6ab26a6 | 2026-12-21 | #175 | Meetings on the calendar only when accepted; overlaps, results and a Details link | SCR-290, SCR-291 |
| 0248aca | 2026-12-21 | #182 | Add Schema tabs and validate JSON against the schema | SCR-390 |
| c83c614 | 2026-12-21 | #184 | First-person ceilings, floor labels for usable items, no stray map dots | SCR-420, SCR-421, D-480 |
| 8caaf0c | 2026-12-21 | #178 | Bank only the EP a day earns above its best | SCR-311 |
| daf9967 | 2026-12-21 | #185 | Keep windows visible on see-through walls | SCR-272 |
| 1424fc4 | 2026-12-22 | #181 | Readable phone notices, close buttons top right, Log in Settings | SCR-370, SCR-371, SCR-372 |
| c0591a4 | 2026-12-22 | #192 | Rename the Config section to Manifest | SCR-400 |
| 588558a | 2026-12-22 | #177 | Add inventory tab, Character sheet menu entry (H) and three-column HUD | SCR-340, SCR-341, SCR-342 |
| aa86df7 | 2026-12-22 | #180 | Show floor status and hide unvisited floor maps | SCR-350, SCR-351, SCR-352 |
| 4a38ea8 | 2026-12-22 | #183 | Short Help! pages, Inspector source filters, unindented welcome popup | SCR-410 |
| fb57d5f | 2026-12-22 | #186 | Show every tab in the scenario map and its title once |  |
| e81fe9b | 2026-12-22 | #187 | Exclamation mark over usable items instead of a floor label | SCR-460 |
| df17ac4 | 2026-12-22 | #188 | Match the Inspector table to Play; blank editor tabs | SCR-470, SCR-471 |
| 87b64ed | 2026-12-22 | #189 | Split Events into Notifications and Updates; Identity tab; dialog header line | SCR-440, SCR-441 |
| ca9d6e7 | 2026-12-22 | #190 | Add the People directory (P) | SCR-430, D-490 |
| c63c497 | 2026-12-22 | #191 | Walking coworkers change floors by stairs or elevator | SCR-450, D-510 |
| e6d1b21 | 2026-12-22 | #193 | Add the user manual to the main menu | SCR-490 |
| a486da4 | 2026-12-22 | #194 | CI: build report on main (unit tests, SBOM, CodeQL) | SCR-520, D-570 |
| c9c7c5a | 2026-12-22 | #197 | Add a skill tree proposal for the backlog |  |
| 020e782 | 2026-12-22 | #195 | Test, Premade and User scenario lists, starting on Premade | SCR-510, D-560 |
| f5eb17f | 2026-12-22 | #198 | Variant popup before a run | SCR-540, D-590 |
| b283570 | 2026-12-22 | #199 | Variant format for difficulty, starting values and daily objectives | SCR-530, D-580 |
| ecc28ef | 2026-12-22 | #201 | Variant popup: difficulty, starting values, objectives |  |
| f5abd81 | 2026-12-22 | #202 | Quest-style overhead marks: ! new, ? goal, @ computer | SCR-560, D-610 |
| af95b24 | 2026-12-22 | #203 | Daily objectives gate the next day, with a test scenario | SCR-531, D-581 |
| 6e819b4 | 2026-12-22 | #204 | Wall and floor pictures from an image bank | SCR-550, D-600 |
| 8048723 | 2026-12-22 | #200 | Add the nine remaining minigames | SCR-500 |
| 31e6312 | 2026-12-22 | #205 | Shorter start popup; larger, distinct social capital awards | SCR-532, SCR-533, D-582 |
| bdd8418 | 2026-12-22 | #206 | Cut CI failure emails: longer test timeout, faster floor build, no failing check on superseded runs | D-630 |
| 397337d | 2026-12-22 | #207 | Tasks at a place, going home early and endings | SCR-570, SCR-571, SCR-572, D-620 |
| 3063c8a | 2026-12-22 | #209 | Add AI showcase page for the demo |  |
| 23f211f | 2026-12-22 | #208 | Update the manual, help and docs for this wave |  |
| 27a2858 | 2026-12-22 | #210 | Split content/preset into content/test and content/premade to match the list filters | SCR-600, D-650 |
| 3d7786f | 2026-12-22 | #211 | First person: hide coworker labels behind walls | SCR-630 |

## 1.2 (2026-12-15, commit `64c5935`, #25)

Folds the implementation's spec change requests SCR-001 to SCR-014 and SCR-016 to SCR-021 into the spec. SCR-015 (manager NPC and meetings) stays proposed for Phase 2.

### Added
- **Preset buildings** (SCR-014): doc 03 §9; Play lobby lists presets first (FR-APP-02); presets replace M4's `demo:build`; "Copy preset into the editor" (FR-EDT-11).
- **World scale** (SCR-021, issue #21): each building is shown uniformly enlarged so corridors are ≥ 3 person widths and doors ≥ 1.8 (FR-WLD-05, doc 07 §1a, doc 03 game space). `BuildingSpec.worldScale` override; `schemaVersion` 2 (no-op migration).
- **Blueprint folder** (SCR-013): FR-PLT-05, `BlueprintFolderPort` (doc 02 §4), editor Floors step, manual Settings chapter.
- **Object menu** (SCR-020): FR-MOV-06, doc 08 §3a; `FloorModel.doors` (`DoorInfo`).
- **`GameBalance`** field names and defaults (SCR-010): doc 09 §4.5.
- ADR-016 (dev-only `playwright-core`, `globals`) listed in doc 02.
- Doc 03 reserves `markers.extra.managerOffice` for Phase 2.

### Changed
- **Camera yaw** can be turned with right-drag; Home resets (SCR-019): FR-WLD-02, doc 07 §5, doc 08 §3. Minimap is north-up with a view cone that follows the yaw, and sits bottom-right under a floor/room name block (D-057).
- **Collision and clearance** against exact geometry, not grid cells (SCR-016): FR-MOV-02, doc 07 §1 `CollisionGeometry`, doc 08 §4–5 (roomy/passable search).
- **Pathfinding** expects Jump Point Search to meet the 10 ms budget (SCR-012).
- **CI** is GitHub Actions with a GitHub Pages preview of `main`; required vs optional jobs listed (SCR-017): doc 10 §4, AC-6. Licenses and audit are required jobs (not yet ported from `.gitlab-ci.yml`).
- Doc 10 §2 dependency rules: paths end with `/`; rules for `ui`, `render`, `sim`, `world`, `importer` (SCR-002). Perf tests are timing tests run by `npm run test:perf` (SCR-011). LOC counted by `scripts/sloc.sh`. Git workflow: PRs, milestone branches.
- Doc 02: TypeScript 6.0 (SCR-003); CSP allows `http:`/`https:` for the run-time LLM endpoint (SCR-001); `StoragePort` stores packs as opaque `StoredPack` records and gains `deletePack` (SCR-009); directory layout (presets, scripts, collision geometry, GitHub workflow).
- Doc 03: room polygons have positive signed (shoelace) area in image coordinates instead of "counter-clockwise" (SCR-008).
- Doc 05: `inkMaxL` 46; dark crimson-ish pixels classify as `CRIMSON` (SCR-018).
- Doc 09 §18: `CodeRunnerPort` matches doc 02 (`runFunction`, `runSnippet`) (SCR-007).
- ADR-009: from `file://`, OCR core and language data are embedded in the worker blob (SCR-005).
- `fixtures/README.md`: `labelAt` is the label's center on its text baseline (SCR-004); presets derived from the truth files.
- Kickoff prompt is authoritative over pasted copies (SCR-006); milestone table updated (presets in M5, M5 may come before M3/M4, M4 scope, GitHub Actions); SCR and PR workflow; the owner is called "the human".
- User manual outline: presets, camera turning, object menu, world scale, blueprint folder.

### Implementation follow-ups
- SCR-021 world scale (new).
- Port the licenses and audit jobs to GitHub Actions (doc 10 §4).
- `BuildingSpec` schema v2 and preset regeneration.
- FR-EDT-11 and the blueprint folder list in M4.

### Commits up to 1.2

| Commit | Date | PR | Change | Log entries |
|---|---|---|---|---|
| 3e9e808 | 2026-12-14 |  | feat(app): M1 foundation, app shell, platform adapters and spikes |  |
| e0cdc5c | 2026-12-14 |  | docs: format README |  |
| deb9cd7 | 2026-12-14 |  | docs(spikes): record SP-1..SP-4 results |  |
| 42a71b5 | 2026-12-14 |  | chore: engine-strict Node check, CI on node:26, laptop spike results |  |
| b768852 | 2026-12-14 |  | feat(core,content,platform): M2 core, content validator, storage, code sandbox |  |
| cb66ef2 | 2026-12-15 |  | feat(app,platform): M2.1 owner feedback: settings tabs, blueprint folder, Git Bash scripts | SCR-013, SCR-014, SCR-015 |
| fcfa1ea | 2026-12-15 |  | wip: presets, world, sim (render and play screen in progress) |  |
| e075622 | 2026-12-15 |  | feat(world,sim,render,game,app): presets and walking (M5 brought forward) | SCR-016 |
| f5f3e6d | 2026-12-15 | #9 | ci: GitHub Actions build, test and 9to5.html artifact; optional Pages preview |  |
| c915166 | 2026-12-15 | #13 | CI: show lines of code on each run's summary | SCR-017 |
| cf4c8a7 | 2026-12-15 | #14 | M3: importer pipeline S0–S11, worker protocol and golden tests | SCR-018 |
| 04a4b3b | 2026-12-15 | #15 | feat(presets): generated 3-floor loop office preset |  |
| 300edba | 2026-12-15 | #16 | feat(render,game): right-drag rotates the camera, Home resets | SCR-019 |
| e300a59 | 2026-12-15 | #17 | Docs: module map and per-module guides |  |
| 77fd5fe | 2026-12-15 | #18 | feat(game): floor and room name above the minimap |  |
| d4942d3 | 2026-12-15 | #19 | feat(game,world): click an object to open its info menu | SCR-020 |
| 64c5935 | 2026-12-15 | #25 | docs(spec): spec v1.2, fold in SCR-001..014 and SCR-016..021 | SCR-021 |

## 1.1 — 2026-12-14

Game vision changed from a single-day arcade loop to a **workplace-training roguelite** (one work week per run, ~30 min).

### Added
- `docs/09-phase2-gameplay-design.md` (replaces `09-phase2-gameplay-outline.md`): week/day structure, time model (stopped while reading, 0.25× while deciding, fixed activity costs), four needs (thirst, hunger, bladder with end-of-day failure, happiness), EP/PP economy and reward formula, NPC archetypes (quest giver, delayer, vendor incl. vending machines, trainer, lore), dialogue with LLM-graded open answers, desktop-style Inbox (briefings, random quest emails, consequence emails), JavaScript coding challenges (write/predict/bug), trainings with deadlines, daily skill offers, talking points, Wednesday status review and Friday presentation (deck building + panel Q&A), save slots, presenter tools, Phase 2 acceptance criteria.
- `docs/13-content-packs.md`: content pack schema and validation rules.
- `docs/14-content-authoring-guide.md` and `prompts/content-generation-prompt.md`: authoring and LLM generation from work documents.
- `content/sample-engineering.9to5pack.json`: generic pack (fictional "Ninefold Engineering"): 8 NPCs, 15 chains / 41 quests, 27 emails, 15 challenges, 6 rubrics with calibration, 4 trainings, 12 skills, 3 items, 21 talking points, 2 presentations. Validates with 0 errors and 0 warnings.
- `tools/validate-content-pack.mjs`: reference validator (structure, references, dialogue graphs, runs all challenge solutions and snippets, balance report).
- ADR-012 (content packs), ADR-013 (LLM grading), ADR-014 (sandboxed code challenges), ADR-015 (time model).
- Data model: `SaveGame` (doc 03 §5a); new `markers` (start desks, NPC homes, vendors, training room); new Settings fields.
- Requirements: FR-EDT-10 (gameplay readiness check), FR-CNT-01/02 (content module in Phase 1), FR-EXT-01…06 (extension points).
- Architecture: `content` module (Phase 1), `rules` module (Phase 2), `CodeRunnerPort`, `GraderPort`, storage of packs and saves.

### Changed
- Phase 1 kickoff: milestone M2 now includes the `content` module and validator.
- Editor: start desks auto-suggested from hoteling workstation badges; marker tool extended.
- Spawn: random start desk (seeded) instead of a single player desk.
- ADR-008 amended: LLM roles limited to grading and flavor text.
- Spike SP-5 is now the code-sandbox worker (was screen capture).
- CI: content validation job; coverage targets include `content` and `rules`; new dependency rules.
- User manual outline: Phase 2 chapters, saves, content packs.

### Removed
- Meeting Bots, minigames, single Break meter, desk finale with screen capture, in-game performance review document (replaced by the daily recap, run result and Friday presentation).

1.1 predates the repository; it arrived with the first commit, `3e9e808`.
