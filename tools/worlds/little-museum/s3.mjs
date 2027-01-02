// Scenario 3, "The Shuffled Labels" (medium): every label on the wrong case, and a doubtful vase.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const AMSEL = "Dr. Amsel";
const EIRA = "Eira";
const CELESTE = "Celeste";

export const S3 = {
  id: "shuffled-labels",
  title: "Gallery Guide",
  episode: "Ep. 3: The Shuffled Labels",
  difficulty: "medium",
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "medium", "medium", "medium"],
  minReputation: 10,
  start: { reputation: 40 },
  intro: {
    background:
      "Somebody has shuffled every label. And the founder's vase, the pride of the museum, may not be what it says it is.",
    level: "The Shuffled Labels: a week of putting names back.",
    role: "You are {player}, a Gallery Guide: you put the labels right and tell visitors the truth about what they see.",
    goal: "Sort the labels, find out about the vase and give the tour on Friday. Start at your catalogue desk.",
  },
  locks: [
    {
      connectionId: "f1-door-sea-gallery",
      unlocksOnAccept: "s-whale",
      unlocksAt: { day: "mon", at: "11:00" },
    },
  ],
  epics: [
    {
      id: "s-founder",
      name: "The Founder",
      description: "Who Mr. Penrose was, with Dr. Amsel.",
      ending:
        "The founder's story is in the guide now, with the parts that are only probably true marked.",
      tasks: ["s-box", "s-letters", "s-return"],
    },
    {
      id: "s-fish",
      name: "Gilly's Fish",
      description: "Gilly's favorite gurnard and its glass eye, with Gilly.",
      ending:
        "The gurnard has both eyes again and a name. Gilly will not say it out loud, out of modesty.",
      tasks: ["s-eye", "s-fit", "s-name"],
    },
    {
      id: "s-guard",
      name: "Old Guard",
      description: "Stories that only the night guard knows, with Dov.",
      ending: "Dov's stories are written down. Most of them have dates.",
      tasks: ["s-story", "s-checkstory", "s-write"],
    },
    {
      id: "s-workshop",
      name: "The Workshop",
      description: "A plinth and a proper stand, with Fitch.",
      ending: "The new plinth does not wobble. Fitch has told everyone.",
      tasks: ["s-tacks", "s-plinth", "s-carry"],
    },
  ],
  endings: {
    farewells: {
      "s-truth": [
        "bruno",
        "A very good copy. Nan Ashdown would like that. I mended one of hers once. Lovely glue.",
        "The truth sits better than a crack you keep turning to the wall. Thank you, {first}.",
      ],
      "s-story-kept": [
        "dov",
        "The old story stays, then. I have told a few of those on night rounds myself.",
        "Bruno will come round, or he won't. Mind the third floorboard on your way out.",
      ],
      "s-ask": [
        "gilly",
        "Everyone is asking about the vase! I have had to make up a whole new tour.",
        "I tell them what we know and what we don't. You missed the meeting, but I think it turned out rather nicely.",
      ],
    },
    promptId: "vase-opinion",
    headlines: [
      [
        "s-truth",
        "A Very Good Copy",
        "The label says: made in 1911 by Nan Ashdown, a very good copy. People queue to see it.",
        1.3,
        1,
        "truth",
      ],
      [
        "s-story-kept",
        "The Founder's Favorite",
        "The label says what it always said. Visitors love it, and you avoid Bruno's eye.",
        1,
        1.3,
        "story",
      ],
      [
        "s-ask",
        "Ask Us About the Vase",
        "You missed the meeting. The label says Ask Us About the Vase, and everyone does.",
        1.1,
        1.1,
      ],
    ],
    high: "Dr. Amsel lets you write the next label alone.",
    last: "Every case has its own name back, and one old potter gets hers for the first time.",
  },
  days: [
    {
      teaser: "More labels, more trouble.",
      goals: [{ kind: "pp", min: 26 }],
      bonus: 36,
      news: [
        [
          EIRA,
          "Shuffled",
          "Every label has moved one case along or worse. The whale jaw carries “Portrait of a Gentleman”. The clock carries “Gurnard”. We fix them one room at a time.",
        ],
      ],
      main: [
        quiz(
          "s-whale",
          "Read the Whale Label",
          [
            [
              "What does the whale jaw's label say at the moment?",
              ["Portrait of a Gentleman", "Gurnard", "Founder's Vase", "Tall Clock", "Mill Lamp"],
              "Eira's note: the jaw carries Portrait of a Gentleman.",
            ],
            [
              "Which label is on the clock?",
              ["Gurnard", "Whale Jaw", "Silver Ship", "Portrait", "Silver Ship"],
              "The clock carries Gurnard.",
            ],
          ],
          {
            desc: "Read the note about the shuffle and answer.",
            mail: mail(
              AMSEL,
              "Begin with the whale",
              "Read Eira's note on the shuffle. Then tell me what is wrong with the whale.",
            ),
          },
        ),
        fetch("s-whaleback", "Return It", "cafe-counter", "gilly", "Whale label", {
          desc: "The whale's own label turned up on the cafe counter. Return it to Gilly in the sea gallery.",
          mail: mail(
            EIRA,
            "Found: one label",
            "The whale jaw's own label is propping up the cake stand on the cafe counter. Take it back to Gilly.",
          ),
        }),
        fetch("s-clocklabel", "Return the Clock Label", "clock-shelf", "dov", "Clock label", {
          desc: "The clock is wearing the label marked Gurnard. Take it to Dov.",
          mail: mail(
            "Dov",
            "Clock label",
            "That label on the clock is Gilly's. Bring it to me from the clock room shelf and I'll pass it on.",
          ),
        }),
      ],
      optional: [
        talk("s-visitors", "Visitor Questions", "dov", {
          giver: "celeste",
          desc: "A visitor wants to know if the vase is real. Ask Dov what to say.",
        }),
        talk("s-glitter", "Sweep Up Glitter", "fitch", {
          desc: "A school left glitter everywhere. Ask Fitch for a broom.",
          mail: mail(
            CELESTE,
            "Glitter",
            "Darling, the school craft session went everywhere. Borrow a broom from Fitch.",
          ),
        }),
        fetch("s-box", "Open the Family Box", "office-cabinet", "amsel", "Family papers", {
          giver: "amsel",
          desc: "Dr. Amsel wants the founder's papers out of the office cabinet.",
        }),
        game("s-tacks", "Sort the Tacks", "inbox-sort", {
          giver: "fitch",
          desc: "Fitch's tacks and pins are in one jar. Sort them by what's urgent.",
        }),
      ],
    },
    {
      teaser: "An old photo may know something.",
      goals: [
        { kind: "pp", min: 34 },
        { kind: "reputation", min: 47 },
        { kind: "social", axis: "vibe", min: 8 },
        { kind: "social-low", axis: "power", max: -6 },
      ],
      pick: 2,
      bonus: 44,
      news: [
        [
          "Bruno",
          "Which date fits",
          "The dates: the tall clock was made in 1802. The silver cup is 1890. The museum was founded by Augustus Penrose in 1911. The gurnard was stuffed in 1927.",
        ],
      ],
      main: [
        fetch("s-three", "Three More Labels", "workshop-cabinet", "eira", "Three labels", {
          giver: "eira",
          desc: "Three labels wait in the workshop cabinet. Take them to Eira.",
        }),
        quiz(
          "s-date",
          "Which Date Fits",
          [
            [
              "When was the museum founded?",
              ["1911", "1802", "1890", "1927", "1958"],
              "Founded by Penrose in 1911.",
            ],
            [
              "What was made in 1802?",
              ["The tall clock", "The silver cup", "The gurnard", "The vase", "The portrait"],
              "The tall clock.",
            ],
            ["When was the gurnard stuffed?", ["1927", "1911", "1890", "1802", "1974"], "1927."],
          ],
          {
            giver: "bruno",
            desc: "Bruno will not let you reattach a label without checking the dates.",
          },
        ),
        game("s-reprint", "Reprint the List", "spot-the-typo", {
          giver: "amsel",
          desc: "Read the new list against the old. One entry has a typo.",
        }),
        talk("s-tour", "Tour the School", "celeste", {
          giver: "celeste",
          desc: "A school is coming. Tell Celeste you'll take the tour.",
        }),
      ],
      optional: [
        game("s-drawers", "Match the Drawers", "meeting-memory", {
          desc: "Find the drawer for each mislaid object.",
          mail: mail(EIRA, "Drawers", "The small objects are in the wrong drawers. Match them."),
        }),
        fetch("s-eye", "Find the Glass Eye", "sea-case", "fitch", "Glass eye", {
          giver: "gilly",
          desc: "The gurnard's glass eye rolled into the case. Bring it to Fitch.",
        }),
      ],
    },
    {
      teaser: "Time to compare the marks.",
      goals: [
        { kind: "pp", min: 32 },
        { kind: "reputation", min: 51 },
        { kind: "social", axis: "vibe", min: 10 },
        { kind: "social-low", axis: "power", max: -8 },
      ],
      pick: 2,
      bonus: 42,
      news: [
        [
          AMSEL,
          "About 1911",
          "The vase was given by Mr. Penrose as a court piece from the 1700s. The founding year is 1911. Under the base there are two letters scratched in the glaze: N and A.",
        ],
        [
          "Dov",
          "The letters",
          "Nan Ashdown was the town potter in 1911. She signed everything N.A. Penrose's receipt book is in the office. That is all I know.",
          "10:00",
        ],
      ],
      main: [
        fetch("s-lens", "Borrow the Lens", "workshop-shelf", "amsel", "Magnifying lens", {
          giver: "bruno",
          desc: "Take Bruno's lens to Dr. Amsel to look under the vase.",
        }),
        quiz(
          "s-photo",
          "What the Photo Shows",
          [
            [
              "What two letters are under the vase?",
              ["N and A", "A and P", "P and N", "B and R", "H and M"],
              "Dr. Amsel: N and A.",
            ],
            [
              "Who was Nan Ashdown?",
              [
                "The town potter",
                "The first director",
                "A donor's daughter",
                "A night guard",
                "The cafe owner",
              ],
              "Dov's note: the town potter in 1911.",
            ],
          ],
          {
            desc: "The old photograph of the great hall shows the vase. Answer from what you know.",
            mail: mail(
              AMSEL,
              "The photograph",
              "Look at the old photograph in the great hall and read my note and Dov's. Then answer.",
            ),
          },
        ),
        talk("s-ask", "Ask About 1911", "gilly", {
          giver: "dov",
          desc: "Dov thinks Gilly's grandmother knew Nan. Ask Gilly.",
        }),
        fetch("s-receipt", "Fetch the Receipt", "office-shelf", "amsel", "Old receipt", {
          desc: "Penrose's receipt book is on the office shelf. Take the 1911 receipt to Dr. Amsel.",
          mail: mail(
            "Dov",
            "Receipt book",
            "Office shelf, blue spine. Find the 1911 page and take it to the director.",
          ),
        }),
      ],
      optional: [
        game("s-glaze", "Glaze Chart", "sudoku-4x4", {
          desc: "Fill the glaze chart so each color appears once per row and column.",
          mail: mail(
            "Bruno",
            "Glaze chart",
            "The glaze chart is half empty. Once per row, column and block.",
          ),
        }),
        game("s-orders", "Cafe Orders", "coffee-run", {
          giver: "celeste",
          desc: "Celeste's donors are in the cafe and all want different things.",
        }),
        quiz(
          "s-letters",
          "Read the Letters",
          [
            [
              "In the founder's letter, what did he ask Nan to make?",
              [
                "A copy of a court vase",
                "A clock",
                "A teapot",
                "A bust of himself",
                "A painted sign",
              ],
              "The letter asks for a copy of a court vase.",
            ],
            [
              "What did he pay, by the letter?",
              [
                "Three pounds",
                "A hundred pounds",
                "Nothing",
                "A sack of flour",
                "Twelve shillings",
              ],
              "Three pounds.",
            ],
          ],
          {
            desc: "Read the founder's letter and answer.",
            mail: mail(
              AMSEL,
              "A letter from 1911",
              "The founder wrote: “Dear Miss Ashdown, could you make me a copy of a court vase I saw in a book? I will pay three pounds and keep it very quiet.”",
            ),
          },
        ),
        talk("s-story", "Hear a Story", "dov", {
          desc: "Dov has a story about the founder. Go and hear it.",
          mail: mail(
            "Dov",
            "Story time",
            "Come by the desk. I've got one about Penrose and a goose.",
          ),
        }),
        game("s-plinth", "Build a Plinth", "stapler-timing", {
          desc: "One clean press to set the plinth top.",
          mail: mail("Fitch", "Plinth", "Come and set the top. One press. Don't miss."),
        }),
      ],
    },
    {
      teaser: "Your tour starts soon.",
      goals: [
        { kind: "pp", min: 38 },
        { kind: "reputation", min: 48 },
        { kind: "social", axis: "vibe", min: 13 },
        { kind: "social-low", axis: "power", max: -10 },
      ],
      pick: 2,
      bonus: 48,
      news: [
        [
          "Bruno",
          "The marks",
          "The court mark is a crane in a square. Our vase has no crane. It has N.A. A court vase weighs more than this one, too.",
        ],
      ],
      main: [
        quiz(
          "s-marks",
          "Compare the Marks",
          [
            [
              "What is the true court mark?",
              ["A crane in a square", "Two letters, N and A", "A star", "A leaf", "A horseshoe"],
              "Bruno: a crane in a square.",
            ],
            [
              "What did Bruno say about weight?",
              [
                "A court vase weighs more",
                "A court vase weighs less",
                "They weigh the same",
                "Weight tells nothing",
                "A court vase is hollow",
              ],
              "A court vase weighs more.",
            ],
          ],
          {
            giver: "bruno",
            desc: "Bruno has the two marks side by side. Say which is which.",
          },
        ),
        game("s-proof", "Put the Proof Together", "calendar-tetris", {
          desc: "Lay out the proof so nothing overlaps.",
          mail: mail(
            AMSEL,
            "The proof",
            "Lay the receipt, the letter and the marks in order for the meeting.",
          ),
        }),
        fetch("s-show", "Show the Director", "dock-shelf", "eira", "Proof folder", {
          desc: "Take the proof folder from the dock shelf to Eira, who files it for the director.",
          mail: mail(
            EIRA,
            "Proof folder",
            "The folder is on the dock shelf. Bring it here and I'll number every page.",
          ),
        }),
      ],
      optional: [
        fetch("s-donors", "Feed the Donors", "cafe-counter", "celeste", "Plate of buns", {
          giver: "celeste",
          desc: "The donors are restless. Bring buns from the cafe counter.",
        }),
        game("s-notes", "Guide's Notes", "inbox-sort", {
          desc: "Put your tour notes in order of what must be said.",
          mail: mail(
            "Gilly",
            "Your notes",
            "Your tour notes are all over the place. Put first things first.",
          ),
        }),
        game("s-fit", "Fit It", "stapler-timing", {
          desc: "Set the glass eye with one gentle press.",
          mail: mail(
            "Fitch",
            "The eye",
            "Eye is here. One gentle press, or the gurnard goes cross-eyed.",
          ),
        }),
        quiz(
          "s-checkstory",
          "Check the Story",
          [
            [
              "In Dov's story, what did the goose do?",
              [
                "Sat on the founder's hat",
                "Flew through the window",
                "Ate the receipt",
                "Swam in the fountain",
                "Chased the director",
              ],
              "Dov's note: the goose sat on the hat.",
            ],
            [
              "When did Dov say it happened?",
              ["1913", "1911", "1931", "1958", "1927"],
              "Dov dates it 1913.",
            ],
          ],
          {
            desc: "Dov told you a goose story. Check the facts.",
            mail: mail(
              "Dov",
              "The goose, written down",
              "1913. The goose sat on Penrose's hat at the opening of the fish room. I'll swear to it.",
            ),
          },
        ),
      ],
      meeting: {
        id: "vase",
        title: "The Vase Question",
        from: "amsel",
        room: "office",
        start: "14:15",
        end: "14:45",
        quizTitle: "What Was Said About the Vase",
        invite: [
          "The vase question, 14:15, Office",
          "The label must be printed today. Come and say what you think it should say.",
        ],
        lines: [
          [
            "Dr. Amsel",
            "The vase. Donor's pride, visitors' favorite, and possibly made down the road.",
          ],
          ["Bruno", "Not possibly. N.A. under the foot."],
          ["Celeste", "Our biggest donor stands under it and cries. Think about that."],
          ["Dov", "Nan would have liked to be on a label."],
          ["Dr. Amsel", "Guide, you will say it to the public. What goes on it?"],
        ],
        quiz: [
          [
            "Who worried about the biggest donor?",
            ["Celeste", "Bruno", "Dov", "Gilly", "Eira"],
            "Celeste raised the donor.",
          ],
          [
            "What did Dov say about Nan?",
            [
              "She would have liked to be on a label",
              "She moved away",
              "She hated vases",
              "She was never paid",
              "He never met her",
            ],
            "Dov said so.",
          ],
        ],
        opinion: [
          "What should the label say?",
          "The truth: a fine copy by Nan Ashdown.",
          "Keep the founder's story as it was.",
          "Leave the question open for now.",
        ],
        choiceIds: ["truth", "story", "open"],
        briefing: ["First, tell me what you heard.", "Your answer, guide."],
      },
    },
    {
      goals: [
        { kind: "pp", min: 30 },
        { kind: "reputation", min: 54 },
        { kind: "social", axis: "vibe", min: 15 },
        { kind: "social-low", axis: "power", max: -12 },
        { kind: "task", taskId: "s-give" },
      ],
      pick: 3,
      bonus: 40,
      news: [
        [
          "Gilly",
          "For the last tour",
          "Visitors ask: is the gurnard real? Yes, real skin, stuffed in 1927. Is it friendly? Say yes.",
        ],
      ],
      main: [
        game("s-label", "Write the New Label", "spot-the-typo", {
          desc: "Read the new label for errors before it is printed.",
          mail: mail(AMSEL, "The label", "One letter is wrong in the label I wrote. Find it."),
        }),
        fetch("s-place", "Place It", "office-cabinet", "amsel", "New label", {
          giver: "fitch",
          desc: "Take the printed label to Dr. Amsel to set in the case.",
        }),
        quiz(
          "s-visitor",
          "Answer the Visitor",
          [
            [
              "A visitor asks if the gurnard is real. What do you say?",
              [
                "Yes, real skin, stuffed in 1927",
                "No, it is wax",
                "It is a toy",
                "Nobody knows",
                "Only on Sundays",
              ],
              "Gilly's note: real skin, stuffed in 1927.",
            ],
            [
              "Who made the vase?",
              ["Nan Ashdown", "Augustus Penrose", "The court potters", "Miss Halloran", "Bruno"],
              "Nan Ashdown, the town potter.",
            ],
          ],
          {
            giver: "gilly",
            desc: "A visitor has questions, and Gilly wants to hear your answers.",
          },
        ),
        talk("s-give", "Give the Tour", "celeste", {
          desc: "The tour is ready. Tell Celeste.",
          mail: mail(
            CELESTE,
            "The tour!",
            "Visitors at the door. Tell me when you're ready and I'll ring the little bell.",
          ),
        }),
      ],
      optional: [
        talk("s-bell", "Ring the Bell", "dov", {
          desc: "Ask Dov to ring the closing bell.",
          mail: mail("Dov", "The bell", "Want me to ring it? Come and ask properly."),
        }),
        fetch("s-carry", "Carry It Through", "hall-cabinet", "fitch", "Vase stand", {
          desc: "Carry the new vase stand from the hall cabinet to Fitch.",
          mail: mail(
            "Fitch",
            "The stand",
            "The stand is in the hall cabinet. I want it under the vase by ten.",
          ),
        }),
        talk("s-name", "Name the Fish", "gilly", {
          desc: "Help Gilly name the gurnard.",
          mail: mail("Gilly", "A name!", "It's time. Come and help me name the gurnard."),
        }),
        game("s-write", "Write It Down", "spot-the-typo", {
          desc: "Proof Dov's stories for the archive.",
          mail: mail(
            "Dov",
            "My stories",
            "Typed them up. Check the spelling, I did it with two fingers.",
          ),
        }),
        fetch("s-return", "Return the Box", "crate-a", "celeste", "Family box", {
          desc: "The founder's family box is packed in crate A. Take it to Celeste, who will hand it back.",
          mail: mail(
            CELESTE,
            "Their box",
            "The founder's family want their box back. It is packed in crate A. Would you bring it to me?",
          ),
        }),
      ],
    },
  ],
};
