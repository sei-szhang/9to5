// Scenario 1, "The Dinosaur Room" (easy): eleven crates, no instructions and a vote on a name.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const AMSEL = "Dr. Amsel";
const EIRA = "Eira";
const CELESTE = "Celeste";

export const S1 = {
  id: "dinosaur-room",
  title: "Junior Curator",
  episode: "Ep. 1: The Dinosaur Room",
  difficulty: "easy",
  gameDifficulty: "easy",
  objectDifficulty: ["easy", "easy", "easy", "easy", "easy"],
  minReputation: 0,
  start: { reputation: 45 },
  intro: {
    background:
      "The town's one dinosaur has arrived in eleven crates and no instructions. The new room opens on Friday.",
    level: "The Dinosaur Room: your first week at the museum.",
    role: "You are {player}, the Junior Curator: you carry things to where they belong and learn what they are on the way.",
    goal: "Put the skeleton together, help the town name it and open the doors on Friday. Start at your catalogue desk.",
  },
  locks: [
    {
      connectionId: "f1-door-workshop",
      unlocksOnAccept: "d-meet-dov",
      unlocksAt: { day: "mon", at: "12:00" },
    },
    {
      connectionId: "f1-door-clock-room",
      unlocksOnAccept: "d-plaque",
      unlocksAt: { day: "mon", at: "12:00" },
    },
  ],
  epics: [
    {
      id: "d-night-rounds",
      name: "Night Rounds",
      description: "Walking the galleries after dark, with Dov.",
      ending: "Dov signs you into the night book. Under “seen anything?” you write “the whale”.",
      tasks: ["d-torch", "d-walk", "d-sound"],
    },
    {
      id: "d-donor",
      name: "The Donor",
      description: "An old promise of money, with Celeste.",
      ending: "The old pledge is honored at last. The donor's granddaughter cries in a good way.",
      tasks: ["d-pledge", "d-thanks", "d-deliver"],
    },
    {
      id: "d-repairs",
      name: "Small Repairs",
      description: "Little breaks that need a steady hand, with Bruno.",
      ending: "Every small repair is written down, with what was done and how to undo it.",
      tasks: ["d-brush", "d-fern", "d-back"],
    },
  ],
  endings: {
    farewells: {
      "d-dot": [
        "gilly",
        "Speckle! Did you hear them? My ears are still ringing and I love it.",
        "I may have to share my fish tours with a dinosaur now. The fish understands. Goodbye, {first}!",
      ],
      "d-longneck": [
        "amsel",
        "Professor Longneck. Catalogue number one, new series. The scholars have already written.",
        "The children say Prof, and I have decided not to hear it. You carried that room well, {first}.",
      ],
      "d-plain": [
        "fitch",
        "Plaque says The Dinosaur. Took one nail less than the others would have.",
        "Eleven crates, no instructions, and it is standing. That's the bit I care about. Off you go.",
      ],
    },
    promptId: "naming-opinion",
    headlines: [
      [
        "d-dot",
        "Everybody Meet Speckle",
        "The plaque says Speckle. Three hundred children say it at once, very loudly.",
        1,
        1.2,
        "childrens",
      ],
      [
        "d-longneck",
        "Professor Longneck",
        "The plaque says Professor Longneck. The scholars are pleased and the children shorten it to Prof.",
        1.2,
        1,
        "scholars",
      ],
      [
        "d-plain",
        "The Dinosaur",
        "No vote was counted. The plaque says The Dinosaur, which is true, and the children call it Speckle anyway.",
        1,
        1,
      ],
    ],
    high: "Dr. Amsel gives you the key to the second drawer.",
    last: "The doors open. A very old animal looks out at a very small town.",
  },
  days: [
    {
      teaser: "Ribs today, tail tomorrow.",
      goals: [{ kind: "pp", min: 8 }],
      bonus: 19,
      news: [
        [
          AMSEL,
          "The crates, and one rule",
          "Eleven crates. Crate A holds the skull, crate B the legs, the rest the ribs and tail. One rule: nothing goes on a shelf without a label, and a label is called a plaque here when a visitor reads it.\n\nA plaque says what a thing is, how old it is and who gave it. It does not say how to feel about it.",
        ],
      ],
      main: [
        talk("d-meet-dov", "Meet Dov", "dov", {
          desc: "Dov is the night guard and knows every story. Find Dov at the front desk.",
          mail: mail(
            AMSEL,
            "Welcome, curator",
            "Before you lift anything, meet Dov at the front desk. Dov knows every story in the building and about half of them are true.",
          ),
        }),
        fetch("d-skull", "Carry the Skull", "crate-a", "fitch", "Skull", {
          desc: "Take the skull from crate A in the loading dock to Fitch in the great hall. Carry it level.",
          mail: mail(
            EIRA,
            "Crate A, signed for",
            "Crate A is in, at the loading dock, and I have signed it. Fitch wants the skull in the great hall. Do not stack anything on it.",
          ),
        }),
        fetch("d-left-leg", "Carry the Left Leg", "crate-b", "bruno", "Left leg bone", {
          giver: "eira",
          desc: "Eira has crate B open. Carry the left leg to Bruno in the workshop.",
        }),
        quiz(
          "d-plaque",
          "What a Plaque Is For",
          [
            [
              "What does a plaque tell a visitor?",
              [
                "What it is, how old and who gave it",
                "How they should feel",
                "What it cost",
                "Where to buy one",
                "Who broke it",
              ],
              "Dr. Amsel's note: what it is, how old, who gave it.",
              "easy",
            ],
            [
              "Which crate holds the skull?",
              ["Crate A", "Crate B", "Crate C", "Crate K", "Crate D"],
              "Crate A holds the skull.",
              "easy",
            ],
          ],
          {
            desc: "Two questions from Dr. Amsel's note on labels.",
            mail: mail(
              AMSEL,
              "A small test",
              "Read my note about the crates and the plaques, then answer. Only two questions.",
            ),
          },
        ),
      ],
      optional: [
        fetch("d-coffee", "Coffee for Fitch", "cafe-counter", "fitch", "Coffee", {
          giver: "fitch",
          desc: "Fitch cannot leave the ladder. Bring the coffee from the cafe counter.",
        }),
        talk("d-dust", "Dust the Whale", "bruno", {
          giver: "gilly",
          desc: "Gilly will not dust the whale jaw without advice. Ask Bruno which duster is safe.",
        }),
        fetch("d-torch", "Borrow the Torch", "front-drawer", "dov", "Torch", {
          giver: "dov",
          desc: "Dov's torch is in the front desk drawer. It is three steps away and Dov is very comfortable.",
        }),
        fetch("d-stubs", "Tickets for the Door", "crate-c", "dov", "Roll of tickets", {
          desc: "An errand across the museum: roll of tickets.",
          mail: mail(
            "Dov",
            "Tickets",
            "The opening tickets were packed in crate C by mistake. Bring them to me at the front desk, all the way, please.",
          ),
        }),
        fetch("d-napkins", "Napkins for the Dock", "cafe-counter", "eira", "Stack of napkins", {
          desc: "An errand across the museum: stack of napkins.",
          mail: mail(
            EIRA,
            "Napkins",
            "The drivers are eating at the dock with no napkins. The cafe counter has a stack.",
          ),
        }),
        fetch("d-coats", "Coats for the Office", "front-shelf", "amsel", "Armful of coats", {
          desc: "An errand across the museum: armful of coats.",
          sentAt: "15:00",
          mail: mail(
            AMSEL,
            "My coats",
            "I left two coats on the front desk bookcase. The office is cold.",
          ),
        }),
      ],
    },
    {
      teaser: "Somebody should count those bones.",
      goals: [{ kind: "pp", min: 7 }],
      bonus: 16,
      news: [
        [
          "Bruno",
          "The dig diary",
          "Miss Halloran found the animal in the Larch Quarry in 1931. She found a leg first. It rained for nine days. She kept her sandwiches in a hat to keep them dry. Read that again before anyone quizzes you.",
        ],
      ],
      main: [
        fetch("d-ribs", "Ribs to the Hall", "crate-c", "fitch", "A bundle of ribs", {
          giver: "fitch",
          desc: "Fitch wants the ribs before noon. They are in crate C in the loading dock.",
        }),
        fetch("d-tail", "The Tail in Order", "crate-d", "bruno", "Tail bones, numbered", {
          giver: "eira",
          desc: "The tail bones are numbered one to thirty. Take crate D's box to Bruno without dropping the order.",
        }),
        quiz(
          "d-diary",
          "Read the Dig Diary",
          [
            [
              "Where was the dinosaur found?",
              [
                "The Larch Quarry",
                "The harbor",
                "A farm cellar",
                "The old mill",
                "The church yard",
              ],
              "Bruno's note: the Larch Quarry, 1931.",
              "easy",
            ],
            [
              "Which bone did Miss Halloran find first?",
              ["A leg", "The skull", "A rib", "A tail bone", "A foot bone"],
              "A leg came first.",
              "easy",
            ],
            [
              "Where did Miss Halloran keep the sandwiches?",
              ["In a hat", "In the crate", "In a boot", "In a tin", "In a sock"],
              "In a hat, to keep them dry.",
              "easy",
            ],
          ],
          {
            giver: "bruno",
            desc: "Bruno wants you to know who dug this animal up, before you touch it.",
          },
        ),
      ],
      optional: [
        game("d-letters", "Sort Donor Letters", "inbox-sort", {
          giver: "celeste",
          desc: "Celeste's donor letters are one heap. Sort the thank-yous from the urgent ones.",
        }),
        talk("d-clock", "Wind the Big Clock", "dov", {
          desc: "The big clock needs winding. Ask Dov how many turns.",
          mail: mail(
            AMSEL,
            "The big clock",
            "It stopped at ten past four again. Dov knows how many turns. More than that and it sulks.",
          ),
        }),
        fetch("d-pledge", "Find the Old Pledge", "office-shelf", "celeste", "Pledge card", {
          desc: "A card in the office promises money for the dinosaur. Take it to Celeste.",
          mail: mail(
            CELESTE,
            "An old promise!",
            "Darling, I heard a card in the office bookcase promises money towards the dinosaur, from 1958. Bring it to me before someone tidies it.",
          ),
        }),
        fetch("d-straw", "Straw for the Cafe", "crate-a", "celeste", "Bundle of straw", {
          desc: "An errand across the museum: bundle of straw.",
          mail: mail(
            CELESTE,
            "Straw!",
            "Darling, I want crate straw for the cafe display. Crate A has plenty.",
          ),
        }),
        fetch("d-book", "The Visitors' Book", "front-drawer", "amsel", "Visitors' book", {
          desc: "An errand across the museum: visitors' book.",
          mail: mail(
            AMSEL,
            "The visitors' book",
            "It is in the front desk drawer. I should like to read last year's on my own desk.",
          ),
        }),
        fetch(
          "d-labels",
          "Blank Labels to the Cafe",
          "office-shelf",
          "celeste",
          "Box of blank labels",
          {
            desc: "An errand across the museum: box of blank labels.",
            mail: mail(
              CELESTE,
              "Place cards",
              "I need blank labels for place cards. The office bookcase has a box.",
            ),
          },
        ),
      ],
    },
    {
      teaser: "Almost a whole dinosaur.",
      goals: [{ kind: "pp", min: 7 }],
      bonus: 16,
      news: [
        [
          AMSEL,
          "The odd bone",
          "There is one bone that fits nowhere: flat, wide, ridged. Miss Halloran's field notes say she found a sea turtle's shell plate in the same pit and packed it with the leg by mistake. A turtle, not a dinosaur. Label it so.",
        ],
      ],
      main: [
        fetch("d-extra", "Show Bruno the Extra Bone", "crate-b", "bruno", "A flat ridged bone", {
          desc: "A bone in crate B fits nowhere. Take it to Bruno.",
          mail: mail(
            EIRA,
            "One extra",
            "Crate B has one more bone than the list. I have written “extra”. Please take it to Bruno.",
          ),
        }),
        quiz(
          "d-whose",
          "Whose Bone Is It",
          [
            [
              "What animal is the odd bone from?",
              ["A sea turtle", "Another dinosaur", "A whale", "A horse", "A very large bird"],
              "Miss Halloran packed a sea turtle's shell plate by mistake.",
              "easy",
            ],
            [
              "What does the odd bone look like?",
              [
                "Flat, wide and ridged",
                "Long and thin",
                "Round as a ball",
                "Curved like a horn",
                "Smooth and hollow",
              ],
              "Dr. Amsel's note: flat, wide, ridged.",
              "easy",
            ],
          ],
          {
            giver: "amsel",
            desc: "Dr. Amsel wants your answer before the label is printed.",
          },
        ),
        fetch("d-notes", "Find the Field Notes", "office-cabinet", "amsel", "Field notes", {
          desc: "Miss Halloran's field notes are filed in the office cabinet. Put them on Dr. Amsel's desk.",
          mail: mail(
            AMSEL,
            "The notes",
            "The original notes are in the cabinet by my desk. I have looked twice and you have young eyes.",
          ),
        }),
      ],
      optional: [
        game("d-crest", "Glue the Crest", "stapler-timing", {
          giver: "bruno",
          desc: "Bruno needs one clean press on the town crest before the glue sets.",
        }),
        game("d-bookings", "Count School Bookings", "spreadsheet-sum", {
          desc: "Find the numbers that make this week's school total.",
          mail: mail(
            CELESTE,
            "How many children?",
            "The school bookings will not add up, and I have promised a number to the press. Can you?",
          ),
        }),
        talk("d-walk", "Walk the Galleries", "dov", {
          desc: "Do the evening walk and report back to Dov.",
          mail: mail(
            "Dov",
            "Night round",
            "If you're about, walk the galleries and tell me what you saw. Nothing is a fine answer.",
          ),
        }),
        fetch("d-brush", "Fetch the Brush", "workshop-shelf", "bruno", "Soft brush", {
          desc: "Bruno's soft brush is on the workshop shelf, out of reach of the glue pot.",
          mail: mail(
            "Bruno",
            "My brush",
            "Soft brush, top of the workshop shelf. I can't put the pot down. Thank you.",
          ),
        }),
        fetch("d-nightbook", "The Old Night Book", "office-cabinet", "dov", "Night book", {
          desc: "An errand across the museum: night book.",
          mail: mail(
            "Dov",
            "The 1958 night book",
            "It's in the office cabinet. I want to see if anyone else saw the whale move.",
          ),
        }),
        fetch("d-envelopes", "Envelopes for Eira", "front-shelf", "eira", "Box of envelopes", {
          desc: "An errand across the museum: box of envelopes.",
          mail: mail(
            EIRA,
            "Envelopes",
            "I am out of envelopes. The front desk bookcase has a box.",
          ),
        }),
        fetch("d-sawdust", "Sawdust for the Desk", "crate-d", "dov", "Bag of sawdust", {
          desc: "An errand across the museum: bag of sawdust.",
          sentAt: "15:00",
          mail: mail(
            "Dov",
            "Wet step",
            "The front step is wet. There's sawdust in crate D, over at the dock.",
          ),
        }),
      ],
    },
    {
      teaser: "Doors open. Polish something.",
      goals: [{ kind: "pp", min: 13 }],
      bonus: 29,
      news: [
        [
          CELESTE,
          "Gilly's fish facts",
          "Gilly's fish notes: the gurnard walks on its fins. The sunfish likes to lie on its side at the top of the water. The whale jaw in our sea room is longer than Fitch is tall.",
        ],
      ],
      main: [
        fetch("d-rib", "Hang the Last Rib", "crate-c", "fitch", "Last rib", {
          giver: "fitch",
          desc: "One rib left, in crate C. Fitch is on the ladder.",
        }),
        quiz(
          "d-nameplaque",
          "The Name Plaque",
          [
            [
              "What goes on a plaque?",
              [
                "What it is, how old and who gave it",
                "Only the name",
                "A poem",
                "The price",
                "A joke",
              ],
              "The museum's rule for plaques.",
              "easy",
            ],
            [
              "When was the dinosaur found?",
              ["1931", "1911", "1958", "1974", "1890"],
              "In 1931, in the Larch Quarry.",
              "easy",
            ],
          ],
          {
            giver: "amsel",
            desc: "Dr. Amsel is writing the plaque and checks that you know the facts.",
          },
        ),
        game("d-light", "Light the Hall", "cable-connect", {
          desc: "The hall's lights are a knot of cables. Join them up.",
          mail: mail(
            "Fitch",
            "Lights",
            "Lighting cables in the hall are a mess. Sort them before the vote at two.",
          ),
        }),
      ],
      optional: [
        fetch("d-cake", "Cafe Cake", "cafe-counter", "celeste", "Cake", {
          desc: "Celeste wants the sample cake before the vote.",
          mail: mail(
            CELESTE,
            "Cake!",
            "The bakery sent one sample. Bring it from the counter before somebody else helps themselves.",
          ),
        }),
        quiz(
          "d-fish",
          "Fish Facts",
          [
            [
              "What can the gurnard do with its fins?",
              ["Walk", "Fly", "Dig a burrow", "Whistle", "Sing"],
              "Gilly's notes: the gurnard walks on its fins.",
              "easy",
            ],
            [
              "What is the sunfish fond of doing?",
              [
                "Lying on its side at the top",
                "Hiding in caves",
                "Jumping ashore",
                "Sleeping in mud",
                "Flying fish style leaps",
              ],
              "Gilly's notes on the sunfish.",
              "easy",
            ],
          ],
          {
            giver: "gilly",
            desc: "Gilly would like you to know two things about fish before the opening.",
          },
        ),
        game("d-thanks", "Write the Thank You", "spot-the-typo", {
          desc: "The thank-you card has a typo. Find it before it is posted.",
          mail: mail(
            CELESTE,
            "The thank you",
            "I wrote to the donor's family. Would you read it over? I spell them by ear.",
          ),
        }),
        game("d-fern", "Mend the Fern Fossil", "sudoku-4x4", {
          desc: "The fern fossil is in squares. Fit each piece once.",
          mail: mail(
            "Bruno",
            "Fern, in pieces",
            "The fern fossil came apart into squares. Every row, column and block once, and I'll glue.",
          ),
        }),
        fetch("d-tea", "Tea for the Director", "cafe-counter", "amsel", "Pot of tea", {
          desc: "An errand across the museum: pot of tea.",
          mail: mail(
            CELESTE,
            "Tea for Dr. Amsel",
            "The director has not had tea since Monday. Take a pot from the counter to the office.",
          ),
        }),
        fetch("d-bunting", "Bunting for the Cafe", "dock-shelf", "celeste", "String of bunting", {
          desc: "An errand across the museum: string of bunting.",
          mail: mail(
            CELESTE,
            "Bunting",
            "The bunting is on the dock shelf. I need it over the cafe tables.",
          ),
        }),
        fetch("d-cups", "Cups to the Dock", "cafe-counter", "eira", "Tray of cups", {
          desc: "An errand across the museum: tray of cups.",
          mail: mail(EIRA, "Cups", "Two vans at once. Bring cups from the cafe."),
        }),
      ],
      meeting: {
        id: "naming",
        title: "Naming the Dinosaur",
        from: "celeste",
        room: "great-hall",
        start: "14:00",
        end: "15:00",
        quizTitle: "What the Room Said",
        invite: [
          "Naming the dinosaur, 14:00, Great hall",
          "The town votes today. The children say Speckle. The scholars say Professor Longneck. You get a vote too, so think.",
        ],
        lines: [
          ["Celeste", "Welcome, everyone, to the naming. Two names on the board."],
          ["Gilly", "The children's name is Speckle. Speckle has a spotted coat in every drawing."],
          [
            "Dr. Amsel",
            "The scholars' name is Professor Longneck. It is, strictly, a description.",
          ],
          ["Dov", "I've been calling it Bert."],
          ["Celeste", "Bert is not on the board. Hands up, please."],
        ],
        quiz: [
          [
            "What name did the children choose?",
            ["Speckle", "Bert", "Professor Longneck", "Halloran", "Larch"],
            "Gilly said the children's name is Speckle.",
            "easy",
          ],
          [
            "Which name was Dov using?",
            ["Bert", "Speckle", "Spot", "Longneck", "Halloran"],
            "Dov had been calling it Bert.",
            "easy",
          ],
        ],
        opinion: [
          "Which name gets your vote?",
          "Speckle. The children will love it.",
          "Professor Longneck. It says what it is.",
          "I'd rather the children and scholars settle it.",
        ],
        choiceIds: ["childrens", "scholars", "abstain"],
        briefing: ["Before the vote, show me you were listening.", "Your vote, curator."],
      },
    },
    {
      goals: [
        { kind: "pp", min: 8 },
        { kind: "task", taskId: "d-open" },
      ],
      bonus: 18,
      news: [
        [
          "Dov",
          "The story of the dinosaur, short",
          "For the opening: it was found in the Larch Quarry in 1931, it came in eleven crates, and the odd bone was a turtle all along. Tell it in that order.",
        ],
      ],
      main: [
        talk("d-seat", "Seat the Director", "amsel", {
          desc: "Dr. Amsel does not sit down. Ask nicely.",
          mail: mail(
            CELESTE,
            "Seat the director",
            "Dr. Amsel is standing again. Please get them into the front chair before the choir.",
          ),
        }),
        fetch("d-lastbone", "The Last Bone", "crate-d", "fitch", "Toe bone", {
          giver: "bruno",
          desc: "One small toe bone is left in crate D. Fitch will set it in place.",
        }),
        quiz(
          "d-story",
          "Tell the Story",
          [
            [
              "How many crates did the dinosaur come in?",
              ["Eleven", "Four", "Twenty", "Seven", "Nine"],
              "Eleven crates.",
              "easy",
            ],
            [
              "What did the odd bone turn out to be?",
              ["A turtle's plate", "A second skull", "A claw", "A stone", "A broken crate"],
              "A sea turtle's shell plate.",
              "easy",
            ],
          ],
          {
            giver: "dov",
            desc: "Dov wants to hear you tell the story once, before the doors.",
          },
        ),
        talk("d-open", "Open the Doors", "celeste", {
          desc: "Everything is in place. Tell Celeste you are ready.",
          mail: mail(
            AMSEL,
            "Doors",
            "When the bones are up, tell Celeste the doors may open. You built it, you say so.",
          ),
        }),
      ],
      optional: [
        talk("d-choir", "Guide the Choir", "gilly", {
          giver: "celeste",
          desc: "The school choir is lost. Ask Gilly to guide them in by the sea room.",
        }),
        quiz(
          "d-sound",
          "The Sound in the Sea Room",
          [
            [
              "Dov heard a tapping in the sea room. Where was the window that rattled, by Dov's note?",
              [
                "Behind the whale jaw",
                "In the office",
                "At the cafe",
                "In the clock room",
                "In the workshop",
              ],
              "Dov's note: it rattles behind the whale jaw.",
              "easy",
            ],
            [
              "What did Dov use to stop it?",
              ["A folded ticket stub", "Tape", "A bone", "A scone", "A label"],
              "A folded ticket stub, wedged in the frame.",
              "easy",
            ],
          ],
          {
            desc: "Dov has solved the tapping. Read the note and confirm.",
            mail: mail(
              "Dov",
              "That tapping",
              "It's the window behind the whale jaw. Rattles. I wedged a folded ticket stub in the frame and it stopped.",
            ),
          },
        ),
        fetch("d-deliver", "Deliver It", "front-shelf", "celeste", "Gift for the donor", {
          desc: "A wrapped gift for the donor's family is at the front desk shelf.",
          mail: mail(
            CELESTE,
            "Their gift",
            "The parcel for the family is on the front desk shelf. Bring it here and I'll hand it over.",
          ),
        }),
        fetch("d-back", "Put It Back", "workshop-cabinet", "amsel", "Mended plaque", {
          desc: "The mended plaque waits in the workshop cabinet. Take it to Dr. Amsel.",
          mail: mail(
            "Bruno",
            "Done and dry",
            "The old plaque is mended and in the workshop cabinet. Put it where the director can frown at it.",
          ),
        }),
        fetch("d-flowers", "Flowers from the Van", "crate-b", "celeste", "Bunch of flowers", {
          desc: "An errand across the museum: bunch of flowers.",
          mail: mail(
            CELESTE,
            "Flowers",
            "The florist left the flowers with the crates. Crate B. Bring them before they wilt.",
          ),
        }),
        fetch("d-guests", "The Guest List", "front-drawer", "eira", "Guest list", {
          desc: "An errand across the museum: guest list.",
          mail: mail(
            EIRA,
            "Guest list",
            "I need the guest list from the front desk drawer, to tick them off.",
          ),
        }),
        fetch(
          "d-programs",
          "Programs for the Door",
          "office-cabinet",
          "dov",
          "Bundle of programs",
          {
            desc: "An errand across the museum: bundle of programs.",
            sentAt: "15:00",
            mail: mail(
              "Dov",
              "Programs",
              "The printed programs went to the office by mistake. I need them at the door.",
            ),
          },
        ),
      ],
    },
  ],
};
