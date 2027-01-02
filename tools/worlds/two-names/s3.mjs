// Scenario 3, "One Year On" (hard): the first project is late and the two halves have quietly
// moved back to their own kitchens.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const AMBROSE = "Ambrose Tull";
const ODUNSI = "Odunsi Achebe";
const REN = "Ren Okabe";
const PASCAL = "Pascal Reyl";
const JUNIPER = "Juniper Marr";
const SADE = "Sade Umber";
const KIT = "Wynn Solberg";

// The five o'clock courier: one errand a day that arrives at 16:38, too far to walk in time. Taking
// them all needs perks, so 100 % Completion on this week does too. Nothing else depends on them.
const courier = (id, title, from, to, item, sender, body) =>
  fetch(id, title, from, to, item, {
    pp: 20,
    sentAt: "16:38",
    desc: "The courier leaves at five. Fetch it and get it there first.",
    mail: mail(sender, `Before five: ${item.toLowerCase()}`, body),
  });

export const S3 = {
  id: "one-year-on",
  title: "Office Lead",
  episode: "Ep. 3: One Year On",
  difficulty: "hard",
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "hard", "hard", "hard"],
  minReputation: 20,
  start: { reputation: 30 },
  intro: {
    background:
      "A year on, the Quillmere reading room is three months late. The two halves have quietly moved back to their own kitchens, and the client, Councillor Bee Ashby, is coming on the phone on Friday.",
    level: "One Year On: a harder week.",
    role: "You are {player}, now Office Lead.",
    goal: "Find out what went wrong, keep the office together and deliver by Friday. Both sides are tired.",
  },
  epics: [
    {
      id: "table-again",
      name: "The Table Again",
      description: "Getting everyone back to one table, with Juniper.",
      ending: "The long table is in use again. The soup is better than it was.",
      tasks: ["y-invite-back", "y-cook-two", "y-set-table"],
    },
    {
      id: "model-shop-again",
      name: "The Model Shop",
      description: "The model that fell off a shelf, with Sade.",
      ending: "The model is whole again. Sade has put a lock on the shelf.",
      tasks: ["y-rescue", "y-stair", "y-put-table"],
    },
    {
      id: "old-napkins",
      name: "Old Napkins",
      description: "What the partners first promised, with Wynn.",
      ending: "The first napkin hangs by the door. It promises to be kind. It is being honored.",
      tasks: ["y-napkin", "y-ask", "y-read"],
    },
    {
      id: "the-books",
      name: "The Books",
      description: "Where the money went, with Ren.",
      ending: "The books balance. Ren has stopped coming in on Sundays.",
      tasks: ["y-receipts", "y-balance", "y-show-partners"],
    },
    {
      id: "junior-desk",
      name: "Junior Desk",
      description: "Somewhere for the new hire to sit and learn, with Pascal.",
      ending: "The junior has a desk, a template and someone to ask.",
      tasks: ["y-setup-desk", "y-template", "y-review"],
    },
    {
      id: "house-rules",
      name: "House Rules",
      description: "A few rules both sides can live with, with Ambrose.",
      ending: "Seven house rules are on the fridge. Six are kept.",
      tasks: ["y-complaints", "y-draft", "y-post"],
    },
    {
      id: "the-garden",
      name: "The Garden",
      description: "The planters by the door, with Sade.",
      ending: "Beans came up in the planters. Both kitchens claim them.",
      tasks: ["y-soil", "y-beds", "y-plant"],
    },
    {
      id: "old-client",
      name: "Old Client",
      description: "A client from before the merger, with Odunsi.",
      ending: "An old client of Odunsi's asked for the joined studio by name.",
      tasks: ["y-find-file", "y-memory", "y-card"],
    },
  ],
  endings: {
    farewells: {
      "y-one-office": [
        "ren",
        "I checked the new seating plan twice. It adds up. One office.",
        "We are still late on one thing. But we are late together, and that is easier to fix. Thank you, {first}.",
      ],
      "y-neighbors": [
        "juniper",
        "A lunch on Fridays, a shared model shop and one door. I can feed people with that.",
        "I was worried we would lose each other. Sit with us next time too, {first}. Anywhere.",
      ],
      "y-still-talking": [
        "ambrose",
        "Nobody decided anything. I have heard them say good morning to each other, though.",
        "That is where the other two mergers started to go right. Or one of them did. Good night, {first}.",
      ],
    },
    promptId: "all-hands-year-opinion",
    headlines: [
      [
        "y-one-office",
        "One Office",
        "The kitchens stay, the walls between the teams do not. One office, late on one project and on time for the next.",
        1.5,
        1.5,
        "one-office",
      ],
      [
        "y-neighbors",
        "Good Neighbors",
        "Two studios, one door, a shared model shop and a lunch on Fridays. It suits them better than anyone expected.",
        1.8,
        1.2,
        "neighbors",
      ],
      [
        "y-still-talking",
        "Still Talking",
        "Nothing was decided. They are still talking, which last month they were not.",
        1,
        1,
      ],
    ],
    high: "When something is wrong now, both sides come to you first.",
    last: "A year on, there is still a door with two names on it.",
  },
  days: [
    {
      teaser: "Everyone has their side to tell.",
      goals: [{ kind: "pp", min: 46 }],
      bonus: 62,
      main: [
        talk("y-walk", "Walk Both Kitchens", "juniper", {
          desc: "Go and see both kitchens. Juniper is waiting to show you what has changed.",
          mail: mail(
            AMBROSE,
            "Cold coffee",
            "Two coffee machines are on again. Walk both kitchens and ask Juniper what happened. I am too old to hear it twice.",
          ),
        }),
        game("y-late", "The Late List", "inbox-sort", {
          desc: "Sort what is late from what only looks late.",
          mail: mail(
            PASCAL,
            "Everything is late",
            "Here is every late thing. Sort it: what is truly on fire, what can wait.",
          ),
        }),
        quiz(
          "y-changed",
          "What Changed in a Year",
          [
            [
              "How late is the Quillmere reading room?",
              ["Three months", "Three weeks", "A year", "Two days", "Six months"],
              "Ambrose's summary: three months.",
            ],
            [
              "Who is the client's person on the project?",
              [
                "Councillor Bee Ashby",
                "Councillor Wynn Solberg",
                "The mayor",
                "The librarian",
                "Nobody",
              ],
              "Councillor Bee Ashby.",
            ],
            [
              "Which day does the client call?",
              ["Friday", "Monday", "Tuesday", "Wednesday", "Thursday"],
              "The call is on Friday.",
            ],
          ],
          {
            desc: "Three questions on where things stand.",
            mail: mail(
              AMBROSE,
              "Where we are",
              "The Quillmere reading room is three months late. Councillor Bee Ashby will ring on Friday. The two sides have their own kitchens again. Also the plant is dying.",
            ),
          },
        ),
      ],
      optional: [
        courier(
          "y-courier-mon",
          "The Stamped Permit",
          "lo-cabinet",
          "odunsi",
          "Stamped permit",
          PASCAL,
          "The stamped permit is in Larkin's cabinet. Odunsi must have it before the courier goes at five.",
        ),
        talk("y-plant-water", "Water the Plant", "ambrose", {
          desc: "Ambrose's plant is dying. Remind Ambrose, gently.",
          mail: mail(
            KIT,
            "The plant",
            "Ambrose's plant is dying and Ambrose has not noticed. A gentle word, please.",
          ),
        }),
        talk("y-invite-back", "Invite Them Back", "odunsi", {
          giver: "juniper",
          desc: "Juniper wants Odunsi back at the long table. Ask.",
        }),
        fetch("y-receipts", "Gather Receipts", "om-shelf", "ren", "Receipts", {
          giver: "ren",
          desc: "A year of receipts is in a box on the Agenda Room shelf.",
        }),
        fetch("y-soil", "Fetch the Soil", "ms-cabinet", "sade", "Bag of soil", {
          giver: "sade",
          desc: "Potting soil is in the model shop cabinet, next to the model trees.",
        }),
      ],
      meeting: {
        id: "status",
        title: "Status",
        from: "ambrose",
        room: "commons",
        start: "11:00",
        end: "12:15",
        quizTitle: "Status Notes",
        invite: [
          "Status, 11:00, Commons",
          "All of us, one room. I have booked ninety minutes and two kettles.",
        ],
        lines: [
          ["Ambrose", "Quillmere: three months late. Morale: also late."],
          ["Pascal", "We waited eight weeks for Odunsi's side to approve the stair."],
          ["Ren", "The stair you sent was 30 centimeters short."],
          ["Larkin", "It was a very beautiful short stair."],
          ["Odunsi", "Let us not do this in front of the plant."],
        ],
        quiz: [
          [
            "What did Pascal wait eight weeks for?",
            ["Approval of the stair", "The permit", "The roof", "Payment", "The model"],
            "The stair approval.",
          ],
          [
            "What was wrong with the stair, by Ren?",
            ["30 centimeters short", "Too steep", "Wrong color", "No rail", "Too wide"],
            "30 cm short.",
          ],
        ],
        opinion: [
          "What should happen first?",
          "Fix the drawings today and talk later.",
          "Find out who waited for what.",
          "Agree how a drawing gets approved.",
        ],
        briefing: ["Let us check what we all heard.", "Where do we start?"],
      },
    },
    {
      teaser: "An offer needs carrying across.",
      goals: [
        { kind: "pp", min: 52 },
        { kind: "reputation", min: 34 },
      ],
      bonus: 70,
      main: [
        talk("y-hear-pascal", "Hear Pascal", "pascal", {
          desc: "Hear Pascal's side of the delay.",
          mail: mail(PASCAL, "My side", "Come and hear it before the review. Five minutes."),
        }),
        talk("y-hear-ren", "Hear Ren", "ren", {
          desc: "Hear Ren's side of the delay.",
          mail: mail(
            REN,
            "My side",
            "I would like to explain the stair before the review, with the dates.",
          ),
        }),
        quiz(
          "y-minutes",
          "The Meeting Notes",
          [
            [
              "By the minutes, when was the stair sent for approval?",
              [
                "The third of June",
                "The third of April",
                "Last Friday",
                "It was never sent",
                "New Year",
              ],
              "The minutes say 3 June.",
            ],
            [
              "Who did the minutes say was to approve it?",
              ["Nobody was named", "Odunsi", "Ren", "Larkin", "The client"],
              "No name was written down.",
            ],
            [
              "How many items did that meeting's agenda have?",
              ["Nineteen", "Three", "Nine", "One", "Thirty"],
              "Nineteen items.",
            ],
          ],
          {
            desc: "Read the minutes of the meeting where the stair was sent.",
            mail: mail(
              AMBROSE,
              "The minutes of 3 June",
              "Item 14 of 19: stair drawing sent for approval. Approver: (blank). Date needed: (blank). Biscuits: finished.",
            ),
          },
        ),
        fetch("y-lost", "Find the Lost Drawing", "lo-cabinet", "ren", "Stair drawing", {
          desc: "The approved stair drawing was never found. Try Larkin's cabinet.",
          mail: mail(
            REN,
            "The lost sheet",
            "There was a corrected stair drawing. Larkin's cabinet is where things go to be loved and lost.",
          ),
        }),
      ],
      optional: [
        courier(
          "y-courier-tue",
          "The Sample Tile",
          "lk-shelf",
          "odunsi",
          "Sample tile",
          JUNIPER,
          "Councillor Ashby wants the tile sample. It is on our kitchen shelf. Odunsi packs the parcel at five.",
        ),
        game("y-printer", "Fix the Printer", "copier-jam", {
          desc: "The shared printer has jammed again, on both studios' paper.",
          mail: mail(AMBROSE, "The printer", "It has chosen today."),
        }),
        fetch("y-rescue", "Rescue the Model", "ms-table", "sade", "Broken model", {
          giver: "sade",
          desc: "The model fell. Bring the pieces on the table to Sade.",
        }),
        fetch("y-setup-desk", "Set Up the Desk", "ls-shelf", "pascal", "Desk lamp", {
          desc: "The new junior has no lamp. Larkin Studio has a spare.",
          mail: mail(
            PASCAL,
            "Junior",
            "New hire starts and has no lamp. Spare one in our studio. Bring it to me.",
          ),
        }),
        fetch("y-find-file", "Find the File", "os-binders", "odunsi", "Old client file", {
          desc: "An old client of Odunsi's wrote. Find the file.",
          mail: mail(
            ODUNSI,
            "A file",
            "A client from before the merger has written. The file is in the studio binders, under the old name.",
          ),
        }),
      ],
      meeting: {
        id: "delay-review",
        title: "Delay Review",
        from: "odunsi",
        room: "odunsi-meeting",
        start: "14:00",
        end: "15:15",
        quizTitle: "Delay Review Notes",
        invite: [
          "Delay review, 14:00, Agenda Room",
          "Facts, dates and no adjectives. Ninety minutes.",
        ],
        lines: [
          ["Odunsi", "A drawing went out on 3 June with no approver named."],
          ["Pascal", "I thought Ren was approving it."],
          ["Ren", "I thought it was a sketch. It said sketch."],
          ["Juniper", "It said sketch because ours all say sketch."],
          ["Wynn", "So the word means two things. That is the whole delay."],
        ],
        quiz: [
          [
            "Why did the drawing say sketch?",
            [
              "All of Larkin's side's drawings say sketch",
              "It was unfinished",
              "Ren wrote it",
              "The client asked",
              "A printer fault",
            ],
            "Juniper: ours all say sketch.",
          ],
          [
            "What did Wynn say was the whole delay?",
            [
              "One word that means two things",
              "The weather",
              "The budget",
              "A lost key",
              "Too few people",
            ],
            "The word means two things.",
          ],
        ],
        opinion: [
          "What do we change?",
          "Ban the word sketch from issued drawings.",
          "Name an approver on every sheet.",
          "Agree together what each stamp means.",
        ],
        briefing: ["The dates first.", "Then the change."],
      },
    },
    {
      teaser: "Who does what, and who owes what?",
      goals: [
        { kind: "pp", min: 56 },
        { kind: "reputation", min: 36 },
        { kind: "social-low", axis: "power", max: -9 },
        { kind: "social", axis: "vibe", min: 9 },
      ],
      pick: 3,
      bonus: 74,
      main: [
        fetch("y-offer", "Carry the Offer", "lo-cabinet", "odunsi", "Larkin's offer", {
          giver: "larkin",
          desc: "Larkin has written an offer to split the work. Take it to Odunsi.",
        }),
        fetch("y-reply", "Carry the Reply", "oo-shelf", "larkin", "Odunsi's reply", {
          desc: "Odunsi's answer is on the office shelf. Take it back to Larkin.",
          mail: mail(
            ODUNSI,
            "My reply",
            "It is on my shelf, in a sealed envelope. Please carry it. If I walk it over we will talk, and I am not ready.",
          ),
        }),
        game("y-rework", "Rework the Schedule", "calendar-tetris", {
          desc: "Fit what is left into the weeks that are left.",
          mail: mail(PASCAL, "Schedule", "Twelve weeks of work, nine weeks. Make it fit."),
        }),
      ],
      optional: [
        courier(
          "y-courier-wed",
          "The Signed Page",
          "oo-shelf",
          "larkin",
          "Signed page",
          ODUNSI,
          "I have signed. The page is on my shelf. Larkin must countersign before five or it waits a week.",
        ),
        talk("y-advice", "Wynn's Advice", "kit", {
          desc: "Ask Wynn what Wynn would do.",
          mail: mail(KIT, "If you want it", "I have advice. It is short and you may ignore it."),
        }),
        fetch("y-glue", "Glue Run", "ms-cabinet", "sade", "Glue", {
          giver: "sade",
          desc: "More glue from the cabinet.",
        }),
        quiz(
          "y-cook-two",
          "Cook for Two Sides",
          [
            [
              "Juniper says what brought people back last time?",
              [
                "Lidded mugs, eaten anywhere",
                "A compulsory lunch",
                "A bell",
                "Free cake only",
                "Moving the table",
              ],
              "Lidded mugs, eat anywhere.",
            ],
            [
              "What should not go in the soup, by Juniper's note?",
              ["Ren's lentils without asking", "Salt", "Carrots", "Water", "Pepper"],
              "Ask Ren before lentils.",
            ],
          ],
          {
            desc: "Plan a lunch both sides will come to.",
            mail: mail(
              JUNIPER,
              "Lunch again",
              "Last year lidded mugs did it: eat where you like. And ask Ren before you put lentils in anything.",
            ),
          },
        ),
        fetch("y-napkin", "Find the Napkin", "lib-bookcase", "kit", "The first napkin", {
          desc: "The partners' first napkin is filed in the library.",
          mail: mail(
            KIT,
            "The napkin",
            "The napkin they signed. It is in the library bookcase. Bring it to me.",
          ),
        }),
        game("y-balance", "Balance Them", "spreadsheet-sum", {
          desc: "Make the year's figures balance.",
          mail: mail(REN, "Balance", "Receipts against invoices. They differ."),
        }),
        game("y-complaints", "Collect Complaints", "inbox-sort", {
          desc: "Sort the complaint jar: what needs a rule, what needs a biscuit.",
          mail: mail(AMBROSE, "The jar", "The complaint jar is full. Sort it."),
        }),
        game("y-beds", "Plan the Beds", "calendar-tetris", {
          desc: "Plan who waters what.",
          mail: mail(SADE, "Watering", "A rota. Or they die."),
        }),
      ],
      meeting: {
        id: "partners",
        title: "Partners",
        from: "ambrose",
        room: "larkin-office",
        start: "14:30",
        end: "15:45",
        quizTitle: "Partners' Notes",
        invite: [
          "Partners, 15:00, Larkin's Office",
          "The two of them and you. I will guard the door.",
        ],
        lines: [
          ["Larkin", "Say it. You want your studio back."],
          ["Odunsi", "I want my evenings back. That is different."],
          ["Larkin", "I want the kitchen to be loud again."],
          ["Odunsi", "I could bear it on Fridays."],
          ["Larkin", "Two days."],
        ],
        quiz: [
          [
            "What does Odunsi say Odunsi wants back?",
            ["Evenings", "The old studio", "The name", "The office", "Money"],
            "Evenings.",
          ],
          [
            "What does Larkin miss?",
            ["A loud kitchen", "The old sign", "Wynn", "The model shop", "Quiet"],
            "A loud kitchen.",
          ],
        ],
        opinion: [
          "What do you put to them?",
          "Decide today: together or apart.",
          "Try one month with fixed rules.",
          "Ask each what they would give up.",
        ],
        briefing: ["Tell me you heard what they meant.", "And what do you suggest?"],
      },
    },
    {
      teaser: "The client is waiting.",
      goals: [
        { kind: "pp", min: 56 },
        { kind: "reputation", min: 38 },
        { kind: "social-low", axis: "power", max: -12 },
        { kind: "social", axis: "vibe", min: 12 },
      ],
      pick: 3,
      bonus: 74,
      main: [
        game("y-split", "Split the Work", "calendar-tetris", {
          giver: "pascal",
          desc: "Share what is left between both teams, with nobody double booked.",
          difficulty: "hard",
        }),
        game("y-fees", "The Fee Sheet", "spreadsheet-sum", {
          giver: "ren",
          desc: "The fee sheet for the client has to add up exactly.",
        }),
        game("y-owes", "Remember Who Owes What", "meeting-memory", {
          desc: "Who promised which drawing to whom? Match them.",
          mail: mail(
            PASCAL,
            "Promises",
            "Everyone promised something on Tuesday. Nobody wrote it down. You were there.",
          ),
        }),
      ],
      optional: [
        courier(
          "y-courier-thu",
          "The Window Schedule",
          "lo-cabinet",
          "ren",
          "Window schedule",
          SADE,
          "The window schedule was filed with Larkin's treasures. Ren sends the set at five.",
        ),
        game("y-dinner", "Dinner Order", "coffee-run", {
          giver: "juniper",
          desc: "A late night. Get the order right for both sides.",
        }),
        game("y-stair", "Mend the Stair", "stapler-timing", {
          giver: "sade",
          desc: "Put the model stair back, 30 centimeters longer.",
        }),
        talk("y-ask", "Ask About It", "larkin", {
          desc: "Ask Larkin what the napkin promised.",
          mail: mail(KIT, "Ask Larkin", "Larkin has forgotten what they wrote. Ask anyway."),
        }),
        quiz(
          "y-template",
          "Teach the Template",
          [
            [
              "What must every issued sheet now name?",
              ["An approver", "A color", "The client's cousin", "A kitchen", "The weather"],
              "The review agreed an approver.",
            ],
            [
              "What word may only go on a drawing that is not issued?",
              ["Sketch", "Final", "Stair", "Plan", "Draft two"],
              "Sketch means not issued.",
            ],
          ],
          {
            desc: "Teach the junior the new title block.",
            mail: mail(
              PASCAL,
              "Teach the junior",
              "Show them the new block: every issued sheet names an approver. The word sketch goes only on things nobody will build from.",
            ),
          },
        ),
        game("y-draft", "Draft the Rules", "spot-the-typo", {
          desc: "Write the house rules with no slips.",
          mail: mail(AMBROSE, "Rules", "Draft them. Spell kindly."),
        }),
        game("y-memory", "Remember the Meeting", "meeting-memory", {
          desc: "The old client met you once. Remember who they met.",
          mail: mail(
            ODUNSI,
            "They will ask",
            "Our old client will ask after people by name. Refresh your memory.",
          ),
        }),
      ],
      meeting: {
        id: "all-hands-year",
        title: "All Hands",
        from: "larkin",
        room: "commons",
        start: "10:00",
        end: "11:15",
        quizTitle: "All Hands Notes",
        invite: ["All hands, 10:00, Commons", "No slides. We say what we are now."],
        lines: [
          ["Larkin", "We drew one door with two names. We should say if we still mean it."],
          ["Ren", "I would stay, with a named approver."],
          ["Juniper", "I would stay, with one kitchen on Fridays."],
          ["Pascal", "I would stay if decisions take a day, not a month."],
          ["Odunsi", "Our Office Lead has heard all of us. What are we?"],
        ],
        quiz: [
          [
            "On what condition would Pascal stay?",
            [
              "Decisions take a day",
              "A named approver",
              "A loud kitchen",
              "More pay",
              "A new roof",
            ],
            "A day, not a month.",
          ],
          [
            "What did Juniper ask for?",
            ["One kitchen on Fridays", "Two kettles", "A new table", "Quieter lunches", "A garden"],
            "One kitchen on Fridays.",
          ],
        ],
        opinion: [
          "So what is the office now?",
          "One office. We keep it together.",
          "Two studios, one door: good neighbors.",
          "Let us not name it yet.",
        ],
        choiceIds: ["one-office", "neighbors", "undecided"],
        briefing: ["First say back what they asked for.", "Now say it."],
      },
    },
    {
      goals: [
        { kind: "pp", min: 56 },
        { kind: "reputation", min: 40 },
        { kind: "social-low", axis: "power", max: -12 },
        { kind: "social", axis: "vibe", min: 12 },
        { kind: "task", taskId: "y-answer" },
      ],
      pick: 4,
      bonus: 72,
      main: [
        game("y-check", "Last Check", "spot-the-typo", {
          giver: "ren",
          desc: "Read the set once more before it goes.",
          difficulty: "hard",
        }),
        fetch("y-courier", "Courier the Set", "om-shelf", "ambrose", "Drawing set", {
          giver: "ambrose",
          desc: "The bound set is on the Agenda Room shelf. Bring it to Ambrose for the courier.",
        }),
        quiz(
          "y-answer",
          "Answer the Client",
          [
            [
              "The councillor asks why it is late. What is the honest answer?",
              [
                "One word meant two things, and it is fixed",
                "The weather",
                "The client changed the brief",
                "A printer",
                "It is not late",
              ],
              "The delay was the word sketch.",
            ],
            [
              "The councillor asks who approves drawings now.",
              [
                "A named person on every sheet",
                "Whoever is free",
                "Both partners for everything",
                "Nobody",
                "The client",
              ],
              "A named approver on each sheet.",
            ],
          ],
          {
            desc: "Councillor Ashby has sent the questions ahead.",
            mail: mail(
              "Councillor Bee Ashby",
              "Before Friday's call",
              "I will ask two things: why it is late, and who approves your drawings now. Please have plain answers.",
            ),
          },
        ),
      ],
      optional: [
        courier(
          "y-courier-fri",
          "The Last Envelope",
          "ok-shelf-2",
          "larkin",
          "Last envelope",
          AMBROSE,
          "There is one envelope left on the Odunsi kitchen shelf. Larkin signs it before five. Run.",
        ),
        fetch("y-cake", "Cake", "lk-shelf", "juniper", "Cake", {
          giver: "juniper",
          desc: "The cake is on Larkin's kitchen shelf. Carry it level.",
        }),
        fetch("y-set-table", "Set One Table", "ok-shelf", "juniper", "Tablecloth", {
          desc: "Set the long table. The cloth is in Odunsi's kitchen.",
          mail: mail(
            JUNIPER,
            "One table",
            "Fetch the cloth from their kitchen and bring it to me. One table today.",
          ),
        }),
        fetch("y-put-table", "Put It on the Table", "ms-table", "sade", "Mended model", {
          desc: "Get the mended model to Sade for the long table.",
          mail: mail(SADE, "It holds", "Bring the model to me. It goes on the table."),
        }),
        quiz(
          "y-read",
          "Read It Aloud",
          [
            [
              "What did the first napkin promise?",
              [
                "To say when something is unclear",
                "Never to argue",
                "To share the money equally",
                "To build only roofs",
                "To keep two kitchens",
              ],
              "Wynn's note: say when something is unclear.",
            ],
            [
              "Who signed it?",
              ["Both partners", "Wynn", "Only Larkin", "Ambrose", "The client"],
              "Both signed.",
            ],
          ],
          {
            desc: "Read the napkin out at lunch.",
            mail: mail(
              KIT,
              "Read it out",
              "It says: we will say when something is unclear. Both signed. Read it to them.",
            ),
          },
        ),
        game("y-show-partners", "Show the Partners", "spot-the-typo", {
          desc: "A clean set of books, proofread.",
          mail: mail(REN, "The books", "Check the summary before the partners see it."),
        }),
        game("y-review", "Review the Drawing", "spot-the-typo", {
          desc: "Go over the junior's first sheet.",
          mail: mail(PASCAL, "First sheet", "The junior's first sheet. Be kind, be exact."),
        }),
        fetch("y-post", "Post Them", "sideboard", "ambrose", "House rules", {
          desc: "Take the printed house rules from the sideboard to Ambrose.",
          mail: mail(
            AMBROSE,
            "Print's done",
            "The rules are on the sideboard. I will do the pinning.",
          ),
        }),
        fetch("y-plant", "Plant the First", "ms-cabinet", "sade", "Bean seedling", {
          desc: "The first seedling is in the model shop, under the lamp.",
          mail: mail(SADE, "Planting", "Bring the seedling. I will hold the pot."),
        }),
        fetch("y-card", "Send a Card", "gallery-cards", "odunsi", "Thank-you card", {
          desc: "A card for the old client, for Odunsi to sign.",
          mail: mail(ODUNSI, "A card", "A card from the gallery bookcase, please, for me to sign."),
        }),
      ],
      meeting: {
        id: "client-call",
        title: "Client Call",
        from: "pascal",
        room: "commons",
        start: "14:00",
        end: "15:15",
        quizTitle: "Call Notes",
        invite: [
          "Client call, 14:00, Commons",
          "Councillor Ashby on the big speaker. One voice at a time.",
        ],
        lines: [
          ["Councillor Ashby", "Three months. My readers are sitting on crates."],
          ["Pascal", "The set left this morning, with a name on every sheet."],
          ["Councillor Ashby", "Who is in charge over there? I get two emails."],
          ["Odunsi", "You will get one."],
          ["Larkin", "With one very small drawing on it."],
        ],
        quiz: [
          [
            "What are the readers sitting on?",
            ["Crates", "Beanbags", "The floor", "Benches", "Boxes of books"],
            "Crates.",
          ],
          [
            "What did Odunsi promise the councillor?",
            ["One email instead of two", "A discount", "A new roof", "A visit", "A model"],
            "You will get one.",
          ],
        ],
        opinion: [
          "How do you close the call?",
          "Promise a date and name who owns it.",
          "Invite them to lunch at the long table.",
          "Send the schedule in writing tonight.",
        ],
        briefing: ["Before you close, what did they say?", "Close it."],
      },
    },
  ],
};
