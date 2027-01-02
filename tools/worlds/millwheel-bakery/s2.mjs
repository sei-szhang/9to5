// Scenario 2, "The Runaway Starter" (easy): an empty crock and floury prints.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const MABEL = "Mabel Thistle";
const HETTIE = "Hettie Bramble";
const BARNABY = "Barnaby Coil";
const FENNEL = "Fennel Ashdown";

export const S2 = {
  id: "runaway-starter",
  title: "Night Baker",
  episode: "Ep. 2: The Runaway Starter",
  difficulty: "easy",
  gameDifficulty: "easy",
  objectDifficulty: ["easy", "easy", "easy"],
  minReputation: 0,
  start: { reputation: 45 },
  intro: {
    background:
      "The crock with the hundred-year-old sourdough starter is empty. Floury prints go everywhere, and not all of them are human.",
    level: "The Runaway Starter: three nights and mornings.",
    role: "You are {player}, the night baker.",
    goal: "Find the starter before the village runs out of bread. Start at your order board.",
  },
  locks: [
    { connectionId: "f1-door-shop", unlocksOnAccept: "b-crock" },
    { connectionId: "f2-door-proving", unlocksAt: { day: "tue", at: "09:00" } },
  ],
  epics: [
    {
      id: "footprints",
      name: "Footprints",
      description: "Whose prints are they? With Fennel.",
      ending: "The prints were one slipper and two webbed feet. Fennel framed a tracing.",
      tasks: ["b-measure", "b-match", "b-catch"],
    },
    {
      id: "second-crock",
      name: "A Second Crock",
      description: "Never only one starter again, with Lark.",
      ending: "There are two crocks now. Lark's has a painted label with a heart on it.",
      tasks: ["b-scald", "b-split", "b-label"],
    },
    {
      id: "night-shift",
      name: "The Night Shift",
      description: "Run the night properly, with Barnaby.",
      ending: "Barnaby let you write the night page of the log. In ink.",
      tasks: ["b-bank", "b-ash", "b-write-up"],
    },
  ],
  choice: {
    id: "b-village",
    person: "hettie",
    day: "wed",
    question: "“The whole village is asking. What do we tell them, {first}?”",
    answers: [
      ["goose", "Blame Admiral. The goose will not mind."],
      ["truth", "The truth: it was moved somewhere warm."],
      ["nothing", "Sell the bread and say nothing."],
    ],
  },
  endings: {
    farewells: {
      "b-goose": [
        "fennel",
        "Admiral has heard the story and is not pleased. He says he was framed, mostly by flour.",
        "I speak for the goose, but I will not speak too loudly. Sleep well, night baker.",
      ],
      "b-truth": [
        "mabel",
        "I laughed so much I had to sit on the flour. A warm spot. All that fuss for a warm spot.",
        "You told it straight, {first}. The crock is yours to mind now, and the thermometer.",
      ],
      "b-quiet": [
        "barnaby",
        "Bread is back. Tastes the same. Logged it: nobody asked.",
        "You kept the oven going through three nights of nonsense. I don't say well done often. Well done.",
      ],
    },
    promptId: "b-village",
    headlines: [
      [
        "b-goose",
        "The Goose Did It",
        "The village believes every word. Admiral has been banned from the shop twice since and has been in both times.",
        1,
        1.2,
        "goose",
      ],
      [
        "b-truth",
        "It Was Only Warm Up There",
        "Mabel laughed until they had to sit down. A thermometer now hangs in the cellar.",
        1.2,
        1,
        "truth",
      ],
      [
        "b-quiet",
        "Nobody Asks About Sourdough",
        "The bread is back and tastes the same. Questions stopped at about the second bite.",
        1,
        1,
      ],
    ],
    high: "Mabel says the crock can live in your charge.",
    last: "An empty crock on Monday, a full one on Wednesday.",
  },
  days: [
    {
      teaser: "The miller may have seen something.",
      goals: [{ kind: "pp", min: 10 }],
      bonus: 22,
      main: [
        talk("b-crock", "See the Crock", "hettie", {
          desc: "Hettie found it empty. Hear it from them at the counter.",
          mail: mail(
            MABEL,
            "THE CROCK",
            "It is empty. A hundred years, and empty. I cannot talk about it yet. Hettie found it. Ask Hettie.",
          ),
        }),
        quiz(
          "b-last-night",
          "What Was Said Last Night",
          [
            [
              "Who said the crock felt cold?",
              ["Mabel", "Barnaby", "Lark", "Osric", "Pim"],
              "Mabel said it, at nine.",
              "easy",
            ],
            [
              "What did Barnaby do at ten?",
              [
                "Banked the fire",
                "Went home early",
                "Opened the gate",
                "Fed the goose",
                "Iced a cake",
              ],
              "Barnaby banked the fire at ten.",
              "easy",
            ],
            [
              "When did Lark leave?",
              ["At eight", "At nine", "At ten", "At midnight", "Lark stayed the night"],
              "Lark left at eight.",
              "easy",
            ],
          ],
          {
            desc: "Hettie wrote down everything that was said before lock-up.",
            mail: mail(
              HETTIE,
              "Last night, as I heard it",
              "Lark went home at eight. At nine Mabel said, “That crock feels cold to me.” At ten Barnaby banked the fire and said goodnight to it. That is all I heard, and I hear most things.",
            ),
          },
        ),
        fetch("b-prints", "Follow the Prints", "yard-crates", "hettie", "White goose feather", {
          desc: "The floury prints lead to the yard. Bring Hettie whatever is at the end of them.",
          mail: mail(
            HETTIE,
            "Prints!",
            "Floury prints run down the hall and out to the yard. Go and see what is at the end.",
          ),
        }),
        game("b-night-buns", "Night Buns", "stapler-timing", {
          desc: "Starter or no starter, the night buns go in.",
          mail: mail(
            BARNABY,
            "Buns at dawn",
            "Yeast buns tonight, since we have no starter. Watch the peel.",
          ),
        }),
      ],
      optional: [
        fetch("b-cocoa", "Cocoa for Mabel", "pantry-shelf", "mabel", "Tin of cocoa", {
          giver: "mabel",
          desc: "Mabel is upset and wants cocoa from the pantry.",
        }),
        quiz(
          "b-lockup",
          "The Lock-up List",
          [
            [
              "What is checked last at lock-up?",
              ["The yard gate", "The front door", "The ovens", "The windows", "The till"],
              "The list ends with the yard gate.",
              "easy",
            ],
            [
              "What is done to the fire?",
              ["It is banked", "It is put out", "It is built up", "It is left", "It is moved"],
              "Bank the fire.",
              "easy",
            ],
          ],
          {
            desc: "Barnaby's list for closing the mill.",
            mail: mail(
              BARNABY,
              "Lock-up",
              "Count the till. Shut the windows. Bank the fire. Cover the dough. Latch the front door. Then, last of all, the yard gate.",
            ),
          },
        ),
        fetch("b-measure", "Measure a Print", "office-shelf", "fennel", "Tape measure", {
          giver: "fennel",
          desc: "Fennel wants to measure a print. There is a tape on the office shelf.",
        }),
        fetch("b-scald", "Scald a Jar", "cellar-crocks", "lark", "Clean crock", {
          giver: "lark",
          desc: "Take a spare crock from the cellar to Lark, to scald.",
        }),
        game("b-bank", "Bank the Fire", "stapler-timing", {
          giver: "barnaby",
          desc: "Barnaby shows you how to bank it. Once.",
        }),
      ],
    },
    {
      teaser: "Time to look in the proving cupboard.",
      goals: [{ kind: "pp", min: 10 }],
      bonus: 22,
      news: [
        [
          BARNABY,
          "From the oven log",
          "Monday night, copied exactly:\n\n22:00 fire banked.\n22:40 cellar 4 degrees. Very cold.\n22:55 M. passed in slippers with something under their shawl. Went upstairs.\n23:10 goose.",
        ],
      ],
      main: [
        talk("b-miller", "Ask the Miller", "osric", {
          desc: "Osric was up with the sails. Ask what Osric heard.",
          mail: mail(
            HETTIE,
            "Suspect one",
            "Osric works late when there is wind. Go up and ask him. Gently.",
          ),
        }),
        quiz(
          "b-log",
          "The Oven Log",
          [
            [
              "How cold was the cellar at 22:40?",
              ["4 degrees", "14 degrees", "0 degrees", "20 degrees", "It was not noted"],
              "The log says 4 degrees.",
              "easy",
            ],
            [
              "Who passed at 22:55?",
              [
                "Someone marked M., in slippers",
                "Lark, in boots",
                "Pim, with a cart",
                "A goose",
                "Nobody",
              ],
              "M. passed in slippers, going upstairs.",
              "easy",
            ],
          ],
          { giver: "barnaby", desc: "Barnaby's log, and what it says about last night." },
        ),
        fetch("b-ribbon", "Find the Blue Ribbon", "cellar-shelf", "hettie", "Blue apron ribbon", {
          desc: "A blue ribbon was seen in the cellar. Fetch it to Hettie.",
          mail: mail(
            HETTIE,
            "A clue",
            "Osric says there is a blue ribbon by the far shelf in the cellar. Bring it to me.",
          ),
        }),
        game("b-whose", "Whose Order Was That", "meeting-memory", {
          desc: "Sort out which orders came in the night the crock went.",
          mail: mail(
            HETTIE,
            "Late orders",
            "Some slips came in late. Match them up and we will know who was about.",
          ),
        }),
      ],
      optional: [
        game("b-round", "The Bun Round", "coffee-run", {
          giver: "pim",
          desc: "Yeast buns for everyone, with apologies.",
        }),
        talk("b-alibi", "Goose Alibi", "fennel", {
          giver: "fennel",
          desc: "Fennel will vouch for Admiral. Hear the case.",
        }),
        quiz(
          "b-match",
          "Match It",
          [
            [
              "A print is flat, with a ridged sole and no toes. What made it?",
              ["A slipper", "A goose", "A cart wheel", "A boot", "A cat"],
              "A slipper leaves a flat ridged print.",
              "easy",
            ],
            [
              "Three toes and webbing between them. Whose?",
              ["The goose's", "Mabel's", "Pim's", "The cat's", "Barnaby's"],
              "Webbed prints are Admiral's.",
              "easy",
            ],
          ],
          {
            desc: "Set each print against what could have made it.",
            mail: mail(
              FENNEL,
              "Two kinds",
              "There are two kinds of print out there. Think about feet.",
            ),
          },
        ),
        game("b-split", "Split the Starter", "spreadsheet-sum", {
          desc: "Work out how much starter two crocks need, for when it turns up.",
          mail: mail(
            "Lark Fennimore",
            "Two of them",
            "When it comes home we split it. Work out the weights now.",
          ),
        }),
        fetch("b-ash", "Sweep the Ash", "shed-shelf", "barnaby", "Ash brush", {
          desc: "Fetch the brush and hand it to Barnaby.",
          mail: mail(
            BARNABY,
            "Ash",
            "Ash on the floor shows prints. Ash on the floor is also a mess. Brush, please.",
          ),
        }),
      ],
    },
    {
      goals: [
        { kind: "pp", min: 10 },
        { kind: "task", taskId: "b-tell" },
      ],
      bonus: 24,
      main: [
        fetch("b-open", "Open the Proving Cupboard", "office-shelf", "mabel", "Cupboard key", {
          desc: "The slippers went upstairs to somewhere warm. Take the key from the office to Mabel.",
          mail: mail(
            HETTIE,
            "Somewhere warm",
            "Cold cellar, slippers going up. Where is it warm? Get the key from the office and take Mabel with you.",
          ),
        }),
        game("b-feed", "Feed the Starter", "spreadsheet-sum", {
          giver: "mabel",
          desc: "It is found, and hungry. Weigh its flour and water.",
        }),
        game("b-loaf", "Bake the Morning Loaf", "stapler-timing", {
          desc: "The first sourdough loaf since Monday.",
          mail: mail(
            BARNABY,
            "Real bread",
            "It has risen. Bake it. Do not look away from it once.",
          ),
        }),
        talk("b-tell", "Tell the Village", "hettie", {
          desc: "Hettie will pass it on. Decide with Hettie how it is told.",
          mail: mail(
            MABEL,
            "Word will get out",
            "Go and see Hettie before the village makes up its own story.",
          ),
        }),
      ],
      optional: [
        game("b-apology", "Ice an Apology", "meeting-memory", {
          desc: "Admiral was accused. An iced biscuit is owed.",
          mail: mail(
            FENNEL,
            "Admiral is hurt",
            "You all looked at the goose. The goose noticed. Ice something.",
          ),
        }),
        talk("b-share", "Weigh a Share", "osric", {
          desc: "A share of starter for the mill. Agree the weight with Osric.",
          mail: mail(
            "Osric Vane",
            "A share",
            "If there is to be a second crock, I would like a third one. Come and discuss.",
          ),
        }),
        talk("b-catch", "Catch the Walker", "fennel", {
          giver: "fennel",
          desc: "Fennel knows who else walks at night.",
        }),
        talk("b-label", "Label It with Love", "lark", {
          giver: "lark",
          desc: "The new crock needs a name. Lark has opinions.",
        }),
        game("b-write-up", "Write It Up", "spot-the-typo", {
          desc: "The night's page for the log, without mistakes.",
          mail: mail(
            BARNABY,
            "The page",
            "Write it up and check it. A log with mistakes is a rumor.",
          ),
        }),
      ],
    },
  ],
};
