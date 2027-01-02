// Scenario 2, "The Borrowed Collection" (medium): five lenders, five delivery hours, forms.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const AMSEL = "Dr. Amsel";
const EIRA = "Eira";
const CELESTE = "Celeste";

export const S2 = {
  id: "borrowed-collection",
  title: "Registrar for the Week",
  episode: "Ep. 2: The Borrowed Collection",
  difficulty: "medium",
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "medium", "medium", "medium"],
  minReputation: 10,
  start: { reputation: 40 },
  intro: {
    background:
      "Five museums are lending their treasures, each with its own delivery hour and its own forms. The case room opens on Friday.",
    level: "The Borrowed Collection: a week of other people's precious things.",
    role: "You are {player}, Registrar for the week: every loan arrives, is checked, is signed and goes where it belongs.",
    goal: "Get every loan in safely and choose what hangs in the middle of the hall. Start at your catalogue desk.",
  },
  locks: [
    {
      connectionId: "f1-door-loading-dock",
      unlocksOnAccept: "b-mail",
      unlocksAt: { day: "mon", at: "11:00" },
    },
  ],
  epics: [
    {
      id: "b-custody",
      name: "Chain of Custody",
      description: "Who had what, and when, with Eira.",
      ending:
        "Every object's journey is on one page, from the lender's door to your case. Eira frames it.",
      tasks: ["b-slips", "b-order", "b-file"],
    },
    {
      id: "b-jealous",
      name: "The Jealous Lender",
      description: "One lender wants the best spot, with Celeste.",
      ending: "The lender goes home happy with a second-best spot that faces the window.",
      tasks: ["b-complaint", "b-spot", "b-move"],
    },
    {
      id: "b-night",
      name: "Night Shift",
      description: "Alarms and windows after closing, with Dov.",
      ending: "Nothing has gone off all night, which Dov says is suspicious and wonderful.",
      tasks: ["b-windows", "b-alarm", "b-log"],
    },
    {
      id: "b-cafe",
      name: "The Cafe",
      description: "Feeding lenders and drivers, with Fitch.",
      ending: "The drivers ask to lend something next year, mostly for the scones.",
      tasks: ["b-chairs", "b-urn", "b-serve"],
    },
  ],
  endings: {
    farewells: {
      "b-lenders": [
        "eira",
        "Five loans in, five receipts signed, and four lenders asking about next year.",
        "I have never had a lender write back for pleasure. Sign here to say you are going home, {first}. That was a joke.",
      ],
      "b-own": [
        "celeste",
        "Three people stopped me on the steps with teapots. Teapots, {first}! That is three new friends of the museum.",
        "I counted in cakes, and it is a very good cake. You started something. Go and rest before the next teapot.",
      ],
      "b-middle": [
        "eira",
        "You were not at the meeting, so the fern was entered as item one. It has a form now.",
        "Nothing was lost, broken or unsigned. From where I sit that is a splendid week. Good night.",
      ],
    },
    promptId: "inspection-opinion",
    headlines: [
      [
        "b-lenders",
        "The Lenders Return",
        "Ashby's silver ship sails in the middle of the hall. The other four lenders write to ask about next year.",
        1,
        1.3,
        "lent",
      ],
      [
        "b-own",
        "A Town's Own Things",
        "The mill lamp stands in the middle. Half the town has an old thing it now wants you to see.",
        1.3,
        1,
        "local",
      ],
      [
        "b-middle",
        "Something in the Middle",
        "You missed the meeting. A potted fern holds the center of the hall, and is admired politely.",
        1,
        1,
      ],
    ],
    high: "Eira lends you the good pen.",
    last: "Five museums' things under one roof, every one of them signed for.",
  },
  days: [
    {
      teaser: "A clock is on its way.",
      goals: [{ kind: "pp", min: 28 }],
      bonus: 40,
      news: [
        [
          EIRA,
          "Five vans, five hours",
          "Ashby: the silver, 9:30. Pennock: the tall clock, 11:00. Calloway: the portrait, 13:00. Lindmere: the urn, 14:00. Thorne: the drum, 15:00. Every loan gets a condition check before it is put away, and two signatures on the condition report.",
        ],
      ],
      main: [
        game("b-mail", "The Loan Mail", "inbox-sort", {
          desc: "Sort the lenders' mail: urgent first.",
          mail: mail(
            EIRA,
            "Loan mail",
            "Two dozen letters from five lenders. Sort what needs an answer today. Then come to the dock.",
          ),
        }),
        fetch("b-van", "Meet the First Van", "crate-a", "eira", "Ashby's silver", {
          desc: "The first van has left the silver in crate A at the dock. Carry it to Eira.",
          mail: mail(
            EIRA,
            "Van one",
            "Ashby is early. The silver is in crate A. Bring it to me so I can sign.",
          ),
        }),
        quiz(
          "b-check",
          "Condition Check",
          [
            [
              "What must a condition report carry?",
              [
                "Two signatures",
                "A photograph of the driver",
                "A price tag",
                "A stamp from the mayor",
                "The driver's shoe size",
              ],
              "Eira's note: two signatures.",
            ],
            [
              "Which lender's loan arrives at 13:00?",
              ["Calloway", "Ashby", "Thorne", "Pennock", "Lindmere"],
              "Calloway, the portrait, 13:00.",
            ],
            [
              "When is Thorne's drum due?",
              ["15:00", "11:00", "14:00", "9:30", "13:00"],
              "Thorne: 15:00.",
            ],
          ],
          {
            giver: "bruno",
            desc: "Bruno checks the silver with you. Questions first.",
          },
        ),
        fetch("b-silver", "Silver to the Case", "dock-shelf", "fitch", "Silver ship", {
          desc: "Take the checked silver ship from the dock shelf to Fitch's case in the great hall.",
          mail: mail(
            "Fitch",
            "Case is ready",
            "Silver ship is checked and on the dock shelf. Case is ready. Walk it over, don't run.",
          ),
        }),
      ],
      optional: [
        game("b-tea", "Tea at the Dock", "coffee-run", {
          desc: "Drivers, five orders, every cup right.",
          mail: mail(
            CELESTE,
            "The drivers!",
            "Darling, the drivers must be fed. Tea and coffee at the dock, and remember who takes what.",
          ),
        }),
        game("b-which", "Which Crate Is Which", "meeting-memory", {
          desc: "Match each crate to its lender's ticket.",
          mail: mail(
            EIRA,
            "Mismatched tickets",
            "The tickets came off three crates. Match them up before the next van.",
          ),
        }),
        fetch("b-slips", "Collect the Slips", "office-shelf", "eira", "Delivery slips", {
          giver: "eira",
          desc: "Last year's delivery slips are in the office bookcase. Bring them to the dock.",
        }),
        game("b-chairs", "Count the Chairs", "spreadsheet-sum", {
          giver: "fitch",
          desc: "Fitch's chair count for the inspectors will not add up.",
        }),
      ],
    },
    {
      teaser: "One form deserves a second look.",
      goals: [
        { kind: "pp", min: 32 },
        { kind: "reputation", min: 49 },
        { kind: "social", axis: "rules", min: 8 },
      ],
      pick: 2,
      bonus: 44,
      news: [
        [
          AMSEL,
          "Seals and light",
          "Every crate has a red wax seal. A broken seal means call the lender before you open it. And nothing lent from Calloway's sees direct sun: the portrait's colors fade.",
        ],
      ],
      main: [
        fetch("b-clock", "Clock to the Clock Room", "crate-b", "dov", "Small carriage clock", {
          giver: "eira",
          desc: "Pennock's small clock is in crate B. Dov will set it in the clock room.",
        }),
        game("b-seals", "Check the Seals", "spot-the-typo", {
          desc: "Read the seal numbers against the list. One is wrong.",
          mail: mail(
            EIRA,
            "Seals",
            "The seal numbers on the form have a mistake somewhere. Find it before I sign.",
          ),
        }),
        game("b-times", "Fit the Van Times", "calendar-tetris", {
          giver: "amsel",
          desc: "Fit five vans into one loading dock without overlaps.",
        }),
        quiz(
          "b-sun",
          "What May Not Get Sun",
          [
            [
              "Which loan must never sit in direct sun?",
              [
                "Calloway's portrait",
                "Ashby's silver",
                "Lindmere's urn",
                "Thorne's drum",
                "Lindmere's urn's lid",
              ],
              "Dr. Amsel: nothing from Calloway's sees direct sun.",
            ],
            [
              "What do you do if a seal is broken?",
              [
                "Call the lender before opening",
                "Open it quietly",
                "Glue the seal",
                "Send it back at once",
                "Wait a week",
              ],
              "Call the lender first.",
            ],
            [
              "What color is a crate's seal?",
              ["Red", "Blue", "Black", "Gold", "Green"],
              "Red wax.",
            ],
          ],
          {
            desc: "Questions on Dr. Amsel's note about seals and light.",
            mail: mail(
              AMSEL,
              "A little test",
              "You have read my note. Prove it before I let you move a painting.",
            ),
          },
        ),
      ],
      optional: [
        talk("b-calm", "Calm the Lender", "amsel", {
          giver: "celeste",
          desc: "Mr. Vickery of Ashby wants the middle spot. Get Dr. Amsel to speak to him.",
        }),
        talk("b-complaint", "Hear the Complaint", "celeste", {
          desc: "Mr. Vickery has a complaint. Tell Celeste about it.",
          mail: mail(
            "Mr. Vickery",
            "Our silver",
            "Ashby's silver is very fine and I do not see it in the middle. I expect to hear from your fundraiser.",
          ),
        }),
      ],
    },
    {
      teaser: "The lender wants a walk round.",
      goals: [
        { kind: "pp", min: 30 },
        { kind: "reputation", min: 50 },
        { kind: "social", axis: "rules", min: 12 },
      ],
      pick: 2,
      bonus: 40,
      news: [
        [
          EIRA,
          "The loan rules, again",
          "Loan rules. One: gloves on for every loan. Two: no flash photography. Three: the case stays at 18 to 20 degrees. Four: every move is written down with the time.",
        ],
      ],
      main: [
        fetch("b-form", "Trace the Form", "office-cabinet", "eira", "Unsigned loan form", {
          desc: "Lindmere's form is missing a signature. Find it in the office cabinet.",
          mail: mail(
            EIRA,
            "A missing signature",
            "Lindmere's form is in the office cabinet, unsigned, somehow. Bring it to me.",
          ),
        }),
        talk("b-who", "Ask Who Signed", "gilly", {
          giver: "dov",
          desc: "Dov thinks Gilly saw someone with a pen. Go and ask Gilly.",
        }),
        quiz(
          "b-rules",
          "Loan Rules",
          [
            [
              "What goes on for every loaned object?",
              ["Gloves", "A ribbon", "A spotlight", "A price tag", "A blanket"],
              "Gloves on for every loan.",
            ],
            [
              "What is the case temperature?",
              [
                "18 to 20 degrees",
                "5 to 8 degrees",
                "25 to 30 degrees",
                "Any, if it is dry",
                "Below freezing",
              ],
              "18 to 20 degrees.",
            ],
            [
              "What is written down with every move?",
              ["The time", "The weather", "The visitor count", "The cafe order", "The price"],
              "Eira's rule four.",
            ],
          ],
          {
            giver: "eira",
            desc: "Eira makes sure the rules are in your head, not only in the file.",
          },
        ),
        fetch("b-rehang", "Rehang Case Four", "hall-cabinet", "fitch", "Case four pieces", {
          giver: "fitch",
          desc: "Case four needs rehanging. Its pieces are in the great hall cabinet.",
        }),
      ],
      optional: [
        game("b-mount", "Polish the Mount", "stapler-timing", {
          desc: "One clean press to seat the mount.",
          mail: mail(
            "Bruno",
            "The mount",
            "The silver mount needs seating: one clean press, not two.",
          ),
        }),
        game("b-insure", "Count the Insurance", "spreadsheet-sum", {
          desc: "Find the figures that add to the insured total.",
          mail: mail(
            CELESTE,
            "Insurance",
            "The insurer's total is odd. Find me the two that make it.",
          ),
        }),
        game("b-order", "Put Them in Order", "sudoku-4x4", {
          desc: "Arrange the custody cards so each sits once in every row and column.",
          mail: mail(
            EIRA,
            "Custody cards",
            "The custody cards are in a jumble. Each once per row, column and block.",
          ),
        }),
        talk("b-windows", "Check the Windows", "dov", {
          desc: "Tell Dov which windows you checked.",
          mail: mail("Dov", "Windows", "Would you walk the windows and tell me? I've got a knee."),
        }),
        fetch("b-urn", "Carry the Urn", "crate-c", "celeste", "Lindmere urn", {
          desc: "Lindmere's urn is due for the cafe display. Carry it from crate C.",
          mail: mail(
            "Fitch",
            "The urn",
            "The urn is in crate C. Celeste wants it in the cafe window for a photo. Gloves.",
          ),
        }),
      ],
    },
    {
      teaser: "One case left to fill.",
      goals: [
        { kind: "pp", min: 34 },
        { kind: "reputation", min: 56 },
        { kind: "social", axis: "rules", min: 14 },
      ],
      pick: 2,
      bonus: 46,
      news: [
        [
          AMSEL,
          "The inspector's points",
          "The lenders' inspector asks three things: where the fire exit is (beside the front desk), how often the cases are checked (twice a day), and who holds the key to the cases (the registrar, this week: you).",
        ],
      ],
      main: [
        talk("b-walk", "Walk the Lender Round", "gilly", {
          giver: "celeste",
          desc: "Mr. Vickery wants a tour. Ask Gilly to show him the sea gallery.",
        }),
        fetch("b-frame", "The Cracked Frame", "workshop-shelf", "amsel", "Mended frame", {
          giver: "bruno",
          desc: "Bruno has mended the portrait frame. Carry it to Dr. Amsel.",
        }),
        quiz(
          "b-inspect",
          "Answer the Inspector",
          [
            [
              "Where is the fire exit?",
              [
                "Beside the front desk",
                "Behind the whale",
                "In the workshop",
                "Through the cafe window",
                "Past the loading dock",
              ],
              "Beside the front desk.",
            ],
            [
              "How often are the cases checked?",
              ["Twice a day", "Once a week", "Every hour", "Once a year", "Twice a year"],
              "Twice a day.",
            ],
            [
              "Who holds the case key this week?",
              ["The registrar", "The night guard", "The cafe", "The lender", "The visitors"],
              "The registrar, you.",
            ],
          ],
          {
            desc: "Answer the inspector's three points.",
            mail: mail(
              "The Inspector",
              "Three questions",
              "Please answer my three questions before the meeting. Your director has the answers.",
            ),
          },
        ),
      ],
      optional: [
        game("b-levels", "Light Levels", "cable-connect", {
          desc: "Rewire the case lamps for low light.",
          mail: mail("Fitch", "Lamps", "Case lamps are too bright. Rewire before the inspection."),
        }),
        game("b-list", "Gilly's List", "meeting-memory", {
          giver: "gilly",
          desc: "Match Gilly's fish notes with their specimens.",
        }),
        quiz(
          "b-spot",
          "Find the Better Spot",
          [
            [
              "Mr. Vickery wants a spot with two things. Which, by his note?",
              [
                "A window and a rope",
                "A lamp and a chair",
                "A plant and a rug",
                "A clock and a mirror",
                "A bell and a bench",
              ],
              "Vickery asked for a window and a rope.",
            ],
            [
              "Which spot has no window, by Celeste's note?",
              [
                "The clock room's inner corner",
                "The cafe",
                "The great hall",
                "The front desk",
                "The whale's side",
              ],
              "Celeste's note: the clock room corner has no window.",
            ],
          ],
          {
            desc: "Find a spot that pleases the lender.",
            mail: mail(
              CELESTE,
              "A better spot",
              "Mr. Vickery will take second place if it has a window and a rope round it. Not the clock room's inner corner: no window there.",
            ),
          },
        ),
        game("b-alarm", "Reset the Alarm", "cable-connect", {
          desc: "The alarm panel tripped. Reconnect it.",
          mail: mail(
            "Dov",
            "The alarm",
            "Panel tripped itself. Join the wires up again before I make the round.",
          ),
        }),
      ],
      meeting: {
        id: "inspection",
        title: "Lenders' Inspection",
        from: "amsel",
        room: "great-hall",
        start: "11:00",
        end: "11:30",
        quizTitle: "What the Inspector Heard",
        invite: [
          "Lenders' inspection, 11:00, Great hall",
          "The five lenders and the inspector. We must also choose what hangs in the center. Come with an opinion.",
        ],
        lines: [
          ["Dr. Amsel", "Five lenders, one inspector, one center of the hall."],
          ["Mr. Vickery", "Ashby's silver ship is the finest thing in the county."],
          ["The Inspector", "My note says it is checked twice a day. Good."],
          ["Gilly", "The mill lamp lit the town's first night shift. It is ours."],
          ["Dr. Amsel", "So: a lent treasure, or a local piece. Registrar?"],
        ],
        quiz: [
          [
            "Which object did Mr. Vickery praise?",
            [
              "The silver ship",
              "The mill lamp",
              "The tall clock",
              "The drum",
              "The carriage clock",
            ],
            "Ashby's silver ship.",
          ],
          [
            "What is the mill lamp known for, by Gilly?",
            [
              "Lighting the first night shift",
              "Sailing round the world",
              "Being made of silver",
              "Arriving at 15:00",
              "Being the oldest drum",
            ],
            "It lit the town's first night shift.",
          ],
        ],
        opinion: [
          "What should hang in the middle of the hall?",
          "Ashby's silver ship, the great loan.",
          "The mill lamp, our town's own.",
          "I'd want a longer think before choosing.",
        ],
        choiceIds: ["lent", "local", "unsure"],
        briefing: ["A quick check that you followed.", "The center of the hall: your say."],
      },
    },
    {
      goals: [
        { kind: "pp", min: 28 },
        { kind: "reputation", min: 58 },
        { kind: "social", axis: "rules", min: 16 },
        { kind: "task", taskId: "b-sign" },
      ],
      pick: 3,
      bonus: 36,
      main: [
        fetch("b-lastcase", "Last Case In", "crate-d", "eira", "Thorne drum", {
          giver: "fitch",
          desc: "Thorne's drum is in crate D. Carry it to Eira for signing.",
        }),
        game("b-proof", "The Catalogue Proof", "spot-the-typo", {
          giver: "amsel",
          desc: "Read the catalogue proof. There is one wrong letter.",
        }),
        talk("b-sign", "Lock and Sign", "eira", {
          desc: "Lock the cases and sign with Eira.",
          mail: mail(
            EIRA,
            "Last signature",
            "Every case locked, every form signed. Come and sign with me and we are done.",
          ),
        }),
      ],
      optional: [
        fetch("b-drivers", "Thank the Drivers", "cafe-counter", "celeste", "Box of scones", {
          giver: "eira",
          desc: "Take scones from the cafe counter to Celeste for the drivers.",
        }),
        fetch("b-file", "File Them", "desk-tray", "eira", "Signed forms", {
          desc: "Take the signed forms from the post tray shelf to Eira.",
          mail: mail(
            EIRA,
            "Filing",
            "The signed forms are on the shelf by your desk. Bring them over for the folder.",
          ),
        }),
        fetch("b-move", "Move the Case", "sea-case", "celeste", "Second case", {
          desc: "Move the small display case from the sea gallery to Celeste's spot.",
          mail: mail(
            CELESTE,
            "Mr. Vickery's spot",
            "Take the small case from the sea gallery and bring it to me. He has a window in mind.",
          ),
        }),
        game("b-log", "Log It", "spot-the-typo", {
          desc: "Proof the night log before it is filed.",
          mail: mail(
            "Dov",
            "The log",
            "I wrote the night log at four in the morning. Check my spelling.",
          ),
        }),
        game("b-serve", "Serve the Lender", "coffee-run", {
          desc: "A last round of cups for the lenders.",
          mail: mail(
            "Fitch",
            "Cups",
            "One more round for the lenders. Get the order right this time.",
          ),
        }),
      ],
    },
  ],
};
