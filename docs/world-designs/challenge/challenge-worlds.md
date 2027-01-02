# Challenge worlds: design

- **Status:** built (SCR-1630, four paths SCR-1670). A brief for writing one with an AI is in
  [challenge-brief.md](../challenge-brief.md).
- **First world:** [Video Game 1](#video-game-1). This page holds what every
  Challenge world shares; each world has a section of its own under [The worlds](#the-worlds).
- **Folder:** `content/challenge/<name>/`, shown under the **Challenge** filter.

**Contents:** [The idea](#the-idea) · [How it plays](#how-it-plays) · [Questions](#questions) ·
[The shape of a trivia path](#the-shape-of-a-trivia-path) ·
[Beyond video games](#beyond-video-games) ·
[What the game already has](#what-the-game-already-has) · [How it is built](#how-it-is-built) ·
[The worlds](#the-worlds)

## The idea

A story world is about a week in an office. A **Challenge** world is for a player who wants the test
without the office: no real workplace, little story, and nothing to help you. You get through it or
you do not, in one short sitting.

| Story world                            | Challenge world                         |
| -------------------------------------- | --------------------------------------- |
| A workplace and a story                | Paths of rooms                          |
| A five-day week                        | One sitting                             |
| Help, perks, hints and auto play       | None of them                            |
| A wrong answer costs some points       | A wrong answer costs one of a few lives |
| Retrying a day builds on what you know | Every attempt draws new questions       |

## How it plays

- The run starts in a room with one door per **path**. Each path has its own subject, rooms, people
  and decor, and the wall beside its door shows what is behind it.
- A path is a few quiz NPCs, a locked door, more quiz NPCs and a **master**, whose boss question
  comes last. Behind the master, a door opens on the **trophy room**.
- Every path is open from the start, in any order, and a run may play them all.
- Ordinary doors start closed and open as the player walks through, as in any world. Only the
  locked door inside each path holds the player back.
- There is no starting point: the run starts in the middle of the first room.

### Misses

Reputation is the life bar. A **miss** takes some of it away, and when it falls below the scenario's
minimum the run is over, with no PP counted. Misses count across the whole run, so going on to another path for more
points is a real risk. A miss is a wrong answer or a timer that runs out.

A timeout must be a miss here. Elsewhere in the game an answer is picked at random when time runs
out, and a lucky pick would spoil the test.

### Time

Every question gives 30 seconds. A world has two scenarios that differ only in lives: **Three Lives**
ends on the third miss and **Sudden Death** on the first. Three Lives opens Sudden Death. How hard a
question is depends on where it is asked, not on the scenario.

### Collectibles

PP does not tell which paths were played, so each path has a keepsake of its own subject, lying
in front of its trophy once the path is done. It stays in the inventory between runs, like every
collectible, and is picked up like any other.

### Score and the end

Each right answer pays PP at once, but it **counts only if the player leaves with a trophy**. Once a
path's last question is answered, the door to its trophy room opens. The path's keepsake lies in
front of the trophy. The trophy asks: take it, which ends the run and records the PP, or play on,
which gives this trophy up for good. Playing on is the risk: a run lost afterwards counts nothing.
The last trophy left cannot be given up, so no run is stranded.

## Questions

- **A pool much bigger than one run:** six for each quiz NPC and master, and as many in every
  trivia world (216). Each attempt draws new ones, including **Try again**, and no question comes twice in a run.
- **Answers in a new order** each time, so that position is not a clue.
- **Real people.** A question may ask about public facts about public figures, such as who
  designed a game. Nothing private, and no real person ever appears as a character in the world.

### Checking facts

AI gets trivia wrong, and a wrong answer key costs a player a life. No question ships unchecked.

1. Every question carries a `sourceUrl`, a page that states the fact. The trivia bank already has
   the field; in a Challenge world it is required.
2. A checker other than the writer (another AI session, or a person) **opens the page**. Memory does
   not count.
3. The checker confirms that the marked answer is right and that each of the other four is wrong.
4. Prefer the maker's own pages and established reference works. A forum post is not a source.
5. Drop what cannot be confirmed, what sources disagree on and what can change ("the best-selling
   game"), unless the question names the date.
6. A build check fails on a question in `content/challenge/` without a source. A player who finds a
   mistake reports it in an issue.

## The shape of a trivia path

[Video Game 1](#video-game-1), [Sports 1](#sports-1), [Cinema 1](#cinema-1) and
[Culinary 1](#culinary-1) share it.

- A path is **three rooms of three NPCs** and a trophy room, with a locked door between one room and the next. Rooms
  one and two hold quiz NPCs only. Room three holds two quiz NPCs and the master. Behind it, the
  trophy room holds the keepsake and the trophy.
- A door opens when the room before it is done, right or wrong. The master still waits for every
  other question of the path.
- Each NPC has a subject of their own.
- The four paths are the four subjects of the world. The worlds share one building shape, each with
  its own room labels, floor colors, decor, people and keepsakes.
- A room has one label, in title case. The world's description says what the world is about and
  nothing that belongs to a scenario, such as the lives.

## Beyond video games

The same shape works for any subject: history, science, geography, film, music, sport. A new world
is a new set of paths and a new question bank. Public figures may be asked about, within the
rule under [Questions](#questions).

It works for **minigames** too: [Minigames 1](#minigames-1). Each NPC gives a minigame, the
master a harder one, and a miss is a game not solved. The built-in levels are enough, so
there are no questions to write or check, and speed raises the score.

## What the game already has

| Need                                  | Existing feature ([world format](../../spec/04-world-format.md))                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------- |
| Paths behind locked doors             | The blueprint and the Access file                                                           |
| A door that opens when a room is done | An epic per room. Its `unlock` needs only that its tasks were answered, right or wrong      |
| A master who waits for the others     | The boss task `requires` the other tasks of the path, and its offer stays hidden until then |
| Questions by subject                  | Trivia bank categories, and a task that draws from one                                      |
| Lives                                 | The scenario's starting Reputation and `minReputation`                                      |
| A harder scenario that unlocks        | A scenario's `requires`                                                                     |
| No perks                              | A scenario without a Perks element                                                          |

## How it is built

One sitting is a world with one day (`days` in the `.world`). A scenario becomes a Challenge with
its `challenge` field (`missCost`, `seconds`, `ppPerRight`, `paths`;
[world format](../../spec/04-world-format.md)); the rules it switches on are in
[gameplay](../../spec/05-gameplay.md). Another Challenge reuses all of it: a path is named by its last
task and its trophy, and a layout without a starting point starts at the blueprint's start point.
The world itself is configuration only ([how a world gets made](../README.md#how-a-world-gets-made)).

## The worlds

One section for each world that is built.

### Video Game 1

- **Status:** built (SCR-1630, four paths SCR-1670, collectibles SCR-1672, three rooms a path SCR-1800, SCR-1930).
- **Class:** Challenge. It plays as [Challenge worlds](#challenge-worlds-design) describes.
- **Folder:** `content/challenge/video-game-trivia/`

#### Lives and time

**Three Lives** ends on the third miss, **Sudden Death** on the first. Each question gives 30 seconds.
Each NPC has six questions, easy in a path's first room, medium in its second and hard in its third.

#### Paths

A path is three rooms of three NPCs with a locked door between one room and the next. Rooms one and
two hold quiz NPCs. Room three holds two quiz NPCs and the master, with the trophy room behind them. Each
NPC has a subject of their own.

| Path (side)                         | Rooms, in order                                         | Keepsake            |
| ----------------------------------- | ------------------------------------------------------- | ------------------- |
| Arcade and retro (north)            | The Arcade, The Back Room, The High Score Vault         | Golden joystick     |
| Role-playing and adventure (east)   | The Tavern, The Quest Board, The Dragon's Keep          | Dragon egg          |
| Action and shooters (south)         | The Level Select, The Training Grounds, The Boss Arena  | Rocket boot         |
| Indie, puzzle and simulation (west) | The Puzzle Workshop, The Playtest Lab, The Indie Studio | Golden puzzle piece |

| Path   | Room one                                   | Room two                                                     | Room three (before the master)            |
| ------ | ------------------------------------------ | ------------------------------------------------------------ | ----------------------------------------- |
| Arcade | Arcade classics, early consoles, handhelds | Home computers, 16-bit consoles, controllers and add-ons     | Golden age hits, arcade racing and sports |
| Quest  | Role-playing, online worlds, adventure     | Japanese role-playing, western role-playing, point-and-click | Monsters and companions, open worlds      |
| Action | Platformers, action, shooters              | Fighting, racing, survival horror                            | Sports games, stealth                     |
| Studio | Indie, puzzle, simulation                  | Strategy, rhythm and music, mobile hits                      | Building and survival, story games        |

Each path's master asks about the people who made its games. No path needs another, so a player who
never saw an arcade can win on any of the other three. Characters, rooms and art are original: the
world names real games in its questions and copies nothing from them.

Behind each third room is a trophy room with the keepsake and the trophy: The Bonus Stage
(north), The Treasure Hoard (east), The Victory Screen (south) and The Launch Party (west).

### Sports 1

- **Status:** built (SCR-1930).
- **Class:** Challenge. It plays as [Challenge worlds](#challenge-worlds-design) describes, with the
  [shape of a trivia path](#the-shape-of-a-trivia-path).
- **Folder:** `content/challenge/sports-1/`
- **Description in the game:** "Four halls of sports questions around one crossroads."
- **Scenarios:** Three Lives and Sudden Death, 30 seconds a question.

#### The idea

A sports club with a hall for each way of knowing sport: the game itself, the people who play it,
the rules that settle it and the things it is played with.

#### Paths

| Side  | Subject          | Rooms, in order                                     | Keepsake                           |
| ----- | ---------------- | --------------------------------------------------- | ---------------------------------- |
| North | Name That Sport  | The Warm-Up, The Practice Field, The Mystery Arena  | A plain medal with a question mark |
| East  | Athletes & Teams | The Locker Room, The Team Bench, The Hall of Fame   | A pennant in the club's colors     |
| South | Rules & Scoring  | The Rule Room, The Scorer's Table, The Replay Booth | A silver whistle                   |
| West  | Sports Gear      | The Equipment Closet, The Pro Shop, The Workshop    | A tiny skate                       |

Each table below says what each NPC asks about.

Behind each third room is a trophy room with the keepsake and the trophy: The Winners' Podium
(north), The Trophy Cabinet (east), The Medal Table (south) and The Prize Shelf (west).

##### Name That Sport

Indoor courts and lane lines. Each clue describes how a sport is played or the words its players use.

| Room               | NPC 1                                        | NPC 2                           | NPC 3                                                         |
| ------------------ | -------------------------------------------- | ------------------------------- | ------------------------------------------------------------- |
| The Warm-Up        | Ball games                                   | Racket and paddle games         | Water sports                                                  |
| The Practice Field | Winter sports                                | Combat sports                   | Target and precision sports                                   |
| The Mystery Arena  | Sports found mostly in one part of the world | Athletics and gymnastics events | **Master:** Sports that have joined or left the Olympic Games |

##### Athletes & Teams

Lockers, benches and blank banners.

| Room             | NPC 1                          | NPC 2                    | NPC 3                                      |
| ---------------- | ------------------------------ | ------------------------ | ------------------------------------------ |
| The Locker Room  | Summer Olympians               | Winter Olympians         | Tennis and golf players                    |
| The Team Bench   | Football (soccer)              | Basketball               | Baseball, gridiron football and ice hockey |
| The Hall of Fame | Team nicknames and home cities | Motor racing and cycling | **Master:** Famous firsts in sport         |

##### Rules & Scoring

A scoreboard, a whiteboard of plays and a referee's striped shirt.

| Room               | NPC 1                   | NPC 2                      | NPC 3                                           |
| ------------------ | ----------------------- | -------------------------- | ----------------------------------------------- |
| The Rule Room      | Points in ball games    | Scoring in racket sports   | Team sizes and playing areas                    |
| The Scorer's Table | Fouls and penalties     | Judged sports              | Timed and measured events                       |
| The Replay Booth   | Golf and bowling scores | Cricket and baseball terms | **Master:** A described play: what is the call? |

##### Sports Gear

Racks of equipment and a repair bench.

| Room                 | NPC 1                     | NPC 2                   | NPC 3                                    |
| -------------------- | ------------------------- | ----------------------- | ---------------------------------------- |
| The Equipment Closet | Balls, pucks and shuttles | Protective gear         | Footwear                                 |
| The Pro Shop         | Snow and ice gear         | Water sports gear       | Rackets, clubs and bats                  |
| The Workshop         | Climbing and cycling gear | Riding and archery gear | **Master:** Materials and official sizes |

#### Questions

Six for each NPC, 216 in all: easy in a path's first room, medium in its second, hard in its third.

- **Name That Sport** uses text clues, for example: "Players sweep the ice ahead of a sliding stone."
  A clue never names a piece of gear that gives the sport away. Gear belongs to the Sports Gear path.
- Mix women's and men's sport in every path, and reach summer, winter and water sports.
- Nothing that changes: no current rosters, no "most titles" and no standing records.
- A question about a rule names the sport's governing body or code when codes differ.
- Good places for a `sourceUrl`: the sport's governing body, the Olympic Games' own site and established encyclopedias.
- Every question is checked as [Checking facts](#checking-facts) says.

### Cinema 1

- **Status:** built (SCR-1930).
- **Class:** Challenge. It plays as [Challenge worlds](#challenge-worlds-design) describes, with the
  [shape of a trivia path](#the-shape-of-a-trivia-path).
- **Folder:** `content/challenge/cinema-1/`
- **Description in the game:** "Four halls of movie questions around one crossroads."
- **Scenarios:** Three Lives and Sudden Death, 30 seconds a question.

#### The idea

An old picture house and the studio behind it, with a hall each for the films, their stars, the
characters they play and the places and things on screen.

#### Paths

| Side  | Subject              | Rooms, in order                                            | Keepsake                             |
| ----- | -------------------- | ---------------------------------------------------------- | ------------------------------------ |
| North | Name That Movie      | The Ticket Lobby, The Screening Room, The Projection Booth | A small film reel                    |
| East  | Movie Stars          | The Red Carpet, The Dressing Room, The Awards Hall         | A gold star badge                    |
| South | Movie Characters     | The Casting Office, The Costume Shop, The Writers' Room    | A blank name tag from a costume rail |
| West  | Movie Places & Props | The Prop Store, The Backlot, The Soundstage                | A tiny clapperboard                  |

Each table below says what each NPC asks about.

Behind each third room is a trophy room with the keepsake and the trophy: The Premiere
(north), The Winners' Circle (east), The Final Scene (south) and The Wrap Party (west).

##### Name That Movie

Red seats, a ticket booth and a projector. Each clue tells a story or a scene in plain words.

| Room                 | NPC 1        | NPC 2                   | NPC 3                                               |
| -------------------- | ------------ | ----------------------- | --------------------------------------------------- |
| The Ticket Lobby     | Family films | Animated features       | Adventure and science fiction                       |
| The Screening Room   | Comedies     | Dramas                  | Films from before 1990                              |
| The Projection Booth | Romances     | Mysteries and thrillers | **Master:** A film from its year, maker and setting |

##### Movie Stars

A red carpet, mirrors with bulbs and empty award stands.

| Room              | NPC 1                 | NPC 2                     | NPC 3                                       |
| ----------------- | --------------------- | ------------------------- | ------------------------------------------- |
| The Red Carpet    | Stars of today        | Stars of the studio years | Voices in animation                         |
| The Dressing Room | Comedy stars          | Action stars              | Stars of cinema outside Hollywood           |
| The Awards Hall   | Stars who also direct | Stars who also sing       | **Master:** Award winners, by film and year |

##### Movie Characters

Costume racks and casting sheets.

| Room               | NPC 1            | NPC 2                          | NPC 3                                         |
| ------------------ | ---------------- | ------------------------------ | --------------------------------------------- |
| The Casting Office | Animated heroes  | Villains                       | Sidekicks, animals and robots                 |
| The Costume Shop   | Adventure heroes | Characters from older films    | Characters' jobs                              |
| The Writers' Room  | Who played whom  | Families and friends on screen | **Master:** A character from their back story |

##### Movie Places & Props

Painted backdrops, crates of props and studio lights.

| Room           | NPC 1                  | NPC 2                          | NPC 3                                               |
| -------------- | ---------------------- | ------------------------------ | --------------------------------------------------- |
| The Prop Store | Famous objects         | Vehicles                       | Costumes and masks                                  |
| The Backlot    | Made-up places         | Animated worlds                | Homes and buildings on screen                       |
| The Soundstage | Real filming locations | How sets and effects were made | **Master:** A prop or place from a film before 1990 |

#### Questions

Six for each NPC, 216 in all: easy in a path's first room, medium in its second, hard in its third.

- **Name That Movie** uses text clues. A clue never gives away a twist or an ending.
- Every path mixes older and recent films, live action and animation.
- Ask about films a wide audience has heard of. No question turns on a release in only one country.
- Nothing that changes: no box office ranks and no award totals of a working career.
- A film with a remake is named with its year.
- Lines of dialogue may be a clue in a few words. No poster, still, music or script is copied.
- Good places for a `sourceUrl`: the American Film Institute Catalog, the Academy Awards database, studios' own pages and
  established encyclopedias.
- Every question is checked as [Checking facts](#checking-facts) says.

### Culinary 1

- **Status:** built (SCR-1930).
- **Class:** Challenge. It plays as [Challenge worlds](#challenge-worlds-design) describes, with the
  [shape of a trivia path](#the-shape-of-a-trivia-path).
- **Folder:** `content/challenge/culinary-1/`
- **Description in the game:** "Four halls of food and drink questions around one crossroads."
- **Scenarios:** Three Lives and Sudden Death, 30 seconds a question.

#### The idea

A cooking school with a hall each for dishes, what goes into them, how they are made and what is
poured beside them.

#### Paths

| Side  | Subject               | Rooms, in order                                        | Keepsake               |
| ----- | --------------------- | ------------------------------------------------------ | ---------------------- |
| North | Name That Dish        | The Tasting Counter, The Dining Room, The Chef's Table | A little silver cloche |
| East  | Ingredients           | The Pantry, The Market Stall, The Cold Store           | A jar of spice         |
| South | Cooking Techniques    | The Prep Station, The Hot Line, The Pastry Lab         | A balloon whisk        |
| West  | Cocktails & Mocktails | The Juice Bar, The Shaker Room, The Top Shelf          | A paper drink umbrella |

Each table below says what each NPC asks about.

Behind each third room is a trophy room with the keepsake and the trophy: The Chef's Pass
(north), The Golden Larder (east), The Cake Stand (south) and The Toasting Room (west).

##### Name That Dish

Set tables, menus and a serving counter. Each clue describes a dish's parts, look or origin.

| Room                | NPC 1                                | NPC 2                        | NPC 3                                    |
| ------------------- | ------------------------------------ | ---------------------------- | ---------------------------------------- |
| The Tasting Counter | Breakfast and street food            | Soups and stews              | Desserts and pastry                      |
| The Dining Room     | Dishes of Europe                     | Dishes of Asia               | Dishes of the Americas                   |
| The Chef's Table    | Dishes of Africa and the Middle East | Fast food and diner classics | **Master:** A dish from its method alone |

##### Ingredients

Shelves, crates and a market awning.

| Room             | NPC 1                     | NPC 2              | NPC 3                                               |
| ---------------- | ------------------------- | ------------------ | --------------------------------------------------- |
| The Pantry       | Fruit and vegetables      | Herbs and spices   | Dairy and eggs                                      |
| The Market Stall | Grains, beans and pasta   | Cuts of meat       | Fish and shellfish                                  |
| The Cold Store   | Oils, vinegars and sauces | Baking ingredients | **Master:** Which plant or animal a food comes from |

##### Cooking Techniques

Ranges, ovens and steel counters.

| Room             | NPC 1               | NPC 2                     | NPC 3                                   |
| ---------------- | ------------------- | ------------------------- | --------------------------------------- |
| The Prep Station | Knife cuts          | Cooking in a pan          | Cooking in water and steam              |
| The Hot Line     | Roasting and baking | Grilling and smoking      | Making sauces                           |
| The Pastry Lab   | Doughs and batters  | Preserving and fermenting | **Master:** The science of why it works |

##### Cocktails & Mocktails

A long bar, a fruit stand and shelves of unlabeled bottles.

| Room            | NPC 1                          | NPC 2                                   | NPC 3                                      |
| --------------- | ------------------------------ | --------------------------------------- | ------------------------------------------ |
| The Juice Bar   | Mocktails                      | Glasses and garnishes                   | Bar tools                                  |
| The Shaker Room | Shaking, stirring and layering | Tropical drinks                         | Classic cocktails from their ingredients   |
| The Top Shelf   | Drinks of different countries  | How juices, syrups and spirits are made | **Master:** A classic from its full recipe |

#### Questions

Six for each NPC, 216 in all: easy in a path's first room, medium in its second, hard in its third.

- **Name That Dish** uses text clues.
- When a food has two common names, the answer gives both, such as "cilantro (coriander)".
- Recipes vary by cook and country. Ask only what defines a dish or a drink, and name the recipe
  standard where one exists.
- No brand or restaurant chain is needed to answer.
- The drinks path is about making and naming drinks. No question praises drinking or how much.
- Good places for a `sourceUrl`: established encyclopedias, national food agencies and, for cocktails, the International Bartenders
  Association's official list.
- Every question is checked as [Checking facts](#checking-facts) says.

### Minigames 1

- **Status:** built (SCR-2390).
- **Folder:** `content/challenge/minigames-1/`, written by
  `node tools/worlds/minigames-1/build.mjs`.
- **Rules:** what every [Challenge world](#challenge-worlds-design) shares.

#### The building

A tower of four floors. Each floor is the trivia worlds' "+" with the fourth arm replaced by a
stairwell: a crossroads and three paths. A run starts on the first floor, and every floor and path
is open from the start. Stairs go one floor at a time.

| Floor | Paths                                      |
| ----- | ------------------------------------------ |
| 1     | Sudoku 4×4, Inbox Sort, Stapler Timing     |
| 2     | Cable Connect, Spreadsheet Sum, Copier Jam |
| 3     | Coffee Run, Spot the Typo, Meeting Memory  |
| 4     | Sudoku 6×6, Calendar Tetris, The Gauntlet  |

Each path has its own floor and wall colors, a sign and a picture beside its door, the game's
machines along its walls and a keepsake in front of its trophy.

#### A path

Three rooms of three players, with a locked door between one room and the next. A door opens once
the room before it is played, solved or not.

| Room | Players            | Levels                                           |
| ---- | ------------------ | ------------------------------------------------ |
| 1    | three              | easy                                             |
| 2    | three              | medium                                           |
| 3    | two and the master | hard, then extreme (a hard level with less time) |

The master waits for the eight others, and the door to the trophy room waits for the master's room to be done. A path plays one game,
from the built-in levels. The Gauntlet plays a different game at each of its nine players.

Each path ends in its own trophy room, in the order of the table: The Answer Key, The Golden Mailbag, The Golden Staple, The Green Light, The Balanced Books,
The Clean Copy, The Last Drop, The Final Proof, The Reunion, The Final Square, The Day Off and The
Winners' Circle.

#### Misses and points

A miss is a game not fully solved, whether it timed out or was partly right. A solved
game pays up to 10 PP: all of it within half the time limit, falling to half at the limit. Games
with a fixed pace pay all of it. **Three Lives** ends on the third miss and **Sudden Death**, opened
by it, on the first. All 108 games solved quickly is 1,080 PP, which alone is 100%.

#### Adding a minigame

Add the game to the game code, then a line to `PATHS` in the build script. A thirteenth path starts
a fifth floor.
