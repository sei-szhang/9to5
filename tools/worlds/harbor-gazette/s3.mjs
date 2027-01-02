// Scenario 3, "Final Edition" (extreme): the paper is being sold.
import { addCouriers } from "./courier.mjs";
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const IDA = "Ida Kroll";
const MINA = "Mina";
const OSEI = "Osei";
const HARLAN = "Harlan";
const LIL = "Lil";

export const S3 = {
  id: "final-edition",
  title: "Night Editor",
  episode: "Ep. 3: Final Edition",
  difficulty: "extreme",
  networkStep: 11,
  gameDifficulty: "extreme",
  objectDifficulty: ["hard", "hard", "hard", "hard", "hard"],
  minReputation: 22,
  start: { reputation: 27 },
  intro: {
    background:
      "Somebody is buying the Gazette. The morgue, a hundred years of it, is in the small print.",
    level: "Final Edition: the hardest week.",
    role: "You are {player}, the night editor.",
    goal: "Find out who is buying, what it costs the archive, and speak up before the last page closes.",
  },
  locks: [{ connectionId: "f1-door-mail", unlocksOnAccept: "c-memos" }],
  epics: [
    {
      id: "readers",
      name: "Readers",
      description: "Ask the readers to help, with Lil.",
      ending: "Readers pledged more than the paper needed, in small notes and coins.",
      tasks: ["c-leaflets", "c-hand", "c-collect"],
    },
    {
      id: "archive",
      name: "The Archive",
      description: "Save the morgue, with Osei.",
      ending: "The morgue stays on the top floor, dry and indexed.",
      tasks: ["c-box", "c-index", "c-first"],
    },
    {
      id: "staff",
      name: "Staff",
      description: "Hear every desk, with Vance.",
      ending: "Every desk had its say, and most of it was useful.",
      tasks: ["c-desks", "c-price", "c-present"],
    },
    {
      id: "buyer",
      name: "The Buyer",
      description: "Find out who is buying, with Mina.",
      ending: "Meridian Lane went to look at a warehouse instead.",
      tasks: ["c-lookup", "c-claims", "c-file"],
    },
    {
      id: "union",
      name: "Printer's Union",
      description: "Keep the printers together, with Pressman Joe.",
      ending: "The printers voted as one, and then argued about the coffee.",
      tasks: ["c-rulebook", "c-votes", "c-stamp"],
    },
    {
      id: "friend",
      name: "Old Friend",
      description: "A quiet backer, with The Widow Crane.",
      ending: "The widow's pledge was the first name on the trust.",
      tasks: ["c-car", "c-pledge", "c-sign"],
    },
    {
      id: "release",
      name: "Press Release",
      description: "Say it in public, with Ida Kroll.",
      ending: "The release went out clean: no adjectives, one date.",
      tasks: ["c-draft", "c-fit", "c-send"],
    },
  ],
  endings: {
    farewells: {
      "c-readers": [
        "osei",
        "I have dated today and filed it first in the new trust's book.",
        "A hundred years of boxes, and they stay where the readers can reach them. A good question, well answered, {first}.",
      ],
      "c-sale": [
        "harlan",
        "The archive stays, the press runs, the masthead keeps its name. All signed.",
        "I keep a tally of debts, {first}. I have just put one down against myself, in your favor.",
      ],
      "c-sold": [
        "osei",
        "The boxes left this afternoon. I kept the index. It is only paper, but it is exact.",
        "You could not be everywhere. Goodbye, {first}. I have written down that you tried.",
      ],
    },
    promptId: "c-vote-opinion",
    headlines: [
      [
        "c-readers",
        "Owned by Its Readers",
        "The paper is a trust now. A third of those who read it and set it can say no, as the founder wrote.",
        2,
        2,
        "trust",
      ],
      [
        "c-sale",
        "A Careful Sale",
        "The buyer signed terms: the archive stays, the press runs and the masthead keeps its name.",
        1.8,
        1.5,
        "terms",
      ],
      [
        "c-sold",
        "Sold",
        "You missed the vote. The sale went through as written. The boxes are in a van.",
        1,
        1,
      ],
    ],
    high: "Joe asks you to close the pressroom door at night. That is his key.",
    last: "The last page closed on time.",
  },
  days: [
    {
      teaser: "The accounts won't add themselves.",
      goals: [{ kind: "pp", min: 34 }],
      bonus: 43,
      meeting: {
        id: "huddle",
        title: "Monday huddle",
        from: "joe",
        room: "pressroom",
        start: "14:00",
        end: "16:00",
        quizTitle: "Huddle Notes",
        invite: [
          "Monday huddle, 14:00, Pressroom",
          "Floor wants to know what is going on. So do I.",
        ],
        lines: [
          ["Joe", "There is talk of a buyer."],
          ["Harlan", "A firm called Meridian Lane. They own flats."],
          ["Vance", "Flats buy ads. Do they buy papers?"],
          ["Osei", "Ask what happens to the morgue."],
        ],
        quiz: [
          [
            "What is the buyer called?",
            ["Meridian Lane", "The Tidewire", "Vell & Sons", "Harbor Lights", "Crane Holdings"],
            "Harlan: Meridian Lane.",
          ],
          [
            "What does Osei ask about?",
            ["The morgue", "The roof", "The pay", "The ads", "The stand"],
            "The morgue.",
          ],
        ],
        opinion: [
          "What should we find out first?",
          "What the buyer wants the building for.",
          "What happens to the archive.",
          "What the staff want.",
        ],
        briefing: ["The rumor, then.", "Where we start."],
      },
      main: [
        game("c-memos", "Sift the Copy", "inbox-sort", {
          desc: "A week of memos, and one is not like the others.",
          mail: mail(IDA, "Memos", "Somewhere in this pile is a memo about a sale. Sort it."),
        }),
        talk("c-publisher", "Ask the Publisher", "harlan", {
          giver: "harlan",
          desc: "Harlan will not say much. Ask anyway.",
        }),
        quiz(
          "c-notice",
          "Read the Notice",
          [
            [
              "How long is the offer open?",
              ["Thirty days", "Three days", "A year", "Sixty days", "Until Friday only"],
              "Thirty days.",
            ],
            [
              "Who sent it?",
              ["Meridian Lane", "Lil", "The union", "The Tidewire", "The bank"],
              "Meridian Lane.",
            ],
          ],
          {
            desc: "The notice on the board, word for word.",
            mail: mail(
              HARLAN,
              "Notice to staff",
              "Meridian Lane has made an offer for the Gazette. It is open for thirty days. Staff will be heard before any signing.",
            ),
          },
        ),
        fetch("c-charter", "Fetch the Old Charter", "publisher-safe", "ida", "Founder's charter", {
          desc: "The founder's charter is in the publisher's safe.",
          mail: mail(
            IDA,
            "The charter",
            "The founder wrote something about selling. Harlan's safe. Bring it to me.",
          ),
        }),
      ],
      optional: [
        talk("c-cheer", "Cheer Lil", "lil", {
          desc: "Lil is worried about the stand.",
          mail: mail(LIL, "Come by", "I heard the news. Come and tell me it is nonsense."),
        }),
        game("c-leaflets", "Print Leaflets", "copier-jam", {
          giver: "lil",
          desc: "Leaflets for the stand, if the copier agrees.",
        }),
        quiz(
          "c-lookup",
          "Look Them Up",
          [
            [
              "What does Meridian Lane own?",
              ["Flats", "Ships", "Newspapers", "Farms", "Trains"],
              "Harlan said they own flats.",
            ],
          ],
          { giver: "mina", desc: "Mina looks up the company with you." },
        ),
        game("c-draft", "Draft It", "spot-the-typo", {
          giver: "ida",
          desc: "A first draft of the notice to readers.",
        }),
      ],
    },
    {
      teaser: "The founder left something in writing.",
      goals: [
        { kind: "pp", min: 44 },
        { kind: "reputation", min: 40 },
        { kind: "social", axis: "power", min: 10 },
        { kind: "social", axis: "vibe", min: 10 },
      ],
      pick: 3,
      bonus: 53,
      meeting: {
        id: "staff-meeting",
        title: "Staff meeting",
        from: "ida",
        room: "newsroom",
        start: "10:00",
        end: "12:00",
        quizTitle: "Staff Meeting Notes",
        invite: [
          "Staff meeting, 10:00, Newsroom",
          "Everyone. Including the night run, who may yawn.",
        ],
        lines: [
          ["Ida", "The accounts are short thirty-eight thousand."],
          ["Vance", "My ads are up. Not by thirty-eight."],
          ["Mina", "Clause seven lets them dispose of the archive as they choose."],
          ["Joe", "Then I vote no."],
        ],
        quiz: [
          [
            "How much is the shortfall?",
            ["Thirty-eight thousand", "Three thousand", "A million", "Thirty", "Nothing"],
            "Ida: thirty-eight thousand.",
          ],
          [
            "Which clause deals with the archive?",
            ["Clause seven", "Clause one", "Clause twelve", "Clause two", "There is none"],
            "Clause seven.",
          ],
        ],
        opinion: [
          "Where does the money come from?",
          "Readers, in small pledges.",
          "A buyer with conditions.",
          "Cut the night run.",
        ],
        briefing: ["The figures first.", "Now your idea."],
      },
      main: [
        game("c-accounts", "Total the Accounts", "spreadsheet-sum", {
          giver: "harlan",
          desc: "Harlan wants to see the shortfall for yourself.",
        }),
        fetch("c-offer", "Find the Offer Letter", "editor-cabinet", "mina", "Offer letter", {
          desc: "The offer letter is in the editor's cabinet. Take it to Mina.",
          mail: mail(
            MINA,
            "The letter",
            "Ida has the offer letter in her cabinet. I want to read the small print.",
          ),
        }),
        quiz(
          "c-clause",
          "Read the Clause",
          [
            [
              "What does clause seven allow?",
              [
                "The buyer to dispose of the archive as they choose",
                "A pay raise",
                "Free coffee",
                "The paper to move house",
                "Nothing",
              ],
              "Archive at the buyer's discretion.",
            ],
          ],
          { giver: "mina", desc: "Mina reads clause seven with you." },
        ),
        talk("c-vance", "Sound Out Vance", "vance", {
          giver: "vance",
          desc: "Vance has a view on the offer.",
        }),
      ],
      optional: [
        game("c-lunch", "Sandwiches", "coffee-run", {
          desc: "Lunch for a newsroom that cannot leave.",
          mail: mail(IDA, "Lunch", "Nobody is leaving. Someone must fetch lunch."),
        }),
        fetch("c-box", "Box the Years", "morgue-stacks", "osei", "Box of back issues", {
          giver: "osei",
          desc: "Box the oldest years so they can be counted.",
        }),
        fetch("c-rulebook", "Find the Rulebook", "clip-shelf", "joe", "Union rulebook", {
          giver: "joe",
          desc: "The printers' rulebook was last seen on the newsroom shelf.",
        }),
      ],
    },
    {
      teaser: "Time to collect signatures.",
      goals: [
        { kind: "pp", min: 54 },
        { kind: "reputation", min: 40 },
        { kind: "social", axis: "power", min: 13 },
        { kind: "social", axis: "vibe", min: 13 },
      ],
      pick: 3,
      bonus: 63,
      meeting: {
        id: "buyer-visit",
        title: "Buyer's visit",
        from: "harlan",
        room: "publisher",
        start: "14:00",
        end: "16:00",
        quizTitle: "Buyer's Visit Notes",
        invite: [
          "Buyer's visit, 14:00, Publisher's room",
          "Meridian Lane sends a Ms. Hale. Please be polite and awake.",
        ],
        lines: [
          ["Hale", "We like the building. A great deal."],
          ["Osei", "And the hundred years upstairs?"],
          ["Hale", "We could give them to a library. Or a skip."],
          ["Harlan", "Terms could say which."],
        ],
        quiz: [
          [
            "What does Ms. Hale like?",
            ["The building", "The news", "The ink", "The stand", "The type"],
            "“We like the building.”",
          ],
          [
            "What could the archive go to, she says?",
            ["A library or a skip", "A museum or a ship", "The sea", "A bank", "A school"],
            "“A library. Or a skip.”",
          ],
        ],
        opinion: [
          "What do you say to Ms. Hale?",
          "The archive stays with the building.",
          "We could talk about terms.",
          "The paper is not for sale.",
        ],
        briefing: ["What did she say?", "Your answer to her."],
      },
      main: [
        quiz(
          "c-founder",
          "What the Founder Wrote",
          [
            [
              "Who owns the Gazette, the charter says?",
              [
                "Those who read it and set it",
                "Whoever pays most",
                "The publisher's family",
                "The city",
                "The editor",
              ],
              "The charter's first line.",
            ],
            [
              "When can it not be sold?",
              [
                "While a third of them say no",
                "Ever",
                "Never on Fridays",
                "While it is raining",
                "Before noon",
              ],
              "“While a third of them say no.”",
            ],
          ],
          { giver: "osei", desc: "Osei reads the charter aloud." },
        ),
        game("c-case", "Unlock the Type Case", "sudoku-4x4", {
          desc: "The founder's page is in the type case, behind a puzzle of letters.",
          mail: mail(OSEI, "The case", "Set the letters right and the case opens."),
        }),
        fetch("c-page", "Carry the Page", "type-shelf", "ida", "Founder's page", {
          desc: "Carry the founder's page down to Ida.",
          mail: mail(IDA, "The page", "If the founder's page is in the nook, bring it to me."),
        }),
        talk("c-tell", "Tell the Widow", "widow", {
          giver: "widow",
          desc: "The widow should know before the town does.",
        }),
      ],
      optional: [
        fetch("c-glass", "Clean the Glass", "layout-shelf", "ida", "Window cloth", {
          desc: "The glass office is smeared with fingerprints.",
          mail: mail(
            IDA,
            "Glass",
            "I want to see the newsroom from my office. A cloth is on the layout shelf.",
          ),
        }),
        fetch("c-hand", "Hand Them Out", "bundle-rack", "lil", "Stack of leaflets", {
          giver: "lil",
          desc: "The leaflets are by the press. Take them to the stand.",
        }),
        talk("c-desks", "Hear Each Desk", "vance", {
          giver: "vance",
          desc: "Vance walks you round every desk.",
        }),
        quiz(
          "c-claims",
          "Test the Claims",
          [
            [
              "What does the buyer's letter say about staff?",
              [
                "They will be heard first",
                "All will be fired",
                "All will be paid double",
                "Nothing",
                "They move to flats",
              ],
              "Harlan's notice: staff heard first.",
            ],
          ],
          { giver: "mina", desc: "Mina reads the buyer's promises." },
        ),
        fetch("c-car", "Send a Car", "mail-pigeonholes", "widow", "Cab fare", {
          desc: "The widow wants a ride in for the vote.",
          mail: mail(IDA, "A cab", "Fare is in the pigeonholes. Take it to the widow."),
        }),
        game("c-fit", "Fit the Page", "calendar-tetris", {
          giver: "ida",
          desc: "Fit the release onto one page.",
        }),
      ],
    },
    {
      teaser: "The last page is still blank.",
      goals: [
        { kind: "pp", min: 60 },
        { kind: "reputation", min: 46 },
        { kind: "social", axis: "power", min: 16 },
        { kind: "social", axis: "vibe", min: 16 },
      ],
      pick: 3,
      bonus: 69,
      meeting: {
        id: "c-vote",
        title: "The vote",
        from: "ida",
        room: "pressroom",
        start: "14:00",
        end: "16:00",
        quizTitle: "Vote Notes",
        invite: ["The vote, 14:00, Pressroom", "Staff vote on the offer. Read the charter first."],
        choiceIds: ["trust", "terms", "hold"],
        lines: [
          ["Ida", "A third of us can say no."],
          ["Joe", "The floor votes together."],
          ["Vance", "A sale with terms keeps the lights on."],
          ["Widow Crane", "I will put twelve thousand into a trust, if there is one."],
        ],
        quiz: [
          [
            "How much does the widow pledge?",
            ["Twelve thousand", "Twelve", "Thirty-eight thousand", "One thousand", "Nothing"],
            "Twelve thousand, into a trust.",
          ],
          [
            "How many must say no to stop a sale?",
            ["A third", "All", "Half", "One", "Two thirds"],
            "A third, from the charter.",
          ],
        ],
        opinion: [
          "The floor turns to you. What do you argue for?",
          "A readers' trust, with the widow's pledge.",
          "The buyer, with terms that keep the archive.",
          "Put it off.",
        ],
        briefing: ["The count.", "Speak."],
      },
      main: [
        talk("c-printer", "Win the Printer", "joe", {
          giver: "joe",
          desc: "Joe will carry the floor if he hears you out.",
        }),
        game("c-signatures", "Gather Signatures", "inbox-sort", {
          giver: "lil",
          desc: "Sort the signature sheets from the stand.",
        }),
        game("c-trust", "Draft the Trust", "spot-the-typo", {
          desc: "The trust deed, without a slip.",
          mail: mail(
            HARLAN,
            "Trust draft",
            "If it is to be a trust, it had better be spelled correctly.",
          ),
        }),
        quiz(
          "c-promises",
          "Recall Every Promise",
          [
            [
              "What did Ms. Hale say about the archive?",
              [
                "A library, or a skip",
                "It stays for ever",
                "It will be sold at auction",
                "Nothing",
                "She will read it",
              ],
              "Buyer's visit.",
            ],
            [
              "What is the offer's deadline?",
              ["Thirty days", "A week", "A year", "Friday noon", "None"],
              "Thirty days.",
            ],
            [
              "What did the founder write?",
              [
                "It belongs to those who read and set it",
                "It belongs to the rich",
                "It is for sale",
                "It is Harlan's",
                "It is nobody's",
              ],
              "The charter.",
            ],
          ],
          {
            desc: "Before the vote, recall every promise.",
            mail: mail(
              MINA,
              "Promises",
              "Write down who promised what. You will need it in the room.",
            ),
          },
        ),
      ],
      optional: [
        game("c-posters", "Posters", "copier-jam", {
          desc: "Posters for the pressroom.",
          mail: mail("Vance", "Posters", "A poster per desk. The copier disagrees."),
        }),
        game("c-index", "Index Them", "inbox-sort", {
          giver: "osei",
          desc: "Index the boxed years.",
        }),
        game("c-price", "Price the Plan", "spreadsheet-sum", {
          giver: "vance",
          desc: "Add up what a trust costs in its first year.",
        }),
        game("c-votes", "Count Votes", "meeting-memory", {
          desc: "Remember who said what on the floor.",
          mail: mail("Pressman Joe", "Count", "Who is for, who is against. Match them."),
        }),
        talk("c-pledge", "Hear the Pledge", "widow", {
          giver: "widow",
          desc: "The widow wants to say the figure to you first.",
        }),
      ],
    },
    {
      goals: [
        { kind: "pp", min: 66 },
        { kind: "reputation", min: 47 },
        { kind: "social", axis: "power", min: 19 },
        { kind: "social", axis: "vibe", min: 19 },
        { kind: "task", taskId: "c-last" },
      ],
      pick: 4,
      bonus: 75,
      meeting: {
        id: "signing",
        title: "Signing",
        from: "harlan",
        room: "editor",
        start: "12:00",
        end: "14:00",
        quizTitle: "Signing Notes",
        invite: ["Signing, 12:00, Editor's office", "Papers to sign, whatever was decided."],
        lines: [
          ["Harlan", "My grandfather would have signed with the pen in his desk."],
          ["Ida", "Then sign with it."],
          ["Mina", "Check the date first."],
          ["Joe", "Run is at ten."],
        ],
        quiz: [
          [
            "What does Mina ask to check?",
            ["The date", "The ink color", "The roof", "The price of stamps", "Nothing"],
            "“Check the date first.”",
          ],
          [
            "When is the run?",
            ["At ten", "At noon", "At four", "At midnight", "Never"],
            "Joe: ten.",
          ],
        ],
        opinion: [
          "What goes on the back page?",
          "A list of everyone who helped.",
          "The founder's charter.",
          "The crossword, as always.",
        ],
        briefing: ["Small things first.", "The back page."],
      },
      main: [
        game("c-front", "Write the Front", "spot-the-typo", {
          desc: "The front page, the hardest proof of the week.",
          mail: mail(IDA, "The front", "Write it, then read it as if you were Mina."),
        }),
        game("c-layout", "Lay It Out", "calendar-tetris", {
          giver: "mina",
          desc: "Lay the last page with Mina.",
        }),
        fetch("c-down", "Send It Down", "proof-shelf", "joe", "Last plate", {
          desc: "The last plate waits in the proof room.",
          mail: mail(
            "Pressman Joe",
            "Last plate",
            "Proof room. Then down to me. Walk, do not run.",
          ),
        }),
        quiz(
          "c-last",
          "The Last Question",
          [
            [
              "Who owns the Gazette, in the founder's words?",
              ["Those who read it and set it", "Meridian Lane", "Harlan", "The city", "Nobody"],
              "The charter.",
            ],
            [
              "How short were the accounts?",
              ["Thirty-eight thousand", "Twelve thousand", "Four hundred", "Ten", "Nothing"],
              "Thirty-eight thousand.",
            ],
            [
              "What did Ms. Hale want most?",
              ["The building", "The masthead", "The stand", "The ink", "The dog"],
              "The building.",
            ],
          ],
          {
            desc: "One last question from a reader at the door.",
            mail: mail(
              IDA,
              "Last question",
              "A reader wants to know what happened. Answer in facts.",
            ),
          },
        ),
      ],
      optional: [
        talk("c-lock", "Lock Up", "joe", {
          desc: "Lock up with Joe when all is done.",
          mail: mail("Pressman Joe", "Lock up", "Come and take the other key for a minute."),
        }),
        game("c-collect", "Collect Pledges", "spreadsheet-sum", {
          giver: "lil",
          desc: "Count what the readers pledged.",
        }),
        talk("c-first", "Save the First", "osei", {
          giver: "osei",
          desc: "Osei has the first issue out. Put it somewhere safe.",
        }),
        game("c-present", "Present It", "calendar-tetris", {
          giver: "vance",
          desc: "Arrange the staff's evening.",
        }),
        game("c-file", "Write the File", "spot-the-typo", {
          desc: "Mina's file on the buyer.",
          mail: mail(
            MINA,
            "The file",
            "Write what you know about Meridian Lane. Only what you know.",
          ),
        }),
        game("c-stamp", "Stamp It", "stapler-timing", {
          giver: "joe",
          desc: "Stamp the union book, once, hard.",
        }),
        game("c-sign", "Sign It", "spot-the-typo", {
          giver: "widow",
          desc: "The widow wants her name spelled right.",
        }),
        fetch("c-send", "Post the Release", "mail-sacks", "ida", "Press release", {
          giver: "ida",
          desc: "The release is in the mail sacks. Ida sends it.",
        }),
      ],
    },
  ],
};

addCouriers(S3, "c", [
  [
    "publisher-safe",
    "joe",
    "Share envelope",
    HARLAN,
    "Joe takes this to the post at five. My safe.",
  ],
  [
    "morgue-stacks",
    "joe",
    "Pledge forms",
    OSEI,
    "The pledge forms are in the stacks. The post goes at five.",
  ],
  [
    "publisher-safe",
    "mina",
    "Company papers",
    MINA,
    "The registry's runner comes at five. The papers are in the safe.",
  ],
  [
    "morgue-stacks",
    "vance",
    "Survey map",
    "Vance",
    "The surveyor's driver leaves at five. The map is in the stacks.",
  ],
  [
    "publisher-safe",
    "ida",
    "Sealed pledge",
    IDA,
    "The sealed pledge is in the safe. It must be witnessed by five.",
  ],
]);
