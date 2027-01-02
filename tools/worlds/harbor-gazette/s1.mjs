// Scenario 1, "Stop the Press" (hard): the lead story is rumor and the run is Friday.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";
import { addCouriers } from "./courier.mjs";

const IDA = "Ida Kroll";
const MINA = "Mina";
const OSEI = "Osei";
const HARLAN = "Harlan";
const LIL = "Lil";

export const S1 = {
  id: "stop-the-press",
  title: "Temporary Copy Editor",
  episode: "Ep. 1: Stop the Press",
  difficulty: "hard",
  gameDifficulty: "medium",
  dayDifficulty: ["medium", "medium", "medium", "hard", "hard"],
  objectDifficulty: ["medium", "medium", "medium", "hard", "hard"],
  minReputation: 20,
  start: { reputation: 30 },
  intro: {
    background:
      "The Harbor Gazette is a hundred years old on Friday. The lead story, about the benefactor who once saved it, turns out to be a rumor.",
    level: "Stop the Press: five days in the newsroom.",
    role: "You are {player}, a temporary copy editor.",
    goal: "Find out what is true before the run. Start at the copy desk in the mail room.",
  },
  locks: [{ connectionId: "f1-door-mail", unlocksOnAccept: "a-draft" }],
  epics: [
    {
      id: "city-desk",
      name: "City Desk",
      description: "Sell the Centennial space, with Vance.",
      ending: "The Centennial carried four full pages of ads and one for a fishmonger who paid.",
      tasks: ["a-sell", "a-layout", "a-deliver"],
    },
    {
      id: "morgue",
      name: "The Morgue",
      description: "Put the archive in order, with Osei.",
      ending: "Every card in the morgue points at the right shelf, for a week at least.",
      tasks: ["a-cards", "a-gap", "a-folder"],
    },
    {
      id: "newsstand",
      name: "The Newsstand",
      description: "Keep the regulars, with Lil.",
      ending: "Lil sold out by eight and put your name in the window.",
      tasks: ["a-bundle", "a-regulars", "a-remember"],
    },
    {
      id: "darkroom",
      name: "Darkroom",
      description: "Print what the old plates hold, with Mina.",
      ending: "The harbor photo runs large, with its true date underneath.",
      tasks: ["a-tray", "a-print", "a-caption"],
    },
    {
      id: "night-run",
      name: "Night Run",
      description: "Keep the press turning, with Pressman Joe.",
      ending: "The run started at ten sharp. Joe did not smile, but nearly.",
      tasks: ["a-oil", "a-load", "a-start"],
    },
    {
      id: "tip-line",
      name: "The Tip Line",
      description: "Answer what people send in, with Harlan.",
      ending: "The Tip Line rings twice a day now, mostly with true things.",
      tasks: ["a-letters", "a-fake", "a-report"],
    },
  ],
  endings: {
    farewells: {
      "a-gift": [
        "ida",
        "Tobias Sell. Thirty-one years. Name spelled right.",
        "Best thing this paper has printed since I got here. Don't let it go to your head, {first}. Go home.",
      ],
      "a-question": [
        "mina",
        "Sixteen letters so far. Two of them have a second source.",
        "You printed what we could stand behind and said what we couldn't. I have no correction. Savor that.",
      ],
      "a-yesterday": [
        "joe",
        "Run started on time. Nothing in it anybody will mind. Or keep.",
        "There's other editions, kid. Press'll be here. Wash that ink off.",
      ],
    },
    promptId: "print-or-hold-opinion",
    headlines: [
      [
        "a-gift",
        "The Typesetter's Gift",
        "You printed the whole truth: Tobias Sell, who set every issue for thirty-one years, paid the debts that nearly closed the paper. The town reads it twice.",
        1.5,
        1.8,
        "whole",
      ],
      [
        "a-question",
        "A Question for the Town",
        "You printed only what is proven and asked readers for the rest. Letters are still arriving.",
        1.8,
        1.5,
        "proven",
      ],
      [
        "a-yesterday",
        "Yesterday's News",
        "The paper went out with a safe old story. It was not wrong. It was not much.",
        1,
        1,
      ],
    ],
    high: "Ida has put your name on the masthead, small, under the others.",
    last: "A hundred years, one rumor less.",
  },
  days: [
    {
      teaser: "The newsstand has another date.",
      goals: [{ kind: "pp", min: 17 }],
      bonus: 30,
      meeting: {
        id: "morning",
        title: "Morning conference",
        from: "harlan",
        room: "editor",
        start: "14:00",
        end: "15:00",
        quizTitle: "Conference Notes",
        invite: [
          "Morning conference, 14:00, Editor's office",
          "The publisher would like a word with the desk about the week. Please come.",
        ],
        lines: [
          ["Harlan", "My grandfather used to say the paper was saved by a gentleman."],
          ["Ida", "Then somebody should find the gentleman's name. In print."],
          ["Vance", "I have three advertisers who want him to be a shipping man."],
          ["Mina", "I want two sources for whatever he turns out to be."],
        ],
        quiz: [
          [
            "What did Mina ask for?",
            [
              "Two sources",
              "A photograph",
              "A longer deadline",
              "The ledger only",
              "A bigger desk",
            ],
            "Mina wants two sources for whatever he turns out to be.",
          ],
          [
            "Who wants the benefactor to be a shipping man?",
            ["Vance's advertisers", "Osei", "Lil", "Joe", "Nobody"],
            "Vance has three advertisers who want it.",
          ],
        ],
        opinion: [
          "How should we treat the rumor this week?",
          "Chase it as if it were false.",
          "Follow it and see what it touches.",
          "Ask the oldest people first.",
        ],
        briefing: ["Quick: what did we hear?", "Your view on the rumor."],
      },
      main: [
        quiz(
          "a-draft",
          "Read the Draft",
          [
            [
              "Who does the draft say saved the paper?",
              ["Commodore Vell", "Tobias Sell", "Vance's grandfather", "The Widow Crane", "Nobody"],
              "The draft names a Commodore Vell.",
            ],
            [
              "When does the draft say it happened?",
              ["1926", "1952", "1899", "1967", "Last week"],
              "The draft says 1926.",
            ],
          ],
          {
            desc: "Ida's lead story, as it stands. Read it, then be asked about it.",
            mail: mail(
              IDA,
              "The lead, as it stands",
              "Here is the draft: “In 1926 the Gazette was saved by Commodore Vell, a shipping man who paid every debt and asked for no thanks.”\n\nNobody can tell me who says so. Read it, then answer.",
            ),
          },
        ),
        talk("a-archivist", "Meet the Archivist", "osei", {
          giver: "osei",
          desc: "Osei keeps the morgue on the top floor. Introduce yourself.",
        }),
        fetch("a-clipping", "Fetch the Clipping", "morgue-stacks", "ida", "Old clipping", {
          desc: "Bring the old Harbor Whispers column from the morgue stacks to Ida.",
          mail: mail(
            OSEI,
            "The column",
            "A column called Harbor Whispers mentioned Commodore Vell. It is in the stacks, top floor. Take it to the editor.",
          ),
        }),
        quiz(
          "a-first",
          "Who First Said It",
          [
            [
              "Which column first told the Commodore story?",
              ["Harbor Whispers", "Dear Editor", "The Tide Table", "Lost and Found", "Obituaries"],
              "It was Harbor Whispers.",
            ],
            [
              "Who wrote it, and when?",
              [
                "Dorrie Pane, 1967",
                "Ida Kroll, 1967",
                "Osei, 1926",
                "Vance, 1990",
                "Tobias Sell, 1927",
              ],
              "Dorrie Pane, in 1967, forty years after the event.",
            ],
          ],
          {
            desc: "The clipping names its writer and its year.",
            mail: mail(
              MINA,
              "Before you believe it",
              "The column is “Harbor Whispers” by Dorrie Pane, 1967. That is forty years after 1926. Who told Dorrie? We do not know yet.",
            ),
          },
        ),
      ],
      optional: [
        fetch("a-coffee", "Coffee for Ida", "coffee-cart", "ida", "Cup of black coffee", {
          giver: "ida",
          desc: "Ida's cup is empty. The cart is in the newsroom.",
        }),
        game("a-adcopy", "Check the Ad Copy", "spot-the-typo", {
          desc: "The fishmonger's ad has a slip in it.",
          mail: mail(
            "Vance",
            "Ad proof",
            "Look over the fishmonger's ad before it costs me a fishmonger.",
          ),
        }),
        fetch("a-papers", "Papers to Lil", "bundle-rack", "lil", "Bundle of papers", {
          desc: "Lil is short of copies. Take a bundle from the pressroom to the newsstand.",
          mail: mail(
            LIL,
            "Short this morning",
            "I am ten copies short. There is a bundle on the rack by the press.",
          ),
        }),
        talk("a-sell", "Sell the Space", "vance", {
          giver: "vance",
          desc: "Vance has a corner of the front to sell. Talk it through.",
        }),
        fetch("a-tray", "Fix the Tray", "dark-shelf", "mina", "Developing tray", {
          giver: "mina",
          desc: "The darkroom tray is cracked. Fetch the spare from the darkroom shelf.",
        }),
      ],
    },
    {
      teaser: "Follow the money.",
      goals: [
        { kind: "pp", min: 25 },
        { kind: "reputation", min: 33 },
      ],
      pick: 2,
      bonus: 38,
      meeting: {
        id: "conference",
        title: "Story conference",
        from: "ida",
        room: "editor",
        start: "11:00",
        end: "12:00",
        quizTitle: "Conference Questions",
        invite: [
          "Story conference, 11:00, Editor's office",
          "Everyone with a fact, bring it. Everyone with a guess, bring a chair.",
        ],
        lines: [
          ["Ida", "The column is from 1967. It names no source."],
          ["Osei", "The paper's first issue is dated 1927."],
          ["Mina", "Yet a photo in our own files says 1926."],
          ["Joe", "My master said the old press came in 1926. Old Bess."],
        ],
        quiz: [
          [
            "Which year is on the first issue?",
            ["1927", "1926", "1967", "1925", "1930"],
            "Osei: the first issue is dated 1927.",
          ],
          [
            "What is the old press called?",
            ["Old Bess", "Iron Annie", "The Baron", "Long Tom", "Mabel"],
            "Joe's master called it Old Bess.",
          ],
        ],
        opinion: [
          "What should we do about the two dates?",
          "Print that our own founding date may be wrong.",
          "Find a third dated thing first.",
          "Ask the printer's master's family.",
        ],
        briefing: ["Numbers first.", "Then your view."],
      },
      main: [
        talk("a-stand", "Visit the Newsstand", "lil", {
          giver: "lil",
          desc: "Lil hears everything. Ask what the town says about the benefactor.",
        }),
        quiz(
          "a-dates",
          "Compare Two Dates",
          [
            [
              "What is wrong between the photo and the masthead?",
              [
                "The photo is a year older than the paper says it is",
                "The photo is upside down",
                "The masthead has two dates",
                "Nothing",
                "The photo is in color",
              ],
              "The Gazette's sign is on a 1926 photo, a year before the first issue.",
            ],
            [
              "What would settle it?",
              [
                "Something else that is dated",
                "A vote",
                "Vance's opinion",
                "The column again",
                "A new photo",
              ],
              "Another dated record.",
            ],
          ],
          { giver: "mina", desc: "Mina lays the photo and the first issue side by side." },
        ),
        fetch("a-photo", "Find the Harbor Photo", "map-rack", "mina", "Harbor photograph", {
          desc: "The harbor photo is in the map cupboard, top floor. Bring it to Mina.",
          mail: mail(
            MINA,
            "The harbor photo",
            "Osei filed it with the maps, top floor. I want it on my desk.",
          ),
        }),
        quiz(
          "a-discrepancy",
          "Note the Discrepancy",
          [
            [
              "The photo shows the Gazette sign. What year is on it?",
              ["1926", "1927", "1936", "1967", "1962"],
              "The photo is dated 1926.",
            ],
            [
              "Why does it matter?",
              [
                "The paper existed before it says it did",
                "The sign was misspelled",
                "It proves the Commodore",
                "It is not the harbor",
                "It does not",
              ],
              "A sign in 1926 means the paper existed before 1927.",
            ],
          ],
          {
            desc: "Write down what does not add up.",
            mail: mail(
              IDA,
              "Write it down",
              "Put the discrepancy on one card. If you cannot say it in two lines, you do not have it yet.",
            ),
          },
        ),
      ],
      optional: [
        game("a-proof2", "Proof Page Two", "spot-the-typo", {
          desc: "Page two is full of tides and typos.",
          mail: mail(MINA, "Page two", "Page two. There is a slip. There is always a slip."),
        }),
        game("a-cards", "File the Cards", "inbox-sort", {
          giver: "osei",
          desc: "Osei's cards are out of order.",
        }),
        game("a-oil", "Oil the Press", "copier-jam", {
          giver: "joe",
          desc: "Old Bess squeals. Clear her and oil her with Joe.",
        }),
      ],
    },
    {
      teaser: "One person still needs convincing.",
      goals: [
        { kind: "pp", min: 16 },
        { kind: "reputation", min: 35 },
        { kind: "social", axis: "skill", min: 8 },
        { kind: "social-low", axis: "rules", max: -8 },
      ],
      pick: 3,
      bonus: 36,
      meeting: {
        id: "budget",
        title: "Page budget",
        from: "mina",
        room: "proof",
        start: "14:00",
        end: "15:00",
        quizTitle: "Page Budget Notes",
        invite: [
          "Page budget, 14:00, Proof Room",
          "Who gets how many columns. Bring your facts, not your adjectives.",
        ],
        lines: [
          ["Mina", "The benefactor gets two columns if proven, one if not."],
          ["Vance", "Then I get the other one."],
          ["Ida", "The ledger should say who paid the debts."],
          ["Osei", "It is in the ledger I have not opened since 1926 was last discussed."],
        ],
        quiz: [
          [
            "How many columns does a proven benefactor get?",
            ["Two", "One", "Four", "None", "Six"],
            "Two if proven, one if not.",
          ],
          [
            "What should say who paid the debts?",
            ["The ledger", "The column", "The photo", "The stand", "The masthead"],
            "Ida: the ledger.",
          ],
        ],
        opinion: [
          "Where should the unproven part go?",
          "Off the front, until we know.",
          "Beside it, marked as unproven.",
          "At the end of the story.",
        ],
        briefing: ["The budget, then.", "Where the rumor goes."],
      },
      main: [
        fetch("a-ledger", "Pull the Ledger", "morgue-shelf", "osei", "1926 ledger", {
          giver: "osei",
          desc: "Bring Osei the 1926 ledger from the morgue shelf.",
        }),
        quiz(
          "a-paid",
          "What T.S. Paid",
          [
            [
              "How much does the ledger say T.S. paid?",
              ["412 dollars", "41 dollars", "4,120 dollars", "400 pounds", "Nothing"],
              "14 March 1926: T.S., 412 dollars, debt cleared.",
            ],
            [
              "On what date?",
              ["14 March 1926", "1 January 1927", "14 May 1967", "3 April 1925", "Never dated"],
              "The entry is dated 14 March 1926.",
            ],
            [
              "And what else is in that entry?",
              ["Lunch, paid", "A boat", "A raise", "A ticket to sea", "A bill for ink"],
              "“T.S., lunch, paid”: the paper bought T.S. lunch.",
            ],
          ],
          {
            desc: "Read the entry and remember it.",
            mail: mail(
              OSEI,
              "The entry",
              "14 March 1926. “T.S., 412 dollars. Debt cleared. Lunch, paid.” No mention of any Commodore anywhere in that year.",
            ),
          },
        ),
        talk("a-printer", "Ask the Printer", "joe", {
          giver: "joe",
          desc: "Joe's master printed here in 1926. Ask who T.S. might be.",
        }),
        fetch("a-develop", "Develop the Print", "dark-shelf", "mina", "Developed print", {
          desc: "A print is drying in the darkroom. Take it to Mina when it is ready.",
          mail: mail(
            MINA,
            "In the darkroom",
            "There is a print of the masthead door from the same roll as the harbor photo. Bring it.",
          ),
        }),
      ],
      optional: [
        talk("a-corner", "The Ad Corner", "vance", {
          giver: "vance",
          desc: "Vance wants to talk about the corner again.",
        }),
        game("a-faces", "Recall the Faces", "meeting-memory", {
          desc: "Match the old staff photos.",
          mail: mail(
            OSEI,
            "Staff photos",
            "Who is who in the 1927 staff photo? Match them while you still can.",
          ),
        }),
        game("a-layout", "Fit the Layout", "calendar-tetris", {
          desc: "Fit the columns so that nothing overlaps.",
          mail: mail("Vance", "Layout", "The city page will not fit. Make it fit."),
        }),
        fetch("a-bundle", "Carry the Bundle", "plate-rack", "lil", "Bundle of extras", {
          giver: "lil",
          desc: "Lil wants the extras from the pressroom rack.",
        }),
        quiz(
          "a-print",
          "Read the Print",
          [
            [
              "What does the print show on the door?",
              [
                "Gazette, set by T. Sell",
                "Commodore Vell",
                "Closed for repairs",
                "Vance & Son",
                "Fish",
              ],
              "The door reads “Gazette” with a small card: set by T. Sell.",
            ],
          ],
          {
            desc: "Look closely at the small card on the door.",
            mail: mail(
              MINA,
              "The card on the door",
              "In the print, a card on the door reads: “The Gazette. Set by T. Sell.” Tell me what you see.",
            ),
          },
        ),
        game("a-letters", "Sort the Letters", "inbox-sort", {
          giver: "harlan",
          desc: "Readers wrote in about the benefactor. Sort the letters.",
        }),
      ],
    },
    {
      teaser: "The front page waits for you.",
      goals: [
        { kind: "pp", min: 25 },
        { kind: "reputation", min: 42 },
        { kind: "social", axis: "skill", min: 12 },
        { kind: "social-low", axis: "rules", max: -12 },
      ],
      pick: 3,
      bonus: 40,
      meeting: {
        id: "print-or-hold",
        title: "Print or hold",
        from: "harlan",
        room: "editor",
        start: "14:30",
        end: "15:30",
        quizTitle: "What the Widow Holds",
        invite: [
          "Print or hold, 14:30, Editor's office",
          "We decide tomorrow's front this afternoon. Come with what you can prove.",
        ],
        choiceIds: ["whole", "proven", "hold"],
        lines: [
          ["Harlan", "My family has said Commodore for three generations."],
          ["Widow Crane", "Your family said it because the man asked them not to say his name."],
          ["Mina", "We have the ledger, the door card and a letter."],
          ["Ida", "Then we decide how much of it to print."],
        ],
        quiz: [
          [
            "Why did the family say Commodore?",
            [
              "The real man asked not to be named",
              "They liked ships",
              "The column made them",
              "To sell ads",
              "They forgot",
            ],
            "The Widow Crane: the man asked them not to say his name.",
          ],
          [
            "What three things do we have?",
            [
              "Ledger, door card and letter",
              "Photo, map and hat",
              "Column, rumor and guess",
              "Ledger, ticket and song",
              "Nothing",
            ],
            "Mina listed them.",
          ],
        ],
        opinion: [
          "How do we print what we know?",
          "The whole truth, name and all.",
          "Only what is proven, and ask the town.",
          "Hold it for another week.",
        ],
        briefing: ["First, were you listening?", "Now say how we print it."],
      },
      main: [
        talk("a-trust", "Win Her Trust", "widow", {
          giver: "widow",
          desc: "The Widow Crane sits in the back booth. She only talks to people who listen.",
        }),
        fetch("a-letter", "Carry Her Letter", "booth-shelf", "ida", "Old letter", {
          desc: "Take the widow's letter from the booth shelf to Ida.",
          mail: mail(
            IDA,
            "Her letter",
            "She has left the letter on the shelf in her booth. Bring it to me, carefully.",
          ),
        }),
        quiz(
          "a-test",
          "Test Her Story",
          [
            [
              "What did Tobias Sell write in the letter?",
              [
                "Do not print my name while I set the type",
                "Pay me back in May",
                "I am the Commodore",
                "Burn this",
                "I am leaving the sea",
              ],
              "He asked not to be named while he set the type.",
            ],
            [
              "Who was Tobias Sell to the widow's family?",
              [
                "The father of the widow's mother-in-law",
                "A customer",
                "A ship's cook",
                "A rival",
                "A stranger",
              ],
              "Her mother-in-law was Sell's daughter.",
            ],
          ],
          { giver: "mina", desc: "Check the letter against the dates with Mina." },
        ),
        quiz(
          "a-week",
          "Quiz on the Week",
          [
            [
              "How much did T.S. pay?",
              ["412 dollars", "214 dollars", "1,926 dollars", "Ten dollars", "Nothing"],
              "412 dollars, 14 March 1926.",
            ],
            [
              "Who wrote Harbor Whispers?",
              ["Dorrie Pane", "Lil", "Harlan", "Osei", "Joe"],
              "Dorrie Pane, 1967.",
            ],
            [
              "What date is on the harbor photo?",
              ["1926", "1967", "1927", "1906", "2000"],
              "1926.",
            ],
          ],
          {
            desc: "Before you vote, check your own memory.",
            mail: mail(
              IDA,
              "Check yourself",
              "A copy editor who cannot keep the facts straight at four o'clock will not keep them straight at ten.",
            ),
          },
        ),
      ],
      optional: [
        game("a-headline", "Set the Headline", "sudoku-4x4", {
          desc: "Set the type for the headline.",
          mail: mail("Pressman Joe", "Headline", "Every letter in its box. No two twice."),
        }),
        quiz(
          "a-gap",
          "Find the Gap",
          [
            [
              "Which year is missing from the morgue index?",
              ["1926", "1927", "1967", "1950", "1984"],
              "The index skips 1926, which is why nobody checked.",
            ],
          ],
          { giver: "osei", desc: "The index has a gap. Where?" },
        ),
        talk("a-regulars", "Ask the Regulars", "lil", {
          giver: "lil",
          desc: "Ask Lil's regulars what they heard at home.",
        }),
        fetch("a-load", "Load the Paper", "ink-shelf", "joe", "Roll of newsprint", {
          giver: "joe",
          desc: "Fetch a roll from the pressroom shelf for Joe.",
        }),
        game("a-fake", "Spot the Fake", "spot-the-typo", {
          desc: "A tip arrived with a forged cutting.",
          mail: mail(
            HARLAN,
            "A tip",
            "Someone sent a cutting that says the Commodore owned a railway. Look closely.",
          ),
        }),
      ],
    },
    {
      goals: [
        { kind: "pp", min: 29 },
        { kind: "reputation", min: 46 },
        { kind: "social", axis: "skill", min: 16 },
        { kind: "social-low", axis: "rules", max: -16 },
        { kind: "task", taskId: "a-answer" },
      ],
      pick: 4,
      bonus: 46,
      meeting: {
        id: "last-call",
        title: "Last call",
        from: "ida",
        room: "pressroom",
        start: "14:00",
        end: "15:00",
        quizTitle: "Last Call Notes",
        invite: [
          "Last call, 14:00, Pressroom",
          "Last chance to change a word. After this it is ink.",
        ],
        lines: [
          ["Ida", "Every fact on the front has a source. Read me one."],
          ["Joe", "Plates at four. Run at ten."],
          ["Osei", "Tobias Sell set type here for thirty-one years."],
          ["Lil", "I will want two hundred."],
        ],
        quiz: [
          [
            "How long did Tobias Sell set type here?",
            ["Thirty-one years", "Three years", "Sixty years", "One week", "Ten years"],
            "Osei: thirty-one years.",
          ],
          [
            "How many copies does Lil want?",
            ["Two hundred", "Twenty", "Two thousand", "Ten", "One"],
            "Two hundred.",
          ],
        ],
        opinion: [
          "What should the last line of the story say?",
          "Thank you, Mr. Sell.",
          "Readers who know more, write to us.",
          "A hundred years, and still asking.",
        ],
        briefing: ["One last question.", "The last line."],
      },
      main: [
        quiz(
          "a-facts",
          "Final Facts",
          [
            [
              "Which of these is wrong?",
              [
                "The Commodore owned the paper in 1927",
                "Sell set type for thirty-one years",
                "The first issue is dated 1927",
                "The column was printed in 1967",
                "The debt was cleared in March 1926",
              ],
              "Nothing shows a Commodore owned anything.",
            ],
            [
              "Who asked not to be named?",
              ["Tobias Sell", "Dorrie Pane", "Commodore Vell", "Harlan", "Lil"],
              "Sell's letter.",
            ],
          ],
          { giver: "mina", desc: "Mina reads the front back to you one fact at a time." },
        ),
        game("a-proof", "Proof the Front", "spot-the-typo", {
          desc: "The front page, once more, out loud.",
          mail: mail(IDA, "Proof the front", "The front page. Read it as though you hate it."),
        }),
        fetch("a-plate", "Carry the Plate", "proof-shelf", "joe", "Printing plate", {
          giver: "joe",
          desc: "The plate is waiting in the proof room. Take it down to Joe.",
        }),
        quiz(
          "a-answer",
          "Answer the Publisher",
          [
            [
              "Harlan asks who paid the debts. What do you say?",
              [
                "Tobias Sell, and here is the ledger",
                "Commodore Vell",
                "Nobody knows",
                "Your grandfather",
                "The town",
              ],
              "The ledger entry of March 1926.",
            ],
            [
              "He asks who first said Commodore.",
              [
                "Dorrie Pane, in 1967",
                "Sell himself",
                "Lil's mother",
                "A sailor",
                "Your grandfather in 1926",
              ],
              "Harbor Whispers, 1967.",
            ],
          ],
          {
            desc: "Harlan wants it straight.",
            mail: mail(
              HARLAN,
              "Before it prints",
              "Come and tell me in one breath who paid and who said otherwise. Or answer this.",
            ),
          },
        ),
      ],
      optional: [
        talk("a-celebrate", "Cut the Cake", "widow", {
          giver: "widow",
          desc: "The widow has made a cake. Sit down.",
        }),
        fetch("a-deliver", "Run the Proof Over", "layout-shelf", "vance", "Proof sheet", {
          giver: "vance",
          desc: "Vance wants the ad proof from the layout shelf.",
        }),
        fetch("a-folder", "Return the Folder", "card-cabinet", "osei", "Archive folder", {
          giver: "osei",
          desc: "Return the folder to Osei with the cards.",
        }),
        game("a-remember", "Remember Them", "meeting-memory", {
          giver: "lil",
          desc: "Match the regulars to what they bought.",
        }),
        game("a-caption", "Caption It", "spot-the-typo", {
          desc: "The harbor photo needs a caption without a slip.",
          mail: mail(
            MINA,
            "Caption",
            "The caption for the harbor photo. Date and place, no adjectives.",
          ),
        }),
        game("a-start", "Start the Run", "stapler-timing", {
          desc: "One clean pull starts the press.",
          mail: mail("Pressman Joe", "The run", "When I say, pull. Not before."),
        }),
        talk("a-report", "Report It", "harlan", {
          giver: "harlan",
          desc: "Tell Harlan how the tip line did this week.",
        }),
      ],
    },
  ],
};

// Each courier: day, pickup, person, item, sender, message.
addCouriers(S1, "a", [
  [
    "publisher-safe",
    "joe",
    "Sealed envelope",
    HARLAN,
    "Joe needs this envelope from my safe before the courier leaves at five.",
  ],
  [
    "morgue-stacks",
    "joe",
    "Old front page",
    OSEI,
    "Joe wants the 1927 front page from the stacks. The courier leaves at five.",
  ],
  [
    "publisher-safe",
    "mina",
    "Signed receipt",
    MINA,
    "The receipt is in the publisher's safe. I send it at five.",
  ],
  [
    "morgue-stacks",
    "vance",
    "Old ad plate",
    "Vance",
    "My buyer collects at five. The plate is in the morgue stacks.",
  ],
  [
    "publisher-safe",
    "ida",
    "Sealed copy",
    IDA,
    "The sealed copy is in the safe. It goes out at five.",
  ],
]);
