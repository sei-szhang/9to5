# Topple & Co.: world design

- **Status:** Ep. 1 approved by the human on 2026-12-22 and built as `content/story/topple-and-co/`.
  [Ep. 2](#ep-2-return-to-sender) was approved on 2026-12-23. The plan for
  [three easy scenarios](#three-easy-scenarios) was approved on 2026-12-27: Ep. 2 retuned to Easy and
  the new [Ep. 3](#ep-3-the-secret-send-off). All three are built.
- **Author shown in the game:** Claude.
- **For:** new players. Difficulty Easy.

Topple & Co. is the first story world: five days at a small toy company, ending in the launch
of a penguin who can’t stay on his feet. It introduces every main part of the game step by step.

**Contents:**

- [The idea](#the-idea)
- [Who you play](#who-you-play)
- [The week at a glance](#the-week-at-a-glance)
- [Daily objectives](#daily-objectives)
- [The building](#the-building)
- [Pictures and props](#pictures-and-props)
- [The look of each week](#the-look-of-each-week)
- [What every room is for](#what-every-room-is-for)
- [The people](#the-people)
- [Day by day](#day-by-day)
- [Minigame levels](#minigame-levels)
- [Music and thoughts](#music-and-thoughts)
- [Quizzes](#quizzes)
- [The three paths](#the-three-paths)
- [Nobody gets stuck](#nobody-gets-stuck)
- [Points](#points)
- [Features it relies on](#features-it-relies-on)
- [Episodes](#episodes)
- [Ep. 2: Return to Sender](#ep-2-return-to-sender)
- [Three easy scenarios](#three-easy-scenarios)
- [Ep. 3: The Secret Send-off](#ep-3-the-secret-send-off)
- [How hard the three are](#how-hard-the-three-are)
- [The ending of Ep. 1](#the-ending-of-ep-1)
- [What it covers](#what-it-covers)
- [Reputation and social capital](#reputation-and-social-capital)
- [How it is checked](#how-it-is-checked)

## The idea

Topple & Co. has made toys since 1962. On Friday it launches **Wobbert**, a wind-up penguin whose box says “Falls down. Gets up.” On Tuesday you learn that he only does the first half.

You are **the new Launch Assistant**. Each day you look for the reason in a new part of the building. The answer has been upstairs in a glass case all along: the first Wobbert had a brass button sewn into his boots.

The new hire is unproven, so Reputation starts at 40 instead of the usual 50. Vibe starts at 10, skill at -10, and the other two social scales at 0. The difficulty shown is Easy.

The other characters start a little higher or lower. The start screen shows only the final numbers for the pair you picked.

The theme is the slogan. Everyone falls over in their first week, and getting up is what counts. The rules follow it too: a day that goes wrong is not the end, because you can get up and try that day again.

- **Tone:** warm and lightly funny. The jokes are about toys and offices, never about a person.
- **Length:** Monday to Friday, at the default 6 minutes of clock per day. The clock stops during tasks and talks, so a day should take 8 to 14 real minutes.

## Who you play

Before the week starts you pick a character and a scenario. Any character works with any scenario, and either can be random.

- **A character is a name, a look and a few strengths.** The world file stores them as adjustments to the scenario, and the player sees only the result.
- **A scenario is the role:** its story, difficulty, starting values, objectives, tasks and endings.

| Character                                                                        | Starts The New Hire with                                         | Best way through Thursday            |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------ |
| **Juno Reyes**, the all-rounder. Short, dark curly hair, sunny yellow clothes    | Reputation 40, Vibe 10, Skill -10. Shown first, for a first game | Any two goals                        |
| **Milo Hart**, the charmer. Tall and slim, red hair, green clothes               | Reputation 35, Vibe 20, Skill -10                                | Vibe, after one talk with a Host     |
| **Amara Osei**, the expert. Medium height, black hair, purple clothes            | Reputation 40, Vibe 0, Skill 5                                   | Skill, after one talk with an Expert |
| **Kit Nakamura**, the familiar face. Medium height, broad, no hair, teal clothes | Reputation 45, Vibe 5, Skill -20                                 | Reputation, after two good answers   |

**Every character can win.** Monday, Tuesday and Friday ask for things no character changes, and Wednesday can be passed on PP alone. On Thursday, talking to Hosts and Experts is enough on its own for all four, without an AI model. That takes good answers: a player who presses the same button every time earns less than a third of what a reader does.

The game launches with one scenario, **The New Hire**.

**Writing rule:** the texts say “you”, “our new Launch Assistant” or “the new hire”. They never use a fixed name, a pronoun or a remark about looks, so every combination reads correctly.

## The week at a glance

```mermaid
flowchart TD
  mon["Monday: Find your feet<br/>Floor 1, front: lobby, mail room, kitchen"]
  tue["Tuesday: Where toys come from<br/>Floor 1, back: workshop, stockroom"]
  wed["Wednesday: Big ideas<br/>Floor 2: studio, Toy Box"]
  thu["Thursday: The wobble<br/>Floor 2: playroom, then floor 3"]
  fri["Friday: Launch day<br/>Floor 3: showroom, terrace"]
  mon -->|opens the workshop| tue
  tue -->|opens floor 2| wed
  wed -->|opens the playroom| thu
  thu -->|next morning: the showroom| fri
```

Finishing the day’s main tasks opens the next place early, even if some answers were wrong. If you don’t finish them, it opens by itself at the time shown.

## Daily objectives

You must pass each day’s objective to reach the next day. Each day introduces one new kind of goal.

| Day       | To pass the day                                                                           | Bonus                       |
| --------- | ----------------------------------------------------------------------------------------- | --------------------------- |
| Monday    | Earn 10 PP                                                                                | 25 PP pays 5 EP             |
| Tuesday   | Complete the chain “Where toys come from”: the keys and the test bench                    | 25 PP pays 5 EP             |
| Wednesday | One of two: earn 15 PP, or reach Reputation 48                                            | Placemat puzzle pays 5 EP   |
| Thursday  | Two of six: earn 20 PP, reach Reputation 50, reach Vibe 15, Skill 5, Power 10 or Rules 10 | The surprise card pays 7 EP |
| Friday    | Finish the launch, up to the children’s questions                                         | Reputation 60 pays 8 EP     |

- **Gentle by design.** Monday passes with just the talk and the delivery. Tuesday and Friday pass even with wrong answers, as long as the tasks are finished.
- **A warning in time.** If you are behind, a notice comes at 2:00 PM, or at 12:30 PM on Friday, before the launch.
- **Head start.** A quarter of Wednesday’s extra PP, up to 5, comes off Thursday’s PP goal.
- **If you miss it,** the results show each goal beside where you got to, and you can try the same day again.
- **No limits for The New Hire.** Rules such as “no hints today” are not used.

The objective is a floor, not the point of the day. It asks for about a quarter to a half of the day’s main PP, so there is room to explore.

## The building

The building is new, about 26 by 19 meters per floor. On every floor the corridor is a small loop, with outer rooms around it and inner rooms in the middle. There are always two ways to a room, so exploring pays off. Stairs and elevator sit in the same inner spot on every floor, as a landmark.

Where the rooms are, going around each floor from its top left corner:

| Floor      | North side                         | West side   | Middle, with stairs and elevator | East side     | South side                         |
| ---------- | ---------------------------------- | ----------- | -------------------------------- | ------------- | ---------------------------------- |
| 3, the top | Museum, Winifred’s office          | Toy library | Archive                          | Sitting room  | Showroom\*, Terrace\*              |
| 2, ideas   | Studio, Print room\*, Sales office | Toy Box     | Packaging lab                    | Customer care | Playroom\*, Reading nook           |
| 1, making  | Your office, Kitchen, Lobby        | Loading bay | Accounts                         | Restroom      | Workshop\*, Stockroom\*, Mail room |

Rooms marked \* start locked, and so do floors 2 and 3.

Each floor has its own colors: warm wood and red on 1, paint-box blue and yellow on 2, and deep green and brass on 3. Outer rooms have windows and inner rooms don’t.

## Pictures and props

Pictures make the building feel like a toy company, and some of them let a curious player guess the secret early. Clue pictures have a blue “i” overhead until they are read.

| Where        | Picture                                                                                     | Clue                                                            |
| ------------ | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Lobby        | Company logo on the floor, and a framed photo of Winifred in 1962                           | The first Wobbert’s boots look oddly lumpy                      |
| Kitchen      | “Days since last cake: 0”                                                                   |                                                                 |
| Workshop     | Poster of Wobbert’s parts                                                                   | The list has springs, wings and a key, but nothing in the boots |
| Studio       | A wall of beak sketches                                                                     |                                                                 |
| Sales office | A chart that only goes up                                                                   |                                                                 |
| Toy Box      | Whiteboard with the launch plan                                                             |                                                                 |
| Playroom     | Hopscotch on the floor                                                                      |                                                                 |
| Museum       | The original 1962 drawing                                                                   | An arrow points to a button in each boot                        |
| Showroom     | Stage backdrop and red carpet                                                               |                                                                 |
| Hallways     | Posters of old toys, house rules, staff photos and small jokes, repeated in different spots |                                                                 |

**3D props:** Wobbert, a workbench, toy shelves, a copier, a glass case, a stage, a drawing table, a sofa, bunting and a play mat. Every prop is a simple GLB file, and all pictures are drawn as SVG for this world.

## The look of each week

The building above is week one's. Weeks two and three change it: `tools/worlds/topple-looks.mjs` writes
their `scenarios` blocks into the finishes, furnishings and pictures, as the world has no builder.

| Week                | Starting room (Your Office)                                                                                                                                                                                             | Rest of the floor                    | Through the week |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------- |
| The New Hire        | As built                                                                                                                                                                                                                | As built                             | As built         |
| Return to Sender    | Rain blue. The desk is on the west side and turned; the launched penguin is back, beside crates and a shelf of returned boxes; every button is laid out on the floor; Ada's crayon letter and the returns chart hang up | A gray blue lobby and north corridor |                  |
| The Secret Send-off | Berry. The office is the party's storeroom: the desk is by the east side, with a cake table, a penguin, bunting, decorations on the floor, a SHHH banner and Winifred's portrait borrowed from the lobby                | A sage lobby and north corridor      |                  |

## What every room is for

An empty room makes exploring feel pointless, so every room has a reason to visit it at least once in the week: somebody who works there, something a task needs, or a small thing to find.

| Room              | What happens there                            | When          | To find                                   |
| ----------------- | --------------------------------------------- | ------------- | ----------------------------------------- |
| **Floor 1**       |                                               |               |                                           |
| Your office       | You start here and read your mail             | Every day     |                                           |
| Lobby             | Nell                                          | Every day     | Winifred’s photo from 1962 (clue)         |
| Kitchen           | Bea; the parcel; the sample check             | Mon, Tue      | The cake counter                          |
| Mail room         | The morning post; Gus and his keys            | Mon, Tue      |                                           |
| Loading bay       | Sol; the slip that is two minutes ahead       | Mon           | Sol’s route                               |
| Accounts          | Felix; three errands end here                 | Mon, Tue, Fri | A bill for brass buttons from 1962 (clue) |
| Restroom          | Felix’s good pen                              | Tue           | A note on the mirror                      |
| Workshop          | Otto, the test bench and the sample           | Tue to Fri    | The parts poster (clue)                   |
| Stockroom         | Wind-up keys; the crate of brass buttons      | Tue, Wed      |                                           |
| **Floor 2**       |                                               |               |                                           |
| Studio            | Ines; the penguins to color; the paint review | Wed to Fri    | Beak sketches                             |
| Sales office      | Marcus; the rehearsal; the buyers’ faces      | Wed to Fri    | The chart that only goes up               |
| Toy Box           | The wobble huddle                             | Wed           | The launch plan                           |
| Customer care     | Rosa and the child who wants a dragon         | Wed, Fri      | Children’s letters                        |
| Reading nook      | The book about dragons                        | Wed           | A dragon, by Ada, age five                |
| Print room        | The jammed copier; Dot and the surprise card  | Thu, Fri      |                                           |
| Playroom          | Hana counts wobbles                           | Thu, Fri      | Hopscotch                                 |
| Packaging lab     | The first finished box                        | Thu           | This way up, mostly                       |
| **Floor 3**       |                                               |               |                                           |
| Museum            | The first Wobbert; the old paint swatch       | Thu           | The drawing from 1962 (clue)              |
| Winifred’s office | Winifred; the decision                        | Thu, Fri      |                                           |
| Toy library       | The bear from 1965                            | Thu, Fri      | The bear’s library card                   |
| Archive           | The ledger from 1962                          | Fri           | How the archive works                     |
| Sitting room      | The party cake                                | Fri           | Winifred’s motto                          |
| Showroom          | The launch                                    | Fri           |                                           |
| Terrace           | The party, once the cake is there             | Fri           |                                           |

The errands are extras. None of them is needed to pass a day, and the quizzes never ask about them.

### Things that play games

Ten objects, one for each minigame, stand in the rooms off the main story. Each has a name, a “!” while it has a game to offer, and lines of its own. One game a day pays a little EP, less than an NPC’s task, and never PP or social capital. After that it is for practice. It gets harder during the week, and a floor starts easy on the day it opens, except floor 3.

| Object                           | Game            | Room          | Mon  | Tue  | Wed    | Thu    | Fri  |
| -------------------------------- | --------------- | ------------- | ---- | ---- | ------ | ------ | ---- |
| Big Stan, the box stapler        | Stapler Timing  | Loading bay   | Easy | Easy | Medium | Medium | Hard |
| Old Hum, the switch cabinet      | Cable Connect   | Restroom      | Easy | Easy | Medium | Medium | Hard |
| Clara, the adding machine        | Spreadsheet Sum | Accounts      | Easy | Easy | Medium | Medium | Hard |
| Grandpa Copy, the retired copier | Copier Jam      | Stockroom     |      | Easy | Easy   | Medium | Hard |
| Quadra, the puzzle board         | Mini Sudoku     | Reading nook  |      |      | Easy   | Medium | Hard |
| Fitz, the packing plan           | Calendar Tetris | Packaging lab |      |      | Easy   | Medium | Hard |
| Letty, the mail trays            | Inbox Sort      | Customer care |      |      | Easy   | Medium | Hard |
| The Twins, a memory board        | Meeting Memory  | Toy library   |      |      |        | Medium | Hard |
| Theodora, the tea machine        | Coffee Run      | Sitting room  |      |      |        | Medium | Hard |
| Miss Tipp, the typewriter        | Spot the Typo   | Archive       |      |      |        | Medium | Hard |

Rooms with a busy story of their own, such as the kitchen, the studio and the showroom, get no object, so that a “!” on a thing stays a small surprise.

**The games’ own look.** The company logo sits behind every board, and each game has a title and a line from Topple & Co.: “Pack the van” for Calendar Tetris, “Close the box” for Stapler Timing, “The tea run” for Coffee Run.

### What changes during the week

| Where        | What changes                                                                        |
| ------------ | ----------------------------------------------------------------------------------- |
| Lobby        | A countdown to Wobbert, from four days to “Today!”; garlands and confetti on Friday |
| Kitchen      | Slices left: 12, 7, 3, 1, and 200 for the party                                     |
| Restroom     | The note on the mirror, three times                                                 |
| Sales office | The chart goes up every day, and on Friday it leaves the paper                      |
| Museum       | On Friday a note says that the first Wobbert has gone to a party                    |
| Other rooms  | Garlands in the kitchen, the workshop, the studio and customer care on Friday       |

### Hints that are true

Once a day an NPC greets you with something worth seeing, and it is there if you go and look:
the note on the mirror, the last line of the parts list, the bill for buttons, the dragon in the
nook, the motto upstairs, the chart. Each hint names a room that is open that day.

### Knowledge that pays off

Six questions have a fourth, better answer for those who have read the right picture. The dialog says
that a look around could help, so a player can go and come back. Nobody needs one to pass a day.

| Question                               | Day | Picture that helps                     |
| -------------------------------------- | --- | -------------------------------------- |
| Otto, at the sample check              | Tue | The parts list in the workshop         |
| Nell, about the reporter               | Wed | The photo from 1962 in the lobby       |
| Ines, at the wobble huddle             | Wed | The bill for brass buttons in accounts |
| Bea, about the worried team            | Thu | The motto in the sitting room          |
| Winifred, about the next thing to fall | Fri | The first drawing in the museum        |
| Rosa, about the girl’s question        | Fri | The dragon in the reading nook         |

### Winifred’s pocket toys

Before a toy was built, Winifred made it thumb-sized to
carry in her pocket. She has lost eight of them since 1962. They stand somewhere in their room with
nothing but a sparkle, and finds are kept for the next run, so nobody has to find all eight in a week.
Wobbert Zero is the last one: the terrace opens on Friday afternoon, for the party.

| Toy               | Where        | Flavor text                                      | Hint until found                             |
| ----------------- | ------------ | ------------------------------------------------ | -------------------------------------------- |
| Thimble Bear      | Your office  | Small enough to guard one biscuit.               | He sleeps where your week begins.            |
| The Flat Duck     | Loading bay  | Met the van in 1971. Bears no grudge.            | He was not two minutes ahead of the van.     |
| Captain Peg       | Stockroom    | A clothes-peg pirate. Never lets go of anything. | Locked in, with two hundred wind-up keys.    |
| Moth the Elephant | Reading nook | A child chose the name. Nobody argued.           | He likes books about dragons.                |
| Half a Robot      | Playroom     | The other half passed the test.                  | Things get dropped here. He was one of them. |
| Penny the Snail   | Archive      | Filed under P, under S and under Lost.           | She is filed correctly. That is the problem. |
| Sir Cork          | Sitting room | Brave, light and impossible to sink.             | He guards the cake.                          |
| Wobbert Zero      | Terrace      | Before No. 1 there was a pinecone.               | He has waited since 1962 for the view.       |

Ending line for the whole set: “All eight pocket toys are back. Winifred had stopped counting. She has
started again.”

## The people

Most people carry the story. A few are only there to chat with: they give no tasks, but each can raise your social capital. Almost everyone stays in one place, so new players can always find them.

| Who                                         | Type   | Where                             | What they are like                                            |
| ------------------------------------------- | ------ | --------------------------------- | ------------------------------------------------------------- |
| **Nell Abernathy**, receptionist            | Host   | Lobby, floor 1                    | Has welcomed everyone since 1998 and remembers their shoes    |
| **Bea Castellanos**, office manager         | Host   | Kitchen, floor 1                  | Solves most problems with cake                                |
| **Otto Lindqvist**, workshop lead           | Expert | Workshop, floor 1                 | Speaks softly to machines and less softly to deadlines        |
| **Gus Okafor**, post and keys               | Keeper | Walks between floors              | Same route, same minute, every day, and greets you on the way |
| **Ines Duarte**, toy designer               | Driver | Studio, floor 2                   | Has strong views on beaks                                     |
| **Marcus Bell**, head of sales              | Driver | Sales office, floor 2             | Has already promised it will be amazing                       |
| **Dot Kowalski**, photographer              | Keeper | Print room, floor 2               | Files every photo by date, even the blurry ones               |
| **Hana Mori**, safety and testing           | Expert | Playroom, floor 2                 | Drops things for a living and takes notes                     |
| **Winifred Topple**, founder                | Keeper | Her office, floor 3               | 84, amused, and slow to give away the answer                  |
| **Felix Ambrose**, bookkeeper (chat only)   | Expert | Accounts, floor 1                 | Can tell you what a spring cost in 1974                       |
| **Sol Whitaker**, deliveries (chat only)    | Driver | Loading bay and corridor, floor 1 | Is always two minutes ahead of the van                        |
| **Rosa Adeyemi**, customer care (chat only) | Host   | Customer care, floor 2            | Answers every child’s letter by hand                          |

Each person keeps their own voice, looks, clothes and work talks, so two Hosts still sound different. No two people dress alike, the characters included, and clothes fit the job: Gus walks his route in shorts, Hana tests in a white shirt and Winifred wears toy-shop green.

### What each person does for your social capital

The personality type and the player's answer decide it. Each person asks a few questions of their own per week. One answer suits them, one is okay and one falls flat, and they reply to each. What suits a Host, such as a kind word, can annoy an Expert who wants a number. So it pays to read, and to think about who is asking.

Each answer shows its odds of landing on each color, and only the color it lands on gains, 3 to 8. The person's color gets 70 % from a good answer, 46 % from an okay one and 19 % from a poor one; the other three colors share the rest.

| Type       | Color | People             |
| ---------- | ----- | ------------------ |
| **Host**   | Vibe  | Nell, Bea, Rosa    |
| **Expert** | Skill | Otto, Hana, Felix  |
| **Driver** | Power | Ines, Marcus, Sol  |
| **Keeper** | Rules | Gus, Dot, Winifred |

- **Color.** Each type has the color of its capital’s bar on the character sheet.
- **Finding out.** The People directory lists everyone from the start, with the type shown as “Not met yet”. It fills in the first time you see the person in the same room.
- **Where they are.** All four types can be met on floor 1 on Monday and Tuesday, so nobody has to wait for a locked floor.

**With an AI model,** the offline questions stay. In addition, one AI chat per person per day is scored, within the range that person’s questions can give, and is shown with one dot.

## Day by day

**Main** tasks carry the story. **Extra** tasks are optional. Names in brackets are the minigame or task type.

### Monday: Find your feet

_Front of floor 1. The workshop, the stockroom and both upper floors are locked._

**Objective:** earn 10 PP.

The door of your desk room stays locked until you accept Nell’s hello at the computer.

1. **Main: House rules** (quiz). Two questions, both answered in the welcome mail.
2. **Main: Say hello to Nell** (talk). She is in the lobby.
3. **Main: The morning post** (fetch). Nell sends you to the mail room, and the parcel goes to Bea in the kitchen.
4. **Main: Sort the launch mail** (Inbox Sort). It arrives at 11:30.
5. **Extra: Tea run** (Coffee Run). From Bea.
6. **Extra: Two minutes ahead** (fetch). Sol left a slip in the loading bay, and it goes to Felix.
7. **Extra: Name that tool** (quiz). From Otto, only if you open the workshop on Monday. It rewards being quick.

**New to the player:** the daily objective, the marks overhead (“!” new, “?” goal, blue “i” something to read, “@” your computer), Inbox, walking, the map, talking, carrying, quizzes, one minigame, EP and PP, hints.

**Opens next:** the workshop.

### Tuesday: Where toys come from

_Back of floor 1._

**Objective:** complete the chain “Where toys come from” (tasks 1 and 2).

1. **Main: Keys for Otto** (fetch). Bring wind-up keys from the stockroom, which is locked.
2. **Main: Rewire the test bench** (Cable Connect). Otto offers it, and solving it opens the stockroom. Gus can open it too, if you give him the right answer in his work talk. Otherwise it opens at noon.
3. **Main: Sample check** (meeting, 2:00 PM, kitchen). Everyone watches Wobbert fall over. He stays down. One short quiz and one opinion question.
4. **Extra: three requests** arrive at 12:30, one for each path below.
5. **Extra: The good pen** (fetch). Felix lost it in the restroom.
6. **Extra: The Topple Times** (quiz). Nell’s newsletter arrives by mail and asks about Monday, such as who the parcel was for.

**New to the player:** locked doors, task chains, meetings, the calendar, work talks and Reputation.

**Opens next:** floor 2.

### Wednesday: Big ideas

_Floor 2, studio side._

**Objective:** earn 15 PP, or reach Reputation 48.

1. **Main: Who’s who upstairs** (Meeting Memory). Match the faces before you meet them.
2. **Main: Carry the sample upstairs** (fetch). From the workshop to Ines in the studio.
3. **Main: Wobble huddle** (meeting, noon, Toy Box). Ines invites you. You proofread a leaflet from 1962 (Spot the Typo), and one line stands out: “with a button in his boots”. It ends with an opinion question.
4. **Extra: Placemat puzzle** (Mini Sudoku). From Bea.
5. **Extra: Paint review (Spreadsheet Sum) or sales rehearsal (Stapler Timing).** Both meetings are at 3:00 PM, so you can only attend one.
6. **Extra: How to draw a dragon** (fetch). Rosa needs a book from the reading nook.
7. **Extra: The Topple Times** (quiz). About Tuesday, such as what Otto needed from the stockroom.

**New to the player:** stairs and elevator, invitations from NPCs, the People directory, social capital, choosing between meetings.

**Opens next:** the playroom.

### Thursday: The wobble

_Floor 2, testing side, then floor 3 for the first time._

**Objective:** two of these six: 20 PP, Reputation 50, Vibe 15, Skill 5, Power 10, Rules 10.

1. **Main: Unjam the copier** (Copier Jam). Hana’s test forms are stuck inside.
2. **Main: Count the wobbles** (Spreadsheet Sum). Hana’s test shows that Wobbert is too light at the bottom.
3. **Main: The first Wobbert** (fetch). Winifred asks for “the old fellow in the glass case” from the museum. He has a button in his boots.
4. **Main: The decision** (meeting, 3:00 PM, Winifred’s office). A short quiz on what you found, then your vote on what to do.
5. **Extra: The surprise card** (fetch). Dot asks only people with Reputation 45 or more.
6. **Extra: The first box** (fetch). From the packaging lab to Marcus.
7. **Extra: Borrow a bear** (fetch). From the toy library to Ines, today or tomorrow.
8. **Extra: The Topple Times** (quiz). About Monday to Wednesday, such as what the old leaflet said was in the boots.

**The decision** has three good answers, and it shapes the ending:

- Sew a button into every boot tonight, all hands.
- Let him fall, and put a button in each box so children can fix him.
- Give the first hundred away with a letter that explains the mistake.

**New to the player:** an objective you can meet in different ways, Reputation as a requirement, a choice that is remembered.

**Opens next:** the showroom, on Friday morning.

### Friday: Launch day

_Floor 3, then the whole building._

**Objective:** finish the launch, up to the children’s questions.

1. **Main: Fit the day together** (Calendar Tetris).
2. **Main: The star of the show** (fetch). Carry Wobbert from the workshop to the showroom, past every floor you have opened.
3. **Main: Launch!** (meeting, 2:00 PM, showroom). Cut the ribbon (Stapler Timing), then take questions from the children (a quiz on the week’s story).
4. **Extra: a launch moment** for each path you finished.
5. **Extra: goodbyes.** Several NPCs have a last talk for you, and the terrace opens for the party at 3:00 PM.
6. **Extra: The ledger from 1962** (fetch). From the archive to Felix.
7. **Extra: Cake with a view** (fetch). Carry the party cake from the sitting room to the terrace, once it opens.
8. **Extra: The Topple Times** (quiz). The hardest one, about the whole week.

**New to the player:** nothing. Friday uses what they already know.

## Minigame levels

Most minigame tasks only name a game and a difficulty, and the game draws one of its built-in levels. The world has levels of its own only where the text or the faces are part of the story: the mail about toys, the memos with typos, the faces upstairs and at the buyers’ table, and the plan for launch day.

## Music and thoughts

Prompts for the world’s music and more songs built on it: [music prompts](../../prompts/scenario-music.md#topple--co).

**Music.** “Wind-up Waltz”, made by Gemini from a description of the story, plays on every floor (`lib/audio/wind-up-waltz.mp3`). Sound effects and greetings are the built-in ones. Each NPC and character keeps one voice, set in their `person`.

**Thoughts.** What the player thinks when Reputation or a social capital reaches a mark stays with toys, springs, cake and falling over. Each character also has a few lines of their own, such as Amara pausing “the experiment”.

## Quizzes

There are quizzes in the main story, one at Otto’s bench and a newsletter most mornings. Together they reward a player who pays attention.

- **Always in the toy company’s world.** Every question is about its toys, people, tools or week. There is no general trivia.
- **Memory counts more each day.** Monday’s answers are in the mail in front of you. By Friday the questions reach back to Monday: what you carried, for whom, and who said what.
- **Fair.** Questions cover only main tasks, mails and clue pictures. A wrong answer costs nothing and shows the right one.
- **Different on a second run.** Each newsletter draws its three questions from a larger set.

## The three paths

Each path is a chain of three extra tasks, from Tuesday to Thursday. The second step opens a door early when it is fully right. Finishing any path opens the terrace before the party.

| Path                     | Steps                                                                                                                  | Opens early             |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| **Make it**, with Otto   | Pin the wings (Stapler Timing), find the brass buttons (fetch), stitch the pocket (Stapler Timing, harder)             | Showroom                |
| **Dream it**, with Ines  | Proofread the bedtime story (Spot the Typo), color the penguins (Mini Sudoku), bring down the old paint swatch (fetch) | Print room, a day early |
| **Sell it**, with Marcus | Answer the fan mail (Inbox Sort), price the penguin (Spreadsheet Sum), know the buyers (Meeting Memory)                | Floor 3, a day early    |

On Friday each finished path adds a one-minute launch moment: a wind-up salute, the last penguin to paint, or the front-page quote.

Paths change your points, which doors open early and your ending. Nobody is hurt by a path you skip. The game has one Reputation score for everyone, so “who trusts you” shows up in the ending, not as a score per person.

## Nobody gets stuck

Every lock has a time when it opens by itself, so a failed puzzle never closes off a place you need. A missed objective stops the week, but the same day can be tried again right away.

| What       | Opens early by                                    | Opens anyway |
| ---------- | ------------------------------------------------- | ------------ |
| Desk room  | Accepting “Say hello to Nell”                     | Mon 5:00 PM  |
| Workshop   | Monday’s main tasks                               | Tue 9:00 AM  |
| Stockroom  | Otto’s task or Gus’s talk                         | Tue 12:00 PM |
| Floor 2    | Tuesday’s keys and test bench                     | Wed 9:00 AM  |
| Print room | Dream it, step 2                                  | Thu 9:00 AM  |
| Playroom   | Wednesday’s faces and sample                      | Thu 9:00 AM  |
| Floor 3    | Thursday’s copier and wobbles, or Sell it, step 2 | Thu 12:30 PM |
| Showroom   | Make it, step 2                                   | Fri 9:00 AM  |
| Terrace    | Any finished path                                 | Fri 3:00 PM  |

- Each morning’s main tasks start fresh and never need something from the day before.
- Mail comes at 9:00 AM, plus once on Monday and once on Tuesday, so players rarely walk back to their desk just to read it.
- Path steps can be finished the next day.

**Time check.** An automated player walks the whole week in `test/e2e/topple-and-co.test.ts`. With only the main tasks, every day is done by 3:30 PM. With every task, path and extra, the longest day (Thursday) ends at about 4:50 PM. When every task that opens a door goes wrong, all main meetings are still reached. The game clock stops during tasks and talks, so a slower player loses time only by walking.

## Points

No task can lose PP, so new players are never punished for trying.

- **Main tasks** pay a little under half of all PP in the week, so the story alone is enough to do well.
- **Extras and paths** share the rest. Each path is worth about the same.
- **Work talks and bonus objectives** pay EP only.

A hint is ready every 4 hours.

**Reputation swings.** Winifred’s answers move Reputation twice as far as other people’s work talks,
and Bea’s one and a half times as far, both ways.

**Reputation check.** Six answers come before the end of Thursday: work talks with Gus, Nell and Bea, and an opinion in each of the three main meetings. With Juno, a player who picks the safest answer in all six ends Thursday at 50 or more about 99% of the time. Middle answers get there about 75% of the time, and bold ones about a third of the time. Milo starts lower and Kit higher. Thursday also passes without Reputation. These shares were worked out before Bea’s and Winifred’s
reputation swings were widened (SCR-1801): safe answers now gain more, and bold ones vary more.

## Features it relies on

Three features were added to the game for this design. You can try them in the worlds “Test: Tasks at a place”, “Test: Going home early” and “Test: Endings”.

| Feature                    | How this world uses it                                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Play a task at a place** | The copier jam is played at the copier, the test bench is rewired at Otto’s bench, and the penguins are colored at the studio table.  |
| **Go home early**          | Once you have met the day’s objective and finished its main tasks, your computer offers to end the day and lists what you would miss. |
| **Endings**                | Friday’s scorecard shows a short text picked by your decision, your paths and your Reputation.                                        |

Daily objectives, starting values, overhead marks, pictures and the minigames are in the game too. So are the separate character pick and the start screen that shows only the final starting values.

Added during the design review:

- **Personality types:** each type raises one capital and has its color, and the directory reveals it on first sight. Each person can have their own greetings, work talks and manner of speaking.
- **AI chat:** the offline questions stay available when a model is connected, plus one scored chat per person per day. The chat scores within the range of the person’s questions.

## Episodes

**Topple & Co.** is one world, and its scenarios are episodes of one story.

| Episode                        | Job title        | Difficulty | Opens                                |
| ------------------------------ | ---------------- | ---------- | ------------------------------------ |
| **Ep. 1: Launch Week**         | Launch Assistant | Easy       | From the start                       |
| **Ep. 2: Return to Sender**    | Recall Lead      | Easy       | After Ep. 1 is won without auto play |
| **Ep. 3: The Secret Send-off** | Party Planner    | Easy       | After Ep. 2 is passed                |

The folder and the ids stay `topple-and-co` and `the-new-hire`, so records are kept.

## Ep. 2: Return to Sender

Story approved by the human on 2026-12-23 and built. It replaces The Relative.

Three weeks after the launch, a letter arrives from Ada, age five, who drew the dragon in the
reading nook. Her penguin is lying down again. His button came out, and she kept it safe. Then the
boxes start coming back. A loose button is no toy for a small child, so Topple & Co. calls him
home. Nobody has been hurt, and the week is about keeping it that way.

The buttons were your week’s big idea, so people look at you. You are now **Recall Lead**, and you
have until Friday to find the cause, fix it and put Wobbert back on the shelf.

**What really happened.** Winifred’s old crate held only a handful of 1962 buttons. For two
thousand penguins, a new batch was ordered in a hurry. Winifred filed every button smooth in 1962,
and the new ones have a sharp rim that saws through the thread. It was not Otto’s stitch, and not
your idea.

### The week

| Day                            | What happens                                                                                                                                           | Main tasks                                                                           | Ends with                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| **Mon: Return to sender**      | Ada’s letter. Returns pile up in the loading bay. The chart in sales goes down for the first time.                                                     | Read the letter with Rosa, sort the returns mail, take Ada’s button and tea to Otto  | Winifred: “Find out why, dear. Then tell them.”              |
| **Tue: Whose stitch?**         | Everyone suspects a different thing: the stitching, the midnight hurry, the cocoa. Otto quietly takes the blame.                                       | Test returned penguins with Hana, find Dot’s photos of the button sewing, a quiz     | The thread is not worn out. It is cut.                       |
| **Wed: Two buttons, one bill** | The 1962 ledger in the archive says “filed smooth, W.T.” Sol’s delivery slip shows the new batch. Marcus ordered it and says so.                       | Find the ledger with Felix, compare the two buttons, the recall meeting              | **Your vote:** call back every Wobbert, or the new batch now |
| **Thu: Everyone with a file**  | The whole building files buttons. Ines draws a pocket flap, so a button cannot get out. Gus and Sol plan the route that brings penguins home and back. | File the buttons, sew the flap at Otto’s bench, the relaunch meeting                 | **Your vote:** how to bring Wobbert back                     |
| **Fri: Gets up again**         | The showroom opens its doors again. Children bring their penguins. Ada comes to see hers stand.                                                        | Plan the day, carry Ada’s penguin to the showroom, mend him on stage, take questions | He falls down. He gets up.                                   |

### A different mix of tasks

Ep. 1 is mostly errands and quizzes. Ep. 2 is mostly games, and every minigame is a main task once.
All of them are Easy.

| Day | Main tasks, in order                                                                                      |
| --- | --------------------------------------------------------------------------------------------------------- |
| Mon | Talk with Rosa · Inbox Sort, the returns mail · fetch Ada’s button · Coffee Run, tea for Otto             |
| Tue | Cable Connect, Hana’s pull tester · Spreadsheet Sum, the results · Meeting Memory, Dot’s photos · quiz    |
| Wed | Mini Sudoku, the ledger’s index · Spot the Typo, the order form · meeting: quiz and vote                  |
| Thu | Copier Jam, the return labels · Calendar Tetris, the van route · Stapler Timing, the flap · meeting: vote |
| Fri | Calendar Tetris, the party · fetch Ada’s penguin · Stapler Timing, mend him on stage · quiz               |

Extras and paths keep the same rule: games and talks first, few errands. The objects that play games
are Easy too.

The building is familiar, so all floors are open on Monday. Locks move to the rooms that hold
evidence: the stockroom, the archive and the print room, and the showroom until Friday.

Three optional paths, each three steps: **Mend it** with Otto, **Redraw it** (the box and the
bedtime story) with Ines, and **Win them back** (the shop owners) with Marcus.

### Who does what

| Who          | In Ep. 2                                                                             | A line that carries over                                         |
| ------------ | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| **Nell**     | Takes the calls, and remembers who bought which penguin by their shoes               | “Good shoes. You will need them this week.”                      |
| **Bea**      | Feeds the mending line. The counter now reads “Days since last penguin came back: 0” | “This is a two-cake problem.”                                    |
| **Otto**     | Thinks his stitch failed, until the thread shows a clean cut                         | “I measured twice. I should have measured the button.”           |
| **Gus**      | Puts the returns on his round, same minute every day                                 | “I have never lost a parcel. Now I have two hundred found ones.” |
| **Ines**     | Designs the flap and a new box                                                       | “Apricot stays. Everything else is on the table.”                |
| **Marcus**   | Calls it a sequel, then owns up to the rushed order and helps win the shops back     | “I said never say problem. Problem. There. I said it.”           |
| **Dot**      | Her dated photos show which night got which buttons                                  | “Friday, 11:52 PM. You are holding the wrong button. Filed.”     |
| **Hana**     | Tests until she can say what broke, and passes the fix                               | “I drop things for a living. I should have tugged one.”          |
| **Winifred** | Has recalled a toy once before and tells nobody until Wednesday                      | “In 1962 I filed them on the bus.”                               |
| **Felix**    | Finds the old ledger and the new invoice side by side                                | “Same price. Worse button.”                                      |
| **Sol**      | Is, for once, late: the van is full of penguins                                      | “Two minutes behind. Do not tell anyone.”                        |
| **Rosa**     | Answers every child by hand, and reads Ada’s letters to you                          | “Ada asks if he is scared. What shall we say?”                   |

### Endings and multipliers

The ending’s headline comes from Thursday’s vote. Every ending keeps a line per finished path, and
one for Wednesday’s vote.

| Episode | Ending                                                      | EP   | PP   |
| ------- | ----------------------------------------------------------- | ---- | ---- |
| Ep. 1   | The penguin who gets up (sew them all)                      | ×1.0 | ×1.2 |
| Ep. 1   | Some assembly, and one button, required (button in the box) | ×1.1 | ×1.1 |
| Ep. 1   | An honest penguin (letter)                                  | ×1.2 | ×1.0 |
| Ep. 1   | Winifred’s way (missed the meeting)                         | ×1.0 | ×1.0 |
| Ep. 2   | Come and get your button (a mending party)                  | ×2.0 | ×1.5 |
| Ep. 2   | Now with a pocket (show the new design)                     | ×1.7 | ×1.7 |
| Ep. 2   | Falls down, gets up, or we come round (a lifetime promise)  | ×1.5 | ×2.0 |
| Ep. 2   | Winifred decides (missed the meeting)                       | ×1.2 | ×1.2 |

**Picking up from Ep. 1.** Ep. 1’s ending changes nothing in Ep. 2. The story is true after every
one of them: however the buttons got there, they all came from the same batch. A later idea, not
part of this design, is a world that opens only after a particular ending.

### Music

“Friday’s Final Penguin”, by Gemini, plays in Ep. 2. “Wind-up Waltz” stays with Ep. 1. “Tiptoe Toy Parade”, made by Claude in code, plays in Ep. 3.

### How hard it is

Easy since 2026-12-27. It was Hard before.

- **Start:** Reputation 40, Power 20, Skill -20, plus each protagonist’s usual strengths.
- **No minimum Reputation.** No PP carries over.

| Day       | To pass the day                                                         | Bonus            |
| --------- | ----------------------------------------------------------------------- | ---------------- |
| Monday    | 30 PP                                                                   | 70 PP            |
| Tuesday   | Finish “Whose stitch?” and earn 40 PP                                   | 75 PP            |
| Wednesday | 30 PP                                                                   | the ledger       |
| Thursday  | Two of six: 40 PP, Reputation 45, Vibe 10, Skill -10, Power 28, Rules 8 | the card for Ada |
| Friday    | The party plan, Ada’s penguin and 35 PP                                 | Reputation 50    |

## Three easy scenarios

Part of the [story worlds](story-worlds.md) (set: E E E). The building and the people are the same in
all three, and each plays differently:

| Episode | What the week is mostly made of                    |
| ------- | -------------------------------------------------- |
| Ep. 1   | Errands, talks and quizzes that show the game      |
| Ep. 2   | Minigames, one of each kind, around one mystery    |
| Ep. 3   | Six optional paths of three steps, around a secret |

## Ep. 3: The Secret Send-off

Winifred retires on Friday and must not find out. Gather memories and hide decorations in plain sight.

- **Role:** Party Planner. **Opens** after “Return to Sender” is passed (`requires`).
- **Start:** Reputation 45, no minimum Reputation.

| Day                    | Main tasks                                                                                                                                                          | Meeting                                      | Optional                                                                                                                                                                                                                                                                             | Opens | To pass the day                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ----------------------------------------------- |
| **Mon: The secret**    | Hear the plan from Bea (talk, Bea)<br>The guest list at reception (fetch)<br>What does she love? (quiz)<br>Sort the replies (Inbox Sort)                            |                                              | Ask Gus to keep quiet (talk, Gus)<br>A banner from the stockroom (fetch)<br>Find the 1962 photo (fetch, Dot) [The Memory Book]<br>Write the invitations (Spot the Typo, Rosa) [Old Friends]                                                                                          |       | 10 PP; bonus 22 PP                              |
| **Tue: Memories**      | Collect Otto's first stitch (fetch, Otto)<br>Dot's old photos (Meeting Memory, Dot)<br>Dates from the ledger (quiz, Felix)<br>Note from Rosa's letters (talk, Rosa) | Planning huddle, 11:00, Kitchen, Bea invites | Bunting disguised as stock (fetch)<br>Fetch the tins (fetch) [The Big Cake]<br>Agree the code word (talk, Nell) [Secret Signals]                                                                                                                                                     |       | 14 PP; bonus 32 PP                              |
| **Wed: Plain sight**   | Hide the banner (fetch, Ines)<br>Fold it into the launch plan (Calendar Tetris)<br>A cover story (talk, Marcus)<br>Count the chairs (Spreadsheet Sum)               |                                              | Test the confetti (talk, Hana)<br>Fix the party lights (Cable Connect)<br>Sort the pages (Inbox Sort) [The Memory Book]<br>Wind the penguins (Cable Connect, Otto) [The Toy Parade]<br>Count the answers (Spreadsheet Sum) [Old Friends]<br>Gather the stories (talk) [The Speech]   |       | 10 PP; bonus 24 PP                              |
| **Thu: Almost caught** | Steer Winifred away (talk, Winifred)<br>Move the cake (fetch, Sol)<br>Proof the memory book (Spot the Typo)<br>Who saw what (quiz)                                  | Last huddle, 14:00, Toy Box, Nell invites    | Stamp the invitations (Stapler Timing)<br>Order the tea (Coffee Run) [The Big Cake]<br>Line them up (Calendar Tetris) [The Toy Parade]<br>Watch the stairs (Meeting Memory) [Secret Signals]<br>Cut it short (Spot the Typo) [The Speech]                                            |       | 14 PP; bonus 32 PP                              |
| **Fri: The send-off**  | Carry the cake to the terrace (fetch, Bea)<br>Set the chairs (Calendar Tetris)<br>Hand over the book (fetch)<br>Her favorite story (quiz)                           | The send-off, 15:00, Terrace, Nell invites   | Raise a toast (talk)<br>Bind it (talk) [The Memory Book]<br>Taste it (talk) [The Big Cake]<br>Rehearse (Stapler Timing) [The Toy Parade]<br>Set their places (Calendar Tetris) [Old Friends]<br>Ring the bell (Stapler Timing) [Secret Signals]<br>Time it (Coffee Run) [The Speech] |       | 15 PP, finish “Her favorite story”; bonus 34 PP |

**Paths** (each an epic of three steps; the marker in the table says which): The Memory Book, with Dot; The Big Cake, with Bea; The Toy Parade, with Otto; Old Friends, with Rosa; Secret Signals, with Nell; The Speech, with Marcus.

**The choice and the endings.** On Thursday you choose her present.

| Headline                | When                   | EP / PP multiplier |
| ----------------------- | ---------------------- | ------------------ |
| The Book of Falls       | chose the memory book  | 1.2 / 1.0          |
| A Parade on the Terrace | chose the toy parade   | 1.0 / 1.2          |
| One Stitch, Framed      | chose her first stitch | 1.1 / 1.1          |
| She Knew All Along      | missed the meeting     | 1.0 / 1.0          |

Music: “Tiptoe Toy Parade”. Tasks use existing minigames and Topple’s rooms. Every floor and room is open
from Monday except the terrace, which opens on Friday at 1:00 PM.

### As built

Where the build differs from the table above:

- **Gus and Sol walk their rounds,** so nothing can be delivered to them. They offer their tasks in
  person, and those are deliveries: Gus’s reply envelopes to the kitchen, Sol’s notebook to Marcus.
- **Raise a Toast** is a talk with Nell.
- **A third present,** her first stitch, because a vote has three answers.

## How hard the three are

Measured with `npm run difficulty -- content/story/topple-and-co --seeds 25` (100 weeks per player,
over every character, without perks), then again with `--all`.

| Episode | Player   | Idle | Every day passed | Completion, objectives only | Completion, everything |
| ------- | -------- | ---- | ---------------- | --------------------------- | ---------------------- |
| Ep. 1   | perfect  | 77 % | 100 %            | 53 %                        | 100 %                  |
| Ep. 1   | average  | 68 % | 100 %            | 46 %                        |                        |
| Ep. 1   | careless | 56 % | 92 %             | 37 %                        |                        |
| Ep. 2   | perfect  | 76 % | 100 %            | 51 %                        | 81 %                   |
| Ep. 2   | average  | 65 % | 100 %            | 50 %                        | 75 %                   |
| Ep. 2   | careless | 52 % | 66 %             | 44 %                        |                        |
| Ep. 3   | perfect  | 78 % | 100 %            | 47 %                        | 90 %                   |
| Ep. 3   | average  | 67 % | 100 %            | 44 %                        | 80 %                   |
| Ep. 3   | careless | 49 % | 100 %            | 45 %                        |                        |

Ep. 1’s Completion with everything was measured for the perfect player only. Doing everything is
about twice the tasks of just passing in Ep. 3 and about 1.7 times in Ep. 2.

Every episode meets the Easy targets for idle time and passes. 100 % Completion needs no perks: a
perfect player who does everything gets it with the ending that pays the most PP. Auto play picks
endings without looking at their multiplier, so its own Completion in Ep. 2 and 3 is lower.

## The ending of Ep. 1

The ending text is put together from three parts:

- **Your decision** sets the headline, for example “The penguin who gets up”, “Some assembly, and one button, required” or “An honest penguin”.
- **Each finished path** adds a line from Otto, Ines or Marcus about what you did together.
- **A high social capital** adds a line about what people now know you for, such as your name on one of Bea’s cake tins.
- **All eight pocket toys,** found in this run or before, add a line from Winifred.
- **Reputation of 70 or more** adds an offer from Winifred to stay on. Everyone else hears that the door is open.

There is no bad ending. If you missed the decision meeting, Winifred decides for you. The last line is always about falling down and getting up.

## What it covers

By Friday a player has met every main part of the game:

- **Tasks:** talk, fetch, quiz and many of the minigames, task chains, deadlines, daily and bonus objectives, and hints.
- **People:** greetings, an NPC who walks between floors, work talks, Reputation, social capital, chat and the People directory.
- **Building:** stairs, elevator, pictures to read, locked doors and floors, and every way to open them.
- **Calendar:** invitations by mail and from NPCs, a clash of two meetings, and meetings with quizzes, minigames and opinion questions.

Everything works without an AI model. With one, NPCs also chat in character, and one chat per person per day can raise social capital.

<!-- standing:begin (written by test/e2e/standing-docs.test.ts) -->

## Reputation and social capital

Where each comes from, scenario by scenario. The shared rules and perks are in
[story worlds](story-worlds.md#reputation-and-social-capital).

### Ep. 1: Launch Week (easy)

Starts at Reputation 40, minimum 0. The highest goals ask Reputation 50, Skill 5, Vibe 15, Power 10, Rules 10.

| Source             | What one gives                                                                                                           | In this week                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| Work talks         | Reputation +3 to +14 on a hit, −10 to −1 on a miss, at 35 to 90 %                                                        | 10 offered                       |
| Meeting questions  | Reputation +7 (45 %) or −5; +4 (70 %) or −2; +3 (90 %) or −1. A few: +12 (75 %) or −4; +10 (80 %) or −4; +8 (90 %) or −2 | up to 3 asked                    |
| Social questions   | one color, −10 to +10                                                                                                    | up to 12 (1 each from 12 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                                                 | once a day per person            |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors                                                                          | repeatable, from 10 people       |

Favors for this week's colors: Skill from Otto, Hana, Felix; Vibe from Nell, Bea, Rosa; Power from Ines, Marcus; Rules from Dot, Winifred.

### Ep. 2: Return to Sender (easy)

Starts at Reputation 40, minimum 0. The highest goals ask Reputation 45, Skill −10, Vibe 10, Power 28, Rules 8.

| Source             | What one gives                                                                                                           | In this week                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| Work talks         | Reputation +3 to +12 on a hit, −8 to −1 on a miss, at 45 to 90 %                                                         | 10 offered                       |
| Meeting questions  | Reputation +12 (85 %) or −4; +10 (70 %) or −6; +8 (45 %) or −8. A few: +6 (65 %) or −3; +5 (80 %) or −2; +5 (80 %) or −2 | up to 2 asked                    |
| Social questions   | one color, −10 to +10                                                                                                    | up to 12 (1 each from 12 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)                                                                 | once a day per person            |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors                                                                          | repeatable, from 10 people       |

Favors for this week's colors: Skill from Otto, Hana, Felix; Vibe from Nell, Bea, Rosa; Power from Ines, Marcus; Rules from Dot, Winifred.

### Ep. 3: The Secret Send-off (easy)

Starts at Reputation 45, minimum 0. No goal asks for Reputation or a color.

| Source             | What one gives                                               | In this week                     |
| ------------------ | ------------------------------------------------------------ | -------------------------------- |
| Work talks         | Reputation +7 (45 %) or −4; +5 (65 %) or −3; +3 (90 %) or −1 | 13 offered                       |
| Meeting questions  | Reputation +6 (80 %) or −2; +6 (80 %) or −2; +6 (80 %) or −2 | up to 1 asked                    |
| Social questions   | one color, −10 to +10                                        | up to 12 (1 each from 12 people) |
| AI chat (optional) | their own colors, up to +10 (one-color type) or +7 (two)     | once a day per person            |
| Favors (sure)      | Reputation +5, +6 to each of the giver's colors              | none, as no goal asks for either |

<!-- standing:end -->

## How it is checked

1. An automated playtest plays Ep. 1 three ways: main tasks only, all paths, and failing every
   unlock. Auto play passes Ep. 2 and Ep. 3, and finishes every task of Ep. 3. It checks that every objective can be met and that a missed one stops the day.
2. The built game is played in a browser at phone size, with screenshots.
3. What was learned goes into the best practices guide for world design, which grows with every
   world and is given to the AI that helps write one.
