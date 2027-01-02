// Scenario 3, "Three Weddings" (medium): three couples, three cakes and one good oven.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const HETTIE = "Hettie Bramble";
const MABEL = "Mabel Thistle";
const PIM = "Pim Hollow";
const LARK = "Lark Fennimore";
const FENNEL = "Fennel Ashdown";

export const S3 = {
  id: "three-weddings",
  title: "Head Baker",
  episode: "Ep. 3: Three Weddings",
  difficulty: "medium",
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "medium"],
  minReputation: 10,
  start: { reputation: 40 },
  intro: {
    background:
      "Three couples marry at noon on Wednesday: three cakes, one good oven, and two of the couples are not speaking to each other.",
    level: "Three Weddings: a week as head baker.",
    role: "You are {player}, head baker for the week.",
    goal: "Get three cakes to the green by noon and keep the peace. Start at your order board.",
  },
  locks: [
    { connectionId: "f1-door-shop", unlocksOnAccept: "c-mail" },
    { connectionId: "f2-door-tasting", unlocksOnAccept: "c-tray" },
  ],
  floorLocks: [{ floorId: "f3-floor", unlocksAt: { day: "tue", at: "09:00" } }],
  epics: [
    {
      id: "make-peace",
      name: "Make Peace",
      description: "Two couples and a hedge, with Hettie.",
      ending: "The Marshes and the Fairleys now share the hedge, and argue about it together.",
      tasks: ["c-quarrel", "c-pie", "c-together"],
    },
    {
      id: "spare-tier",
      name: "The Spare Tier",
      description: "Something in hand for when it goes wrong, with Lark.",
      ending: "A tier did crack. Nobody noticed, because the spare was already under the icing.",
      tasks: ["c-spare", "c-cool", "c-save"],
    },
    {
      id: "guest-list",
      name: "The Guest List",
      description: "Everyone in the right chair, with Fennel.",
      ending: "Every name card was spelled right, including all four cousins called Jo.",
      tasks: ["c-names", "c-gifts", "c-cousin"],
    },
  ],
  choice: {
    id: "c-seating",
    person: "mabel",
    day: "wed",
    question: "“They all want one answer about the tables. What is it, {first}?”",
    answers: [
      ["together", "One long table. All three couples."],
      ["apart", "Three tables, well apart, three perfect cakes."],
      ["leave", "Let them sort their own chairs."],
    ],
  },
  endings: {
    farewells: {
      "c-together": [
        "hettie",
        "Did you see them, love? A Marsh, fast asleep on a Fairley. I could have cried into the icing.",
        "One table did that, and you laid it. Now sit down before someone plans the fourth wedding.",
      ],
      "c-apart": [
        "lark",
        "Three cakes, not one crack. I want those photographs on my wall forever.",
        "I did wish they would talk. But they will remember the cakes, and you made that happen, head baker.",
      ],
      "c-none": [
        "barnaby",
        "Three couples married. One oven. Nothing burnt and nobody fainted.",
        "That was the job and you did the job. Banking the fire now. Go on, off to bed.",
      ],
    },
    promptId: "c-seating",
    headlines: [
      [
        "c-together",
        "One Table for Everyone",
        "It began stiffly and ended with a Marsh asleep on a Fairley. Somebody is already talking about a fourth wedding.",
        1.3,
        1,
        "together",
      ],
      [
        "c-apart",
        "Three Perfect Cakes",
        "Three tables, three cakes, not one crack and not one word across the grass. The photographs are superb.",
        1,
        1.3,
        "apart",
      ],
      [
        "c-none",
        "Nobody Fainted",
        "The chairs went where the chairs went. All three couples are married, which was the point.",
        1,
        1,
      ],
    ],
    high: "Three couples have asked who the head baker was.",
    last: "Three cakes at noon, out of one good oven.",
  },
  days: [
    {
      meeting: {
        id: "tasting-council",
        title: "The Tasting",
        from: "hettie",
        room: "shop",
        start: "10:00",
        end: "10:45",
        quizTitle: "Tasting Notes",
        invite: [
          "Tasting, 10:00, the shop",
          "All three couples, their mothers and one uncle. Bring a chair and a calm face.",
        ],
        lines: [
          ["Hettie", "Sit, everyone. Not there. There. Cake comes first and hedges come never."],
          ["Ivy Hollis", "Ginger. Tall. We have said it since we were nine."],
          ["Bess Marsh", "Lemon, and sharp. My gran said sweet cake makes a soft marriage."],
          ["June Fairley", "Honey, and I swell up like a loaf if a nut so much as looks at it."],
          ["Lark", "I can ice three designs if nobody changes a mind after Tuesday."],
          ["Barnaby", "One good oven. The other one burns. Write that down."],
          ["Mabel", "Fifty-one fairs and I have never seen a tasting end on time."],
        ],
        quiz: [
          [
            "What did Bess Marsh's gran say about sweet cake?",
            [
              "It makes a soft marriage",
              "It brings rain",
              "It keeps for a year",
              "It upsets the goose",
              "It costs too much",
            ],
            "Sweet cake makes a soft marriage.",
          ],
          [
            "By which day must the couples stop changing their minds?",
            ["Tuesday", "Monday", "Wednesday", "The fair", "Never"],
            "Lark can ice three if nothing changes after Tuesday.",
          ],
        ],
        opinion: [
          "How should the bakery run these three days?",
          "Bake in the order the couples shout.",
          "One cake at a time, finished.",
          "Make a board with every hour on it.",
        ],
        briefing: ["Quick one: were you listening?", "Your say on how we bake."],
      },
      teaser: "Lemon layers, and a seating plan.",
      goals: [{ kind: "pp", min: 56 }],
      bonus: 64,
      news: [
        [
          HETTIE,
          "The three couples",
          "So you have them straight:\n\nIvy and Tom Hollis want ginger, three tiers, the tall one.\nNell and Rafe Marsh want lemon.\nSol and June Fairley want honey. June must not have nuts, not a crumb.\n\nThe Marshes and the Fairleys are not speaking. It is about a hedge.",
        ],
      ],
      main: [
        game("c-mail", "Sort the Wedding Mail", "inbox-sort", {
          desc: "Three weddings' worth of slips. What bakes first?",
          mail: mail(
            HETTIE,
            "So much mail",
            "Every aunt in the valley has written. Sort it before it sorts us.",
          ),
        }),
        fetch("c-tray", "Take the Tasting Tray", "tasting-cabinet", "mabel", "Tasting tray", {
          desc: "The tray lives in the tasting nook. Take it to Mabel.",
          mail: mail(MABEL, "Tasting", "The couples taste today. Bring me the tray from the nook."),
        }),
        quiz(
          "c-nuts",
          "Who Must Not Have Nuts",
          [
            [
              "Who must not have nuts?",
              ["June Fairley", "Bess Marsh", "Ivy Hollis", "Tom Hollis", "Rafe Marsh"],
              "June Fairley, not a crumb.",
            ],
            [
              "Which cake is June's?",
              ["Honey", "Lemon", "Ginger", "Plum", "Seed"],
              "The Fairleys want honey.",
            ],
            [
              "Who wants the tall one?",
              ["The Hollises", "The Marshes", "The Fairleys", "The vicar", "All three"],
              "Ivy and Tom Hollis: ginger, three tiers.",
            ],
          ],
          { giver: "mabel", desc: "Mabel checks that you read Hettie's list." },
        ),
        game("c-hours", "Fit the Oven Hours", "calendar-tetris", {
          giver: "barnaby",
          desc: "Three cakes and one good oven. Give each an hour.",
        }),
      ],
      optional: [
        fetch("c-ribbons", "Ribbons from the Yard", "yard-cart", "lark", "Roll of ribbon", {
          desc: "The ribbons came on the cart. Take them up to Lark.",
          mail: mail(
            LARK,
            "Ribbons!",
            "Three colors, one for each couple, and they are on the cart. Please.",
          ),
        }),
        talk("c-calm", "Calm the Decorator", "lark", {
          desc: "Lark has three designs and one pair of hands.",
          mail: mail(HETTIE, "Lark", "Lark is talking to the icing. Go and be a person at Lark."),
        }),
        quiz(
          "c-quarrel",
          "Learn the Quarrel",
          [
            [
              "What are the Marshes and the Fairleys not speaking about?",
              ["A hedge", "A gate", "A goose", "A cake", "A dog"],
              "It is about a hedge.",
            ],
            [
              "Which couple is not part of it?",
              ["The Hollises", "The Marshes", "The Fairleys", "All are", "None are"],
              "The Hollises only want ginger.",
            ],
          ],
          { giver: "hettie", desc: "Hettie tells it better than anyone who was there." },
        ),
        game("c-spare", "Bake a Spare", "stapler-timing", {
          giver: "lark",
          desc: "A spare tier, just in case.",
        }),
        game("c-names", "Copy the Names", "spot-the-typo", {
          giver: "fennel",
          desc: "Fennel's guest list has to be copied without a slip.",
        }),
      ],
    },
    {
      meeting: {
        id: "hedge-summit",
        title: "The Seating Summit",
        from: "mabel",
        room: "tasting",
        start: "14:00",
        end: "14:45",
        quizTitle: "Summit Notes",
        invite: [
          "Seating, 14:00, the tasting nook",
          "The mothers are coming about the chairs. I will not do this alone.",
        ],
        lines: [
          ["Mabel", "Two households, one green. Speak one at a time."],
          ["Mrs Marsh", "The hedge was planted by my husband's father, on our side."],
          ["Uncle Fairley", "It was planted on the line, and it leans our way out of good sense."],
          ["Fennel", "I have forty-one chairs and forty-two cousins."],
          ["Pim", "The cart can bring benches from the chapel, if someone asks the vicar."],
          ["Mrs Marsh", "I will sit on a bench. I will not sit on a chapel bench."],
          ["Mabel", "Then you will stand by the lemon cake and look pleased."],
        ],
        quiz: [
          [
            "How many chairs has Fennel got?",
            ["Forty-one", "Forty-two", "Fifty-one", "Twenty", "Six"],
            "Forty-one chairs, forty-two cousins.",
          ],
          [
            "Who can bring benches from the chapel?",
            ["Pim, with the cart", "Barnaby", "Fennel", "The uncle", "Lark"],
            "Pim's cart, if someone asks the vicar.",
          ],
        ],
        opinion: [
          "What should be done about the hedge?",
          "Seat them on both sides of a new one.",
          "Ban the word for the day.",
          "Ask each side what it wants, then tell the other.",
        ],
        briefing: ["One from the chairs, please.", "And the hedge?"],
      },
      teaser: "Three cakes, one hill.",
      goals: [
        { kind: "pp", min: 56 },
        { kind: "reputation", min: 43 },
        { kind: "social", axis: "vibe", min: 8 },
        { kind: "social-low", axis: "power", max: -6 },
      ],
      pick: 2,
      bonus: 64,
      news: [
        [
          HETTIE,
          "About the seating",
          "Word from the mothers: Bess Marsh's mother will not sit with their back to the barn. Sol Fairley's uncle will not sit near anyone called Marsh. The Hollises will sit anywhere if there is ginger.",
        ],
      ],
      main: [
        game("c-lemon", "Lemon Layers", "stapler-timing", {
          giver: "barnaby",
          desc: "The Marshes' layers. Pull them pale gold.",
        }),
        game("c-flour", "Flour for Three", "spreadsheet-sum", {
          giver: "osric",
          desc: "Three recipes, one sack. Weigh it out with Osric.",
        }),
        quiz(
          "c-feud",
          "The Seating Feud",
          [
            [
              "Where will Bess Marsh's mother not sit?",
              [
                "With their back to the barn",
                "Near the band",
                "In the sun",
                "By the cake",
                "On a bench",
              ],
              "Not with their back to the barn.",
            ],
            [
              "Who will not sit near a Marsh?",
              ["Sol Fairley's uncle", "June Fairley", "Tom Hollis", "Rafe Marsh", "Hettie"],
              "Sol Fairley's uncle.",
            ],
            [
              "What would the Hollises sit anywhere for?",
              ["Ginger", "Lemon", "Honey", "A quiet corner", "A view"],
              "Anywhere, if there is ginger.",
            ],
          ],
          { giver: "hettie", desc: "Hettie has had three mothers at the counter." },
        ),
        fetch("c-sample", "Deliver the Sample", "icing-shelf", "pim", "Sample box", {
          giver: "pim",
          desc: "A box of samples from the icing room, to Pim in the yard.",
        }),
      ],
      optional: [
        game("c-board", "Fix the Order Board", "cable-connect", {
          desc: "The strings that hold the slips are in a knot.",
          mail: mail(
            HETTIE,
            "My slips",
            "The strings on the slip board are crossed. I cannot find a single couple.",
          ),
        }),
        game("c-said", "Which Couple Said What", "meeting-memory", {
          desc: "Match each wish to the couple who made it.",
          mail: mail(
            MABEL,
            "Wishes",
            "They all told you things. Match them before you ice the wrong one.",
          ),
        }),
        game("c-pie", "Bake a Peace Pie", "stapler-timing", {
          desc: "One pie, two households.",
          mail: mail(
            HETTIE,
            "A pie",
            "Nobody can be cross with a mouthful. Bake one for both sides of the hedge.",
          ),
        }),
        fetch("c-cool", "Keep It Cool", "cellar-crocks", "lark", "Crock of cold butter", {
          desc: "Take the cold butter from the cellar to Lark before it softens.",
          mail: mail(
            LARK,
            "Warm!",
            "My buttercream is sliding. Cold butter, from the cellar, now.",
          ),
        }),
        game("c-gifts", "Match the Gifts", "meeting-memory", {
          desc: "Gifts have come to the mill by mistake. Pair them with their couples.",
          mail: mail(FENNEL, "Parcels", "Six parcels in the yard, no labels. Admiral has had one."),
        }),
      ],
    },
    {
      meeting: {
        id: "run-through",
        title: "The Run Through",
        from: "hettie",
        room: "shed",
        start: "09:30",
        end: "10:15",
        quizTitle: "Run Through Notes",
        invite: [
          "Run through, 09:30, the oven shed",
          "Noon is noon. Everyone who carries, ices or bakes, come and hear the order.",
        ],
        lines: [
          ["Hettie", "Listen once, because I will say it once and then shout it."],
          ["Barnaby", "Ginger comes out first and cools longest. It is the tall one."],
          ["Lark", "Lemon gets its flowers last, or they droop."],
          ["Pim", "Cart leaves at half past eleven. The goose does not ride."],
          ["Osric", "Tie the tiers. The hill has a bump at the third gate."],
          ["Fennel", "And the nut pies go on the far table, away from June."],
          ["Mabel", "Breathe. A late cake is worse than a plain one."],
        ],
        quiz: [
          [
            "Where is the bump on the hill?",
            [
              "At the third gate",
              "At the bridge",
              "By the green",
              "At the mill door",
              "At the hedge",
            ],
            "The third gate.",
          ],
          [
            "Which cake is flowered last?",
            ["Lemon", "Ginger", "Honey", "The spare", "None"],
            "Lemon, or the flowers droop.",
          ],
        ],
        opinion: [
          "What matters most before noon?",
          "Speed. Load whatever is ready.",
          "Looks. Finish every flower.",
          "Safety. Tie each tier and check the list.",
        ],
        briefing: ["Before we load: the order?", "Your word on the morning."],
      },
      goals: [
        { kind: "pp", min: 56 },
        { kind: "reputation", min: 45 },
        { kind: "social", axis: "vibe", min: 8 },
        { kind: "social-low", axis: "power", max: -8 },
        { kind: "task", taskId: "c-toast" },
      ],
      pick: 3,
      bonus: 64,
      main: [
        game("c-ice", "Ice All Three", "meeting-memory", {
          giver: "lark",
          desc: "Three patterns, and no mixing them up.",
        }),
        game("c-load", "Load the Cart", "calendar-tetris", {
          giver: "pim",
          desc: "Three cakes, one cart, in the order they come off.",
        }),
        fetch("c-tall", "Carry the Tall One Down", "fair-stand", "hettie", "The ginger tower", {
          desc: "The Hollis cake stands in the loft. Bring it down to Hettie, two floors, gently.",
          mail: mail(
            HETTIE,
            "The tall one",
            "It is in the loft and it is time. Bring it down to me. Both hands.",
          ),
        }),
        quiz(
          "c-toast",
          "The Toast",
          [
            [
              "Which couple's cake is honey?",
              [
                "Sol and June Fairley",
                "Bess and Rafe Marsh",
                "Ivy and Tom Hollis",
                "None of them",
                "All of them",
              ],
              "The Fairleys want honey.",
            ],
            [
              "Which flavor do you raise to the Marshes?",
              ["Lemon", "Ginger", "Honey", "Berry", "Cocoa"],
              "Bess and Rafe want lemon.",
            ],
            [
              "What lay between two of the couples?",
              ["A hedge", "A river", "A sack of flour", "A goose", "A bill"],
              "The hedge.",
            ],
          ],
          {
            desc: "The head baker says a few words. Get them right.",
            mail: mail(
              MABEL,
              "You will be asked to speak",
              "The head baker gives the toast. Names with the right cakes, and be short.",
            ),
          },
        ),
      ],
      optional: [
        game("c-buns", "Last Buns", "coffee-run", {
          desc: "The guests are early and hungry.",
          mail: mail(PIM, "Early birds", "Half the valley is on the green already. Buns, quick."),
        }),
        talk("c-thank", "Thank the Miller", "osric", {
          giver: "osric",
          desc: "Three sacks in two days. Say thank you properly.",
        }),
        fetch("c-together", "Deliver It Together", "yard-cart", "pim", "Basket for both houses", {
          giver: "hettie",
          desc: "Get the shared basket from the cart to Pim, to carry to both houses.",
        }),
        talk("c-save", "Save the Day", "barnaby", {
          desc: "A tier has a crack. Talk Barnaby into one more slot in the oven.",
          mail: mail(
            LARK,
            "A CRACK",
            "There is a crack. Small. Enormous. Ask Barnaby for the oven.",
          ),
        }),
        quiz(
          "c-cousin",
          "Seat the Last Cousin",
          [
            [
              "The last cousin is a Marsh. Who must they not be near?",
              ["Sol Fairley's uncle", "Tom Hollis", "Ivy Hollis", "Hettie", "The band"],
              "The uncle will not sit near anyone called Marsh.",
            ],
            [
              "Which table takes a cousin with a nut pie?",
              [
                "Not June Fairley's",
                "June Fairley's",
                "Any at all",
                "The children's",
                "The cake table",
              ],
              "June must not have nuts.",
            ],
          ],
          { giver: "fennel", desc: "Fennel has one chair left and one cousin." },
        ),
      ],
    },
  ],
};
