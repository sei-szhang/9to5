// Scenario 2, "Extra! Extra!" (extreme): a blog disputes the edition; every claim needs a second
// source by Friday.
import { addCouriers } from "./courier.mjs";
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const IDA = "Ida Kroll";
const MINA = "Mina";
const OSEI = "Osei";
const HARLAN = "Harlan";

export const S2 = {
  id: "extra-extra",
  title: "Lead Reporter",
  episode: "Ep. 2: Extra! Extra!",
  difficulty: "extreme",
  networkStep: 11,
  gameDifficulty: "extreme",
  objectDifficulty: ["hard", "hard", "hard", "hard", "hard"],
  minReputation: 22,
  start: { reputation: 27 },
  intro: {
    background:
      "The Tidewire, a blog run from somebody's spare room, says your Centennial Edition is invented. Three claims: the deed, the photo and the man.",
    level: "Extra! Extra!: five hard days.",
    role: "You are {player}, now lead reporter.",
    goal: "Give every claim a second source by Friday.",
  },
  locks: [{ connectionId: "f1-door-mail", unlocksOnAccept: "b-blog" }],
  epics: [
    {
      id: "blogger",
      name: "The Blogger",
      description: "Who writes the Tidewire, with Lil.",
      ending: "The Tidewire's author came in for tea and left a subscriber.",
      tasks: ["b-buys", "b-handle", "b-invite"],
    },
    {
      id: "old-debts",
      name: "Old Debts",
      description: "What is owed and to whom, with Harlan.",
      ending: "Harlan paid off a lunch from 1926, with interest.",
      tasks: ["b-note", "b-total", "b-settle"],
    },
    {
      id: "glass-plates",
      name: "Glass Plates",
      description: "Date the negatives, with Osei.",
      ending: "Every glass plate has a date and a sleeve.",
      tasks: ["b-crate", "b-plates", "b-date"],
    },
    {
      id: "advertiser",
      name: "The Advertiser",
      description: "Keep the sponsors calm, with Vance.",
      ending: "Vance's sponsors stayed, and one doubled.",
      tasks: ["b-threat", "b-rework", "b-account"],
    },
    {
      id: "second-sight",
      name: "Second Sight",
      description: "Check what you already know, with Mina.",
      ending: "Mina now asks for a third source, for fun.",
      tasks: ["b-quote", "b-hands", "b-signoff"],
    },
    {
      id: "ink",
      name: "Ink",
      description: "Keep the press fed, with Pressman Joe.",
      ending: "The ink came out black, not brown, for once.",
      tasks: ["b-ink", "b-folder", "b-pull"],
    },
    {
      id: "booth-talk",
      name: "Booth Talk",
      description: "Keep the widow's trust, with The Widow Crane.",
      ending: "The widow lent the family album, and will want it back.",
      tasks: ["b-flowers", "b-listen", "b-memory"],
    },
  ],
  endings: {
    farewells: {
      "b-proof": [
        "mina",
        "The Tidewire wrote two words. All right. I have checked, and they did write them.",
        "Every source, down to the plate number. I would work a hard week with you again, {first}.",
      ],
      "b-correct": [
        "lil",
        "Sold out by ten, pet. They liked that you said you got a date wrong.",
        "Folk trust a paper that owns up. I heard it from all my regulars. Off you pop.",
      ],
      "b-point": [
        "ida",
        "They had one thing right. We were late saying so.",
        "I've been late on worse. Learn it, file it, come back. Good night, reporter.",
      ],
    },
    promptId: "b-stand-opinion",
    headlines: [
      [
        "b-proof",
        "Proof on Page One",
        "You printed every source, down to the plate number. The Tidewire wrote one line: all right then.",
        2,
        2,
        "all",
      ],
      [
        "b-correct",
        "Quiet Correction",
        "You said the loan was dated a month early in your first story, and nothing else was wrong. Readers liked you for it.",
        1.5,
        1.5,
        "concede",
      ],
      [
        "b-point",
        "They Had a Point",
        "You did not answer in time. The blog had one thing right and said so for a week.",
        1,
        1,
      ],
    ],
    high: "Osei filed your reply under its own tab.",
    last: "Three claims, three answers.",
  },
  days: [
    {
      teaser: "An old deed might settle something.",
      goals: [{ kind: "pp", min: 34 }],
      bonus: 43,
      meeting: {
        id: "emergency",
        title: "Emergency meeting",
        from: "harlan",
        room: "editor",
        start: "14:00",
        end: "15:45",
        quizTitle: "Emergency Notes",
        invite: [
          "Emergency meeting, 14:00, Editor's office",
          "A blog is calling us liars. Please attend. Please do not post anything first.",
        ],
        lines: [
          ["Harlan", "A man on the internet says our grandfathers lied."],
          ["Ida", "Three claims: the deed, the photo, the man."],
          ["Mina", "Three answers, each with two sources."],
          ["Vance", "Can we have one answer by lunch? My sponsors are reading."],
        ],
        quiz: [
          [
            "Which three things does the blog attack?",
            [
              "The deed, the photo and the man",
              "The ink, the paper and the press",
              "The ads, the price and the stand",
              "The roof, the stair and the door",
              "Nothing",
            ],
            "Ida: the deed, the photo, the man.",
          ],
          [
            "How many sources does each need?",
            ["Two", "One", "Five", "None", "A dozen"],
            "Mina: each with two.",
          ],
        ],
        opinion: [
          "What do we say first?",
          "Nothing until we can prove it.",
          "That we are checking, and when.",
          "That the blog is wrong.",
        ],
        briefing: ["First, the claims.", "Now our first words."],
      },
      main: [
        quiz(
          "b-blog",
          "Read the Blog",
          [
            [
              "What does the Tidewire say about Sell?",
              [
                "He had no children",
                "He owned a ship",
                "He wrote the column",
                "He was rich",
                "He never paid rent",
              ],
              "The blog says he had no children.",
            ],
            [
              "And about the loan?",
              [
                "It was a sale, not a loan",
                "It was never made",
                "It was in pounds",
                "It was a gift of fish",
                "It was double",
              ],
              "The blog swapped “lent” for “sold”.",
            ],
          ],
          {
            desc: "The blog, printed out. Read the claims before you answer.",
            mail: mail(
              IDA,
              "The Tidewire",
              "Today it says: the deed is forged, the harbor photo is doctored, and Tobias Sell had no children, so the widow is lying. It also says he “sold” the press to the paper. We wrote “lent”.",
            ),
          },
        ),
        quiz(
          "b-claims",
          "List Every Claim",
          [
            [
              "How many main claims are there?",
              ["Three", "One", "Two", "Six", "Ten"],
              "Deed, photo, man.",
            ],
            [
              "Which word did the blog change?",
              [
                "Lent became sold",
                "Paid became lost",
                "Set became stole",
                "Paper became boat",
                "Friday became Monday",
              ],
              "Lent, sold.",
            ],
          ],
          { giver: "mina", desc: "Mina wants each claim on its own line." },
        ),
        talk("b-warn", "Warn the Editor", "ida", {
          giver: "ida",
          desc: "Ida should hear the worst of it from you, not from a reader.",
        }),
        fetch("b-originals", "Fetch the Originals", "publisher-safe", "ida", "Sealed originals", {
          desc: "The original ledger pages are in the publisher's safe. Bring them to Ida.",
          mail: mail(
            HARLAN,
            "Originals",
            "The originals are in my safe on the top floor. Bring them to the editor. Do not fold them.",
          ),
        }),
      ],
      optional: [
        fetch("b-tea", "Tea", "booth-shelf", "widow", "Pot of tea", {
          desc: "The widow's kettle is on the booth shelf.",
          mail: mail(
            IDA,
            "Keep her warm",
            "Take the widow some tea. She is nervous about the blog.",
          ),
        }),
        game("b-captions", "Check Captions", "spot-the-typo", {
          desc: "Old captions, checked again.",
          mail: mail(
            MINA,
            "Captions",
            "If the blog is checking, so are we. Start with the captions.",
          ),
        }),
        talk("b-buys", "Learn Who Buys", "lil", {
          giver: "lil",
          desc: "Lil knows who buys the Gazette and who reads the blog.",
        }),
        talk("b-threat", "Hear the Threat", "vance", {
          giver: "vance",
          desc: "Vance has a sponsor on the telephone.",
        }),
        fetch("b-flowers", "Bring the Flowers", "bundle-rack", "widow", "Bunch of flowers", {
          giver: "widow",
          desc: "Somebody left flowers by the press for the widow.",
        }),
      ],
    },
    {
      teaser: "Dates to chase, photos to check.",
      goals: [
        { kind: "pp", min: 40 },
        { kind: "reputation", min: 37 },
        { kind: "social", axis: "skill", min: 12 },
        { kind: "social", axis: "power", min: 12 },
      ],
      pick: 3,
      bonus: 49,
      meeting: {
        id: "war-room",
        title: "War room",
        from: "ida",
        room: "editor",
        start: "11:00",
        end: "12:45",
        quizTitle: "War Room Notes",
        invite: ["War room, 11:00, Editor's office", "Deed first. Bring what you found."],
        lines: [
          ["Ida", "The deed is claim one."],
          ["Osei", "It is signed on 9 May 1926, by T. Sell as guarantor."],
          ["Lil", "And witnessed by my great aunt, Nan Ferrell. She sold papers on the pier."],
          ["Mina", "So we have a signature and a witness. That is two."],
        ],
        quiz: [
          [
            "When was the deed signed?",
            ["9 May 1926", "9 March 1927", "1 April 1925", "5 May 1967", "14 June 1931"],
            "9 May 1926.",
          ],
          [
            "Who witnessed it?",
            [
              "Nan Ferrell, Lil's great aunt",
              "Dorrie Pane",
              "Commodore Vell",
              "Vance",
              "Harlan's grandfather",
            ],
            "Nan Ferrell.",
          ],
        ],
        opinion: [
          "How do we show the deed?",
          "Print it full size.",
          "Print it with the witness named.",
          "Lock it away until Friday.",
        ],
        briefing: ["Dates and names.", "Then how we show them."],
      },
      main: [
        fetch("b-deed", "Find the Deed", "morgue-shelf", "osei", "Deed box", {
          giver: "osei",
          desc: "The deed box is on the morgue shelf.",
        }),
        quiz(
          "b-read",
          "Read the Deed",
          [
            [
              "In what capacity did T. Sell sign?",
              ["As guarantor", "As owner", "As buyer", "As a witness", "As a clerk"],
              "He guaranteed the loan.",
            ],
            [
              "What date is on it?",
              ["9 May 1926", "9 May 1927", "2 October 1926", "14 March 1926", "1 June 1931"],
              "9 May 1926.",
            ],
          ],
          {
            desc: "Read the deed closely.",
            mail: mail(
              OSEI,
              "The deed",
              "Signed 9 May 1926. T. Sell, guarantor. Witness: Nan Ferrell. The press was to be lent to the paper, not sold.",
            ),
          },
        ),
        talk("b-lil", "Ask Lil Again", "lil", {
          giver: "lil",
          desc: "Lil thinks her family kept something from Nan.",
        }),
        quiz(
          "b-cross",
          "Cross-check",
          [
            [
              "Which two records agree the loan was in 1926?",
              [
                "The ledger and the deed",
                "The column and the blog",
                "The ads and the ledger",
                "The masthead and the blog",
                "None",
              ],
              "Ledger in March, deed in May.",
            ],
            [
              "Was the press sold or lent?",
              ["Lent", "Sold", "Given to a museum", "Lost", "Borrowed by the blog"],
              "The deed says lent.",
            ],
          ],
          {
            desc: "Set the ledger against the deed.",
            mail: mail(
              MINA,
              "Cross-check",
              "Ledger in one hand, deed in the other. Where do they agree?",
            ),
          },
        ),
      ],
      optional: [
        talk("b-calm", "Calm Vance", "vance", {
          giver: "vance",
          desc: "Vance's sponsor has phoned again.",
        }),
        fetch("b-note", "Find the Note", "ad-file", "harlan", "Old promissory note", {
          giver: "harlan",
          desc: "An old note may sit in the advertising files.",
        }),
        quiz(
          "b-quote",
          "Test a Quote",
          [
            [
              "Which quote came from the deed?",
              [
                "“lent to the Gazette”",
                "“sold to the Gazette”",
                "“given away”",
                "“lost at sea”",
                "“burned”",
              ],
              "The deed's word is lent.",
            ],
          ],
          {
            desc: "Test one quote against the paper itself.",
            mail: mail(
              MINA,
              "One quote",
              "The blog quotes our deed with a word changed. Find the real one.",
            ),
          },
        ),
      ],
    },
    {
      teaser: "Back to the widow's kitchen table.",
      goals: [
        { kind: "pp", min: 50 },
        { kind: "reputation", min: 38 },
        { kind: "social", axis: "skill", min: 13 },
        { kind: "social", axis: "power", min: 13 },
      ],
      pick: 3,
      bonus: 59,
      meeting: {
        id: "legal",
        title: "Legal check",
        from: "harlan",
        room: "publisher",
        start: "14:00",
        end: "15:45",
        quizTitle: "Legal Notes",
        invite: [
          "Legal check, 14:00, Publisher's room",
          "Before we print a name we meet the lawyer's opinion, read by me.",
        ],
        lines: [
          ["Harlan", "The lawyer says print dates you can prove."],
          ["Osei", "The harbor photo is glass plate number 117."],
          ["Mina", "Taken 2 October 1926 by Aldous Bree."],
          ["Joe", "My master said the press came that autumn. Same week."],
        ],
        quiz: [
          [
            "Which plate number is the harbor photo?",
            ["117", "711", "17", "1967", "400"],
            "Osei: plate 117.",
          ],
          [
            "Who took it, and when?",
            [
              "Aldous Bree, 2 October 1926",
              "Dorrie Pane, 1967",
              "Nan Ferrell, 9 May 1926",
              "Sell, 1927",
              "Unknown",
            ],
            "Bree, 2 October 1926.",
          ],
        ],
        opinion: [
          "How do we answer the photo claim?",
          "Print the plate number and the photographer.",
          "Print the plate beside the print.",
          "Say nothing about photos.",
        ],
        briefing: ["Numbers.", "Then the answer."],
      },
      main: [
        quiz(
          "b-dates",
          "Chase the Dates",
          [
            [
              "When was the photo taken?",
              ["2 October 1926", "9 May 1926", "14 March 1926", "2 October 1927", "1967"],
              "2 October 1926.",
            ],
            [
              "Why does the blog think it is doctored?",
              [
                "The sign was older than the first issue",
                "It is in color",
                "It shows a plane",
                "It has no sky",
                "Nobody knows",
              ],
              "A sign before the first issue looked wrong to them.",
            ],
          ],
          { giver: "osei", desc: "Osei has the plate index open." },
        ),
        fetch("b-photo", "Fetch the Photo", "map-rack", "mina", "Glass plate print", {
          desc: "The print from plate 117 is with the maps.",
          mail: mail(
            MINA,
            "Plate 117",
            "Bring me the print from plate 117. It is in the map cupboard.",
          ),
        }),
        talk("b-memory-joe", "The Printer's Memory", "joe", {
          giver: "joe",
          desc: "Joe remembers what his master said about that autumn.",
        }),
        game("b-doctored", "Spot the Doctored Line", "spot-the-typo", {
          desc: "One line of the blog's copy of our text is not ours.",
          mail: mail(MINA, "Doctored", "Find the word that was changed."),
        }),
      ],
      optional: [
        game("b-sheets", "Contact Sheets", "meeting-memory", {
          giver: "mina",
          desc: "Mina's contact sheets, matched by face.",
        }),
        quiz(
          "b-handle",
          "Find the Handle",
          [
            [
              "What is the blog's name?",
              [
                "The Tidewire",
                "The Harbor Gazette",
                "The Pier Post",
                "Harbor Whispers",
                "The Salt Line",
              ],
              "The Tidewire.",
            ],
          ],
          { giver: "lil", desc: "Lil has heard who signs as the Tidewire." },
        ),
        fetch("b-crate", "Lift the Crate", "roof-crate", "osei", "Crate of plates", {
          desc: "A crate of glass plates sits by the roof door.",
          mail: mail(
            OSEI,
            "Glass",
            "There is a crate of plates up by the roof door. Carry it level.",
          ),
        }),
        game("b-rework", "Rework the Page", "calendar-tetris", {
          giver: "vance",
          desc: "Make room for a sponsor without losing a claim.",
        }),
        fetch("b-ink", "Mix the Ink", "ink-shelf", "joe", "Tin of black ink", {
          desc: "Joe needs black from the pressroom shelf.",
          mail: mail("Pressman Joe", "Ink", "Black ink. Pressroom shelf. Not the brown."),
        }),
        talk("b-listen", "Listen", "widow", {
          giver: "widow",
          desc: "The widow wants to talk about her grandfather.",
        }),
      ],
    },
    {
      teaser: "The reply goes to press.",
      goals: [
        { kind: "pp", min: 54 },
        { kind: "reputation", min: 42 },
        { kind: "social", axis: "skill", min: 16 },
        { kind: "social", axis: "power", min: 16 },
      ],
      pick: 3,
      bonus: 63,
      meeting: {
        id: "b-stand",
        title: "Stand or retract",
        from: "ida",
        room: "editor",
        start: "14:00",
        end: "15:45",
        quizTitle: "Stand or Retract Notes",
        invite: [
          "Stand or retract, 14:00, Editor's office",
          "Today we choose how to answer. Bring the whole file.",
        ],
        choiceIds: ["all", "concede", "hold"],
        lines: [
          ["Ida", "The photo, the deed and the man. Which one have we failed?"],
          [
            "Widow Crane",
            "Tobias had a daughter, Ada, born 1931. Her birth is in the parish book.",
          ],
          ["Mina", "Then the only slip is ours. We wrote the loan in April. It was March."],
          ["Harlan", "So do we print every source, or just fix our month?"],
        ],
        quiz: [
          [
            "What was Tobias Sell's daughter called?",
            ["Ada", "Ida", "Nan", "Lil", "Dorrie"],
            "Ada, born 1931.",
          ],
          [
            "What was our own slip?",
            [
              "We wrote April, not March, for the loan",
              "We wrote the wrong year",
              "We misspelled Sell",
              "We lost the deed",
              "Nothing",
            ],
            "Mina: April instead of March.",
          ],
        ],
        opinion: [
          "How do we answer?",
          "Print every source on page one.",
          "Fix our month and stand on the rest.",
          "Wait a week.",
        ],
        briefing: ["What did she tell us?", "Our answer."],
      },
      main: [
        talk("b-widow", "Return to the Widow", "widow", {
          giver: "widow",
          desc: "She has something about Sell's children.",
        }),
        quiz(
          "b-verify",
          "Verify Her Dates",
          [
            ["When was Ada born?", ["1931", "1913", "1926", "1967", "1951"], "1931."],
            [
              "Where is it recorded?",
              ["The parish book", "The blog", "The ad file", "A newspaper in Spain", "Nowhere"],
              "The parish book.",
            ],
          ],
          { giver: "mina", desc: "Check the widow's dates." },
        ),
        fetch("b-proof", "Carry the Proof", "editor-cabinet", "harlan", "Proof envelope", {
          desc: "The sealed proofs are in the editor's cabinet. Take them to Harlan.",
          mail: mail(
            IDA,
            "Proofs to Harlan",
            "Harlan reads them before we decide. From my cabinet, please.",
          ),
        }),
        game("b-layout", "Lay Out the Answer", "calendar-tetris", {
          desc: "Every source, side by side, nothing overlapping.",
          mail: mail(IDA, "Layout", "Lay the answer out. One column for each claim."),
        }),
      ],
      optional: [
        game("b-type", "Type Case", "sudoku-4x4", {
          desc: "Set the type for the answer.",
          mail: mail("Pressman Joe", "Type case", "Set these four by four. No letter twice."),
        }),
        game("b-total", "Total It", "spreadsheet-sum", {
          giver: "harlan",
          desc: "Harlan wants every debt added up.",
        }),
        game("b-plates", "Sort Plates", "inbox-sort", {
          giver: "osei",
          desc: "Sort the glass plates by month.",
        }),
        game("b-hands", "Compare Hands", "meeting-memory", {
          desc: "Match the handwriting to the writer.",
          mail: mail(MINA, "Hands", "Which hand wrote which note? Match them."),
        }),
        game("b-folder", "Unjam the Folder", "copier-jam", {
          giver: "joe",
          desc: "The folder has eaten a page.",
        }),
      ],
    },
    {
      goals: [
        { kind: "pp", min: 60 },
        { kind: "reputation", min: 47 },
        { kind: "social", axis: "skill", min: 23 },
        { kind: "social", axis: "power", min: 23 },
        { kind: "task", taskId: "b-face" },
      ],
      pick: 4,
      bonus: 69,
      meeting: {
        id: "edition",
        title: "Edition night",
        from: "harlan",
        room: "pressroom",
        start: "13:30",
        end: "15:15",
        quizTitle: "Edition Night Notes",
        invite: ["Edition night, 13:30, Pressroom", "Come and watch it go to plate."],
        lines: [
          ["Harlan", "My grandfather owed that man. Tonight I pay it in print."],
          ["Joe", "Plates at four."],
          ["Osei", "I have eighteen boxes of sources, and one index."],
          ["Lil", "The Tidewire man bought a paper this morning."],
        ],
        quiz: [
          [
            "Who bought a paper this morning?",
            ["The Tidewire's writer", "Commodore Vell", "A banker", "The widow", "Nobody"],
            "Lil saw him.",
          ],
          [
            "When are the plates made?",
            ["At four", "At noon", "At midnight", "Friday next", "At two"],
            "Joe: plates at four.",
          ],
        ],
        opinion: [
          "What do we say to the Tidewire?",
          "Come and read the files.",
          "Here are the sources.",
          "Nothing. The paper says it.",
        ],
        briefing: ["The night's facts.", "One word to our critic."],
      },
      main: [
        quiz(
          "b-again",
          "Every Source Again",
          [
            [
              "What supports the loan?",
              ["The ledger and the deed", "The column only", "The blog", "A rumor", "Vance"],
              "Two records.",
            ],
            [
              "What supports the photo?",
              [
                "Plate 117 and the photographer's note",
                "The blog",
                "Color tests",
                "A postcard from 1967",
                "Nothing",
              ],
              "The plate and Bree.",
            ],
            [
              "What supports the daughter?",
              [
                "The parish book and the widow",
                "The blog",
                "The masthead",
                "Vance's ads",
                "The stand",
              ],
              "Two records.",
            ],
          ],
          {
            desc: "Recite every source once more.",
            mail: mail(MINA, "Again", "Claim, source, source. All three. Then again."),
          },
        ),
        game("b-reply", "Proof the Reply", "spot-the-typo", {
          giver: "mina",
          desc: "One slip and they will say we cannot spell.",
        }),
        fetch("b-press", "To the Press", "proof-shelf", "joe", "Reply plate", {
          giver: "joe",
          desc: "The reply plate is in the proof room. Take it down.",
        }),
        quiz(
          "b-face",
          "Face the Public",
          [
            [
              "A reader asks who witnessed the deed.",
              ["Nan Ferrell", "Aldous Bree", "Dorrie Pane", "Vance", "Ada Sell"],
              "Nan Ferrell.",
            ],
            [
              "Another asks who took the harbor photo.",
              ["Aldous Bree", "Nan Ferrell", "Osei", "Tobias Sell", "Lil"],
              "Bree.",
            ],
            [
              "And whether Sell had children.",
              ["Yes, a daughter, Ada", "No", "Seven sons", "A son, Harlan", "Nobody knows"],
              "Ada.",
            ],
          ],
          {
            desc: "Readers are at the door with questions.",
            mail: mail(HARLAN, "At the door", "There is a small crowd. Answer them."),
          },
        ),
      ],
      optional: [
        talk("b-bow", "Bow", "ida", {
          desc: "Ida wants a word at the end.",
          mail: mail(IDA, "Bow", "You may take one. Come and see me."),
        }),
        fetch("b-invite", "Invite Them In", "stand-rack", "lil", "Invitation card", {
          giver: "lil",
          desc: "Lil will hand the Tidewire man an invitation.",
        }),
        talk("b-settle", "Settle It", "harlan", {
          desc: "Harlan's old lunch debt.",
          mail: mail(
            HARLAN,
            "The lunch",
            "There is still a lunch from 1926 unpaid. Come and decide who pays.",
          ),
        }),
        quiz(
          "b-date",
          "Date Them",
          [
            [
              "Which came first?",
              [
                "The ledger entry, March 1926",
                "The deed, May 1926",
                "The photo, October 1926",
                "The first issue, 1927",
                "The column, 1967",
              ],
              "The ledger entry.",
            ],
          ],
          { giver: "osei", desc: "Put the plates in date order." },
        ),
        talk("b-account", "Keep the Account", "vance", {
          giver: "vance",
          desc: "Vance's sponsor wants to be sure.",
        }),
        game("b-signoff", "Sign Off", "spot-the-typo", {
          desc: "Sign off the last proof.",
          mail: mail(MINA, "Sign off", "Your initials go on it. Be sure."),
        }),
        game("b-pull", "Pull a Proof", "stapler-timing", {
          desc: "Pull one proof by hand.",
          mail: mail("Pressman Joe", "A proof", "Pull once, clean."),
        }),
        quiz(
          "b-memory",
          "Remember It",
          [
            [
              "Who was Ada's mother's family?",
              [
                "The widow's line, through Ada",
                "The Ferrells",
                "The Panes",
                "The Vells",
                "The Brees",
              ],
              "The widow descends from Sell through Ada.",
            ],
          ],
          { giver: "widow", desc: "The widow asks whether you were listening." },
        ),
      ],
    },
  ],
};

addCouriers(S2, "b", [
  ["publisher-safe", "joe", "Blue envelope", HARLAN, "Joe posts this at five. It is in my safe."],
  [
    "morgue-stacks",
    "joe",
    "Back issue",
    OSEI,
    "A collector wants this back issue at five. Joe has the parcel paper.",
  ],
  [
    "publisher-safe",
    "mina",
    "Affidavit",
    MINA,
    "The lawyer's courier comes at five. The paper is in the safe.",
  ],
  [
    "morgue-stacks",
    "vance",
    "Old circular",
    "Vance",
    "A sponsor's driver leaves at five with that circular. Morgue stacks.",
  ],
  [
    "publisher-safe",
    "ida",
    "Statement",
    IDA,
    "The statement is in the safe. The wire closes at five.",
  ],
]);
