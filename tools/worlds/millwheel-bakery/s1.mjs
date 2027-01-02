// Scenario 1, "Fair Week" (easy): a cake taller than the door.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const MABEL = "Mabel Thistle";
const HETTIE = "Hettie Bramble";
const PIM = "Pim Hollow";
const OSRIC = "Osric Vane";

export const S1 = {
  id: "fair-week",
  title: "New Apprentice",
  episode: "Ep. 1: Fair Week",
  difficulty: "easy",
  gameDifficulty: "easy",
  objectDifficulty: ["easy", "easy", "easy"],
  minReputation: 0,
  start: { reputation: 45 },
  intro: {
    background:
      "The valley fair is on Wednesday and it wants a cake taller than the door. Nobody has made one since 1978, and the note about it is stained.",
    level: "Fair Week: three days in the mill.",
    role: "You are {player}, the new apprentice at The Millwheel Bakery.",
    goal: "Learn the recipe book, feed the ovens and get the cake up into the loft and down the hill. Start at your order board.",
  },
  locks: [
    { connectionId: "f1-door-shop", unlocksOnAccept: "a-meet-hettie" },
    { connectionId: "f2-door-icing", unlocksAt: { day: "mon", at: "11:00" } },
    { connectionId: "f3-door-gallery", unlocksAt: { day: "wed", at: "09:00" } },
  ],
  floorLocks: [{ floorId: "f3-floor", unlocksAt: { day: "mon", at: "12:00" } }],
  epics: [
    {
      id: "stained-page",
      name: "The Stained Page",
      description: "Read the ruined note from 1978, with Mabel.",
      ending: "The page is copied out fair, stain and all. Mabel added a line and dated it.",
      tasks: ["a-find-stain", "a-read-around", "a-restore"],
    },
    {
      id: "mill-turns",
      name: "The Mill Turns",
      description: "Get the sails and stones working, with Osric.",
      ending: "The sails ran all fair week without a squeak. Osric pretends not to be delighted.",
      tasks: ["a-grease", "a-sails", "a-grind"],
    },
    {
      id: "fair-stall",
      name: "The Fair Stall",
      description: "A stall that can count its change, with Pim.",
      ending: "The stall sold out by three and the sign is still up in the shop window.",
      tasks: ["a-change", "a-sign", "a-slice"],
    },
  ],
  choice: {
    id: "a-finish",
    person: "mabel",
    day: "wed",
    question: "“The cake is nearly done. How do we finish it, {first}?”",
    answers: [
      ["height", "Build one more tier. The door can manage."],
      ["old-way", "Exactly as Gran Oona wrote it."],
      ["plain", "Make it a very good cake and stop there."],
    ],
  },
  endings: {
    farewells: {
      "a-height": [
        "lark",
        "Out through the loft hatch. On ropes. {first}, I have never been so frightened or so happy.",
        "I asked for tiers and you did not tell me to be sensible. Next fair, we measure the door first.",
      ],
      "a-old": [
        "mabel",
        "Sit a moment. Old Crabbe could not talk. I have waited forty years for that.",
        "You read the margin, pup. Most never do. Gran Oona would have given you the spoon to lick.",
      ],
      "a-good": [
        "hettie",
        "Every crumb gone by four, love. I saw a man lift the plate to check underneath.",
        "Not the tallest, not the oldest, just eaten. Have you eaten? Take this home with you.",
      ],
    },
    promptId: "a-finish",
    headlines: [
      [
        "a-height",
        "The Door Was Not Tall Enough",
        "It went out through the loft hatch on two ropes and a prayer. The valley still talks about the look on the judge's face.",
        1,
        1.2,
        "height",
      ],
      [
        "a-old",
        "Gran Oona Would Approve",
        "Made as the margin said, to the pinch. Old Mr. Crabbe tasted it and could not speak for a while.",
        1.2,
        1,
        "old-way",
      ],
      [
        "a-good",
        "A Very Good Cake",
        "Not the tallest and not the oldest. Every crumb was gone by four.",
        1,
        1,
      ],
    ],
    high: "Hettie has put your name on a peg by the aprons.",
    last: "Flour on your nose on Monday, a cake down the hill on Wednesday.",
  },
  days: [
    {
      teaser: "An old tin has notes in the margin.",
      goals: [{ kind: "pp", min: 10 }],
      bonus: 22,
      main: [
        talk("a-meet-hettie", "Meet Hettie", "hettie", {
          desc: "Hettie minds the counter. Say hello to them; they are in the shop with you.",
          mail: mail(
            MABEL,
            "Welcome to the mill",
            "You are the new apprentice, so the first job is manners. Hettie is at the counter. Say good morning before Hettie says it for you.",
          ),
        }),
        fetch("a-flour", "Flour to the Mixing Room", "flour-sacks", "mabel", "Sack of flour", {
          desc: "Take a sack from the pantry up the spiral stair to Mabel.",
          mail: mail(
            MABEL,
            "Flour, please",
            "The pantry is off the hall. Bring one sack up to the mixing room. Lift with your knees and not your pride.",
          ),
        }),
        quiz(
          "a-rules",
          "The First Loaf Rules",
          [
            [
              "What goes in the bowl first?",
              [
                "Flour, then water",
                "Water, then flour",
                "Salt, then starter",
                "Yeast, then sugar",
                "Whatever is nearest",
              ],
              "Mabel's rule one: flour before water.",
              "easy",
            ],
            [
              "What must salt never touch?",
              ["The starter", "The flour", "The crust", "The bowl", "The baker"],
              "Salt never touches the starter directly.",
              "easy",
            ],
            [
              "Who gets the first loaf?",
              [
                "Whoever is hungriest",
                "The vicar",
                "The baker who made it",
                "The goose",
                "The oldest customer",
              ],
              "The first loaf goes to whoever is hungriest.",
              "easy",
            ],
          ],
          {
            desc: "Mabel's three rules, straight out of the book.",
            mail: mail(
              MABEL,
              "Three rules for a first loaf",
              "One: flour before water. Two: salt never touches the starter. Three: the first loaf goes to whoever is hungriest.\n\nKnow them before you knead. I will know if you have not.",
            ),
          },
        ),
        game("a-loaf", "Pull the Loaf", "stapler-timing", {
          giver: "barnaby",
          desc: "Barnaby's first test. Pull the loaf at the right moment.",
        }),
      ],
      optional: [
        fetch("a-eggs", "Eggs for Lark", "pantry-shelf", "lark", "Basket of eggs", {
          giver: "lark",
          desc: "Lark needs eggs from the pantry shelf. The icing room opens at eleven.",
        }),
        quiz(
          "a-likes",
          "Who Likes What",
          [
            [
              "Who likes a proper breakfast noticed?",
              ["Hettie", "Osric", "Pim", "Barnaby", "Lark"],
              "Hettie, at the counter.",
              "easy",
            ],
            [
              "What does Barnaby care about most?",
              ["The oven log", "Tall cakes", "Berries", "Speed", "Gossip"],
              "Barnaby keeps the log.",
              "easy",
            ],
          ],
          {
            desc: "Hettie's notes on who is who.",
            mail: mail(
              HETTIE,
              "Who likes what",
              "Mabel likes the book read. Osric likes exact weights. Pim likes being gone. I like knowing who has had breakfast. Barnaby likes the oven log, Lark likes height and Fennel likes berries.",
            ),
          },
        ),
        fetch("a-find-stain", "Find the Stain", "office-shelf", "mabel", "Magnifying glass", {
          giver: "mabel",
          desc: "Mabel cannot read the 1978 page without the glass from the office shelf.",
        }),
        fetch("a-grease", "Grease the Shaft", "shed-shelf", "osric", "Tin of grease", {
          giver: "osric",
          desc: "The sail shaft squeals. Take the tin from the oven shed up to Osric when the loft opens at noon.",
        }),
        game("a-change", "Count the Change", "spreadsheet-sum", {
          giver: "pim",
          desc: "The float for the stall is in small coins. Make it add up.",
        }),
      ],
    },
    {
      teaser: "A cake has to get up to the loft.",
      goals: [{ kind: "pp", min: 8 }],
      bonus: 19,
      news: [
        [
          MABEL,
          "The 1978 page",
          "Here is what I can read round the stain, in Gran Oona's hand:\n\n“Layers in the big oven. Hazel dowels, never metal. Put the top on where it will stand, not before. Do not let Pim drive it.”",
        ],
      ],
      main: [
        game("a-weigh", "Weigh for the Layers", "spreadsheet-sum", {
          giver: "osric",
          desc: "Weigh out four layers with Osric, to the ounce.",
        }),
        fetch("a-tin", "Bring the 1978 Tin", "cellar-shelf", "mabel", "Deep cake tin", {
          desc: "The big tin was put away in the cool cellar. Carry it up to Mabel.",
          mail: mail(
            MABEL,
            "The deep tin",
            "The 1978 tin is on the cellar shelf, the one by the far wall. It is dented. That dent has a history. Bring it up.",
          ),
        }),
        quiz(
          "a-margin",
          "What the Margin Says",
          [
            [
              "What holds the layers up?",
              ["Hazel dowels", "Metal pins", "Extra icing", "Drinking straws", "Nothing"],
              "Gran Oona: hazel dowels, never metal.",
              "easy",
            ],
            [
              "Where should the top tier go on?",
              [
                "Where the cake will stand",
                "In the big oven",
                "On the cart",
                "In the cellar",
                "Before it cools",
              ],
              "“Put the top on where it will stand, not before.”",
              "easy",
            ],
            [
              "Who must not drive it?",
              ["Pim", "Fennel", "Barnaby", "Hettie", "The vicar"],
              "Gran Oona was clear about Pim.",
              "easy",
            ],
          ],
          { giver: "mabel", desc: "Read Mabel's morning slip, then tell Mabel what it means." },
        ),
      ],
      optional: [
        game("a-buns", "The Bun Round", "coffee-run", {
          giver: "pim",
          desc: "Every door gets the right bun. Pim will not wait.",
        }),
        fetch(
          "a-berries",
          "Berries from the Yard",
          "yard-crates",
          "hettie",
          "Crate of blackberries",
          {
            giver: "fennel",
            desc: "Fennel left a crate in the yard. Hettie wants it at the counter.",
          },
        ),
        quiz(
          "a-read-around",
          "Read Around It",
          [
            [
              "The stained word is between “hazel” and “never”. What fits?",
              ["dowels", "nuts", "ladders", "syrup", "buttons"],
              "The page says hazel dowels, never metal.",
              "easy",
            ],
            [
              "A line says to bake the layers in one place. Which?",
              ["The big oven", "Both ovens", "The hearth at home", "The loft", "A tin box"],
              "“Layers in the big oven.”",
              "easy",
            ],
          ],
          {
            desc: "Work out the words under the stain from the words around it.",
            mail: mail(
              MABEL,
              "Under the stain",
              "You have the glass now, or you do not. Either way, read around it. The words next to a stain usually give it away.",
            ),
          },
        ),
        game("a-sails", "Set the Sails", "cable-connect", {
          desc: "The sail ropes are crossed. Put each on its own cleat.",
          mail: mail(
            OSRIC,
            "Ropes",
            "Someone tied the sail ropes in the dark. Set them straight when you can.",
          ),
        }),
        fetch("a-sign", "Paint the Sign", "shed-shelf", "hettie", "Pot of red paint", {
          desc: "Take the paint from the oven shed to Hettie for the stall sign.",
          mail: mail(
            HETTIE,
            "Our stall",
            "The sign says CAKE in faded letters. Fetch me the red paint from the shed.",
          ),
        }),
      ],
    },
    {
      goals: [
        { kind: "pp", min: 10 },
        { kind: "task", taskId: "a-ride" },
      ],
      bonus: 24,
      main: [
        game("a-last-layer", "The Last Layer", "stapler-timing", {
          giver: "barnaby",
          desc: "One more layer. No second chances in Barnaby's voice.",
        }),
        game("a-ice", "Ice from Memory", "meeting-memory", {
          giver: "lark",
          desc: "Lark's pattern is in Lark's head and, briefly, in yours.",
        }),
        fetch("a-cake-up", "Cake to the Loft", "icing-stand", "osric", "The fair cake", {
          desc: "Carry the cake from the icing room up to the loft, where it will stand. Mind the stair.",
          mail: mail(
            MABEL,
            "Up it goes",
            "The top goes on in the loft, where the cake will stand. Take it from the icing room to Osric. Do not hurry and do not talk.",
          ),
        }),
        talk("a-ride", "Ride Along", "pim", {
          desc: "The cake goes down the hill. Find Pim in the yard and ride with the cart.",
          mail: mail(
            PIM,
            "Cart at the gate",
            "I am not driving it, I am told. I am pushing. Come and walk the hill with me.",
          ),
        }),
      ],
      optional: [
        fetch("a-goose", "Feed the Goose", "flour-sacks", "fennel", "Scoop of grain", {
          giver: "fennel",
          desc: "Admiral will not let the cart pass unfed. Take grain from the pantry to Fennel.",
        }),
        talk("a-sweep", "Sweep the Loft", "fennel", {
          desc: "Fennel dropped leaves all over the loft. Sort out who sweeps with Fennel.",
          mail: mail(
            OSRIC,
            "Leaves",
            "There are leaves in my loft. Fennel knows about it. Please settle it.",
          ),
        }),
        talk("a-restore", "Restore the Recipe", "mabel", {
          desc: "Sit with Mabel and write the page out fair.",
          mail: mail(
            MABEL,
            "A clean copy",
            "Come to me when you have a minute. The page wants writing out again.",
          ),
        }),
        talk("a-grind", "Grind a Sack", "osric", {
          giver: "osric",
          desc: "The wind is up. Grind one sack with Osric.",
        }),
        talk("a-slice", "Sell the First Slice", "pim", {
          giver: "pim",
          desc: "Before the cart leaves, sell Pim the first slice and count the coins.",
        }),
      ],
    },
  ],
};
