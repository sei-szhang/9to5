// Scenario 3, "The Villain's Intern" (hard): the new hire used to work for the other side.
import { fetch, game, mail, talk } from "../parts.mjs";
import { courier } from "./courier.mjs";

const NAN = "Nan Ledger";
const MARIGOLD = "Marigold";
const PIP = "Tuck";
const STONE = "Stone";
const FIZZ = "Dr. Fizz";
const GUST = "The Gust";
const MOTH = "Mothwing";
const CAP = "Captain Meridian";

export const S3 = {
  id: "villains-intern",
  title: "Onboarding Lead",
  episode: "Ep. 3: The Villain's Intern",
  difficulty: "hard",
  networkStep: 9,
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "hard", "hard", "hard"],
  minReputation: 20,
  start: { reputation: 30 },
  intro: {
    background:
      "Capeside has hired Robin Slate, who spent a year filing for Professor Gloom. On the first morning the toaster ray goes off by itself.",
    level: "The Villain's Intern: a new hire and a tampering.",
    role: "You are {player}, the Onboarding Lead: the new person is your responsibility.",
    goal: "Find out who is meddling with the gadgets before the team votes on Robin. Start at your hero hotline.",
  },
  epics: [
    {
      id: "v-fair",
      name: "Fair Chance",
      description: "A welcome worth the name, with Marigold.",
      ending: "Robin's welcome cake was lemon. Stone had two slices and denied the second.",
      tasks: ["v-welcome-plan", "v-findcake", "v-signatures"],
    },
    {
      id: "v-culprit",
      name: "The Real Culprit",
      description: "Follow the pattern, with Dr. Fizz.",
      ending: "Dr. Fizz now switches off the self-tuning at night, and has put up a sign about it.",
      tasks: ["v-pattern", "v-timer", "v-own"],
    },
    {
      id: "v-rivals",
      name: "Old Rivals",
      description: "Mothwing and Professor Gloom.",
      ending: "Mothwing and Professor Gloom meet on Thursdays for chess. Both cheat.",
      tasks: ["v-file", "v-call", "v-hat"],
    },
    {
      id: "v-parts",
      name: "Parts",
      description: "Count the spares, with Nan Ledger.",
      ending: "Every spare part is counted, labelled and, for the first time, present.",
      tasks: ["v-shelves", "v-spares", "v-stock"],
    },
    {
      id: "v-trust",
      name: "Trust Fall",
      description: "Robin and Tuck learn to work together.",
      ending:
        "Tuck and Robin now share the van. Tuck drives. Robin reads the map and, crucially, the manual.",
      tasks: ["v-course", "v-run", "v-debrief"],
    },
    {
      id: "v-watch",
      name: "Rooftop Watch",
      description: "Night lights, with The Gust.",
      ending: "The Gust sat still for a whole night to watch the lamp, and will not discuss it.",
      tasks: ["v-binoculars", "v-lights", "v-gustreport"],
    },
  ],
  endings: {
    farewells: {
      "v-one-of-us": [
        "mothwing",
        "Did you see Robin with that mug? Held it like it might be taken back.",
        "Somebody did that for me once, long ago. You did it for them, {first}. Fly safe.",
      ],
      "v-probation": [
        "marigold",
        "A month of Friday cakes! I've started a list, and Robin gets to choose the first.",
        "That's not a punishment and they know it. You've got a kind streak. See you, sunshine.",
      ],
      "v-lair": [
        "gust",
        "Robin's gone. Filing again. Somebody slow did that, and it was all of us.",
        "Next time, speak up before the meeting ends. You're quick enough. I've seen. Bye.",
      ],
    },
    promptId: "v-hearing-opinion",
    headlines: [
      [
        "v-one-of-us",
        "One of Us",
        "Robin was voted onto the team, got a mug with their name on it and cried only a little.",
        1.5,
        1.5,
        "for",
      ],
      [
        "v-probation",
        "Probation, With Cake",
        "Robin is on probation for a month, which at Capeside means a cake every Friday.",
        1.3,
        1.3,
        "time",
      ],
      [
        "v-lair",
        "Back to the Lair",
        "Nobody spoke up in time. Robin went back to filing for a villain, who says they are very good at it.",
        1.0,
        1.0,
      ],
    ],
    high: "Robin says you are why they stayed, and means it.",
    last: "The gadgets are quiet. Somewhere, a toaster is thinking about it.",
  },
  days: [
    {
      teaser: "The intern has a story to tell.",
      goals: [{ kind: "pp", min: 28 }],
      bonus: 42,
      main: [
        talk("v-welcome", "Welcome the Intern", "marigold", {
          giver: "marigold",
          desc: "Plan Robin's first morning with Marigold.",
        }),
        fetch("v-badge", "Issue the Badge", "desk-cabinet", "stone", "Intern badge", {
          giver: "stone",
          desc: "Robin needs a badge. Take the blank from the desk cabinet to Stone.",
        }),
        game("v-tickets", "Teach the Ticket System", "inbox-sort", {
          desc: "Show Robin how tickets are sorted by sorting them.",
          mail: mail(
            MARIGOLD,
            "Teach Robin",
            "Robin is at booth one and keen. Sort the morning tickets together so they learn how we do it.",
          ),
        }),
        game("v-toaster", "Fix the Toaster Ray", "copier-jam", {
          desc: "The toaster ray fired on its own and jammed the printer with toast.",
          mail: mail(
            FIZZ,
            "Toast",
            "The toaster ray went off by itself. The toast is in the printer. I have not ruled out anything.",
          ),
        }),
      ],
      optional: [
        fetch("v-plant", "Desk Plant", "memorial-case", "mothwing", "A small plant", {
          giver: "mothwing",
          desc: "Mothwing wants Robin to have a plant. It is in the memorial hall.",
        }),
        game("v-seats", "Who Sits Where", "meeting-memory", {
          desc: "Learn the faces so you can introduce them.",
          mail: mail(
            MARIGOLD,
            "Seating",
            "Match each face to a seat so you can steer Robin past the grumpy ones.",
          ),
        }),
        talk("v-welcome-plan", "Plan a Welcome", "pip", {
          desc: "Ask Tuck to help with a welcome.",
          mail: mail(
            MARIGOLD,
            "A proper welcome",
            "Ask Tuck to help welcome Robin. Tuck is the newest of us, so Tuck remembers.",
          ),
        }),
        game("v-shelves", "Audit the Shelves", "spreadsheet-sum", {
          desc: "Count what is on the parts shelves, for Nan.",
          mail: mail(
            NAN,
            "Shelf audit",
            "Count the parts in the maze. Then count them again. The two numbers should match.",
          ),
        }),
        courier(
          "v-courier-mon",
          "The Hiring Form",
          "loft-shelf",
          "nan",
          "Signed hiring form",
          NAN,
          "Robin's hiring form went up to the pigeon loft with the post. Payroll closes at five.",
        ),
      ],
    },
    {
      teaser: "The van and the lab need you.",
      goals: [
        { kind: "pp", min: 40 },
        { kind: "reputation", min: 35 },
      ],
      bonus: 54,
      main: [
        talk("v-hear", "Hear Stone Out", "stone", {
          desc: "Stone suspects Robin. Hear the whole case before answering.",
          mail: mail(
            CAP,
            "Stone is upset",
            "Stone has a theory and it has an appendix. Listen to it, support. I cannot.",
          ),
        }),
        game("v-lamp", "Test the Lamp", "cable-connect", {
          giver: "gust",
          desc: "The signal lamp flashed at midnight. Test its wiring.",
        }),
        game("v-count", "Check the Parts Count", "spreadsheet-sum", {
          giver: "fizz",
          desc: "Dr. Fizz's count is one remote short. Check the sum.",
        }),
        fetch("v-log", "Fetch the Log", "radio-shelf", "stone", "Radio log", {
          desc: "Take the radio log from the hut to Stone.",
          mail: mail(
            STONE,
            "The log",
            "The radio log records every signal. Bring it to me from the roof.",
          ),
        }),
      ],
      optional: [
        talk("v-lunch", "Lunch With the Intern", "pip", {
          giver: "pip",
          desc: "Tuck is having lunch with Robin and needs a third.",
        }),
        game("v-pattern", "Spot the Pattern", "sudoku-4x4", {
          desc: "Fit the misfires into a grid and see what repeats.",
          mail: mail(
            FIZZ,
            "A pattern",
            "The misfires have a shape. Put them in a grid with me, on paper.",
          ),
        }),
        game("v-course", "Set the Course", "calendar-tetris", {
          desc: "Plan a training course that Robin and Tuck can share.",
          mail: mail(
            PIP,
            "Training!",
            "Robin and I want to train together. Can you fit it in? Not during cake.",
          ),
        }),
        courier(
          "v-courier-tue",
          "The Spare Fuse",
          "cool-shelf",
          "pip",
          "Spare fuse",
          PIP,
          "The van needs the fuse from the cooling room before the garage shuts its power at five.",
        ),
      ],
      meeting: {
        id: "v-concerns",
        title: "Security Concerns",
        from: "stone",
        room: "desk",
        start: "11:00",
        end: "13:30",
        quizTitle: "Stone's Case",
        invite: ["Security concerns, 11:00", "Call desk. I have concerns. I have numbered them."],
        lines: [
          ["Stone", "One: the toaster fired at midnight. Two: the lamp did too."],
          ["Dr. Fizz", "Three: a remote is missing from my bench."],
          ["Nan Ledger", "Four: nobody has paid for the toast."],
          ["Marigold", "Robin goes home at five. They were not here at midnight."],
          ["Captain Meridian", "Then we wait for proof. Posing bravely."],
        ],
        quiz: [
          [
            "At what hour did the gadgets fire?",
            ["Midnight", "Noon", "Nine", "Five", "Dawn"],
            "Stone said midnight.",
          ],
          [
            "What is missing from the lab?",
            ["A remote", "A fuse", "A cape", "A wrench", "A lamp"],
            "Dr. Fizz said a remote.",
          ],
        ],
        opinion: [
          "Should Robin be locked out of the lab?",
          "No. Robin was not even here at night.",
          "Only the vault, until we know more.",
          "Lock everything, to be sure.",
        ],
        briefing: ["Facts first.", "Then your judgment."],
      },
    },
    {
      teaser: "The badge times are worth a look.",
      goals: [
        { kind: "pp", min: 33 },
        { kind: "reputation", min: 40 },
        { kind: "social", axis: "vibe", min: 8 },
        { kind: "social-low", axis: "skill", max: -8 },
      ],
      pick: 3,
      bonus: 47,
      main: [
        game("v-van", "Mend the Van", "stapler-timing", {
          giver: "pip",
          desc: "The van's horn honked all night and then fell off.",
        }),
        game("v-rewire", "Rewire the Lab", "cable-connect", {
          giver: "fizz",
          desc: "Something tripped every breaker in the lab.",
        }),
        game("v-locker", "Crack the Locker", "sudoku-4x4", {
          desc: "Open Robin's locker, with their leave, to clear them.",
          mail: mail(
            STONE,
            "Locker",
            "Robin says to open the locker. The code is lost. Work it out.",
          ),
        }),
        fetch("v-evidence", "Carry the Evidence", "tool-shelf", "nan", "Box of singed parts", {
          giver: "nan",
          desc: "Carry the singed parts from the tool store to Nan.",
        }),
      ],
      optional: [
        talk("v-soothe", "Soothe Meridian", "meridian", {
          giver: "meridian",
          desc: "The Captain's cape was toasted. Be kind.",
        }),
        fetch("v-findcake", "Find a Cake", "kitchen-shelf", "marigold", "A lemon cake", {
          desc: "Robin has had a hard morning. Find a cake.",
          mail: mail(
            MARIGOLD,
            "Emergency cake",
            "Robin is crying in booth one. There is a lemon cake in the kitchenette. Go.",
          ),
        }),
        game("v-file", "Read the File", "spot-the-typo", {
          giver: "mothwing",
          desc: "Mothwing's old file on Professor Gloom has mistakes in it. Find them.",
        }),
        game("v-spares", "Order Spares", "inbox-sort", {
          desc: "Sort the spare part orders by what is urgent.",
          mail: mail(
            NAN,
            "Orders",
            "The orders are in no order. Sort them so that I can pay the ones that matter.",
          ),
        }),
        fetch("v-binoculars", "Take the Binoculars", "bay-rack", "gust", "Binoculars", {
          desc: "The Gust wants binoculars for a night watch.",
          mail: mail(GUST, "Binoculars", "Bay rack. Binoculars. Roof. I am watching tonight."),
        }),
        courier(
          "v-courier-wed",
          "The Alibi Card",
          "radio-shelf",
          "stone",
          "Robin's bus ticket",
          STONE,
          "Robin's late bus ticket was left in the radio hut and proves where they were. I file at five.",
        ),
      ],
    },
    {
      teaser: "Robin's keys are on the table.",
      goals: [
        { kind: "pp", min: 48 },
        { kind: "reputation", min: 46 },
        { kind: "social", axis: "vibe", min: 12 },
        { kind: "social-low", axis: "skill", max: -12 },
      ],
      pick: 3,
      bonus: 56,
      main: [
        game("v-times", "Compare the Badge Times", "calendar-tetris", {
          desc: "Lay every badge-in over every misfire.",
          mail: mail(
            STONE,
            "Times",
            "Set the badge times beside the misfires. If they never meet, I shall say so aloud.",
          ),
        }),
        talk("v-ask-old", "Ask the Retired Hero", "mothwing", {
          giver: "mothwing",
          desc: "Mothwing has seen a self-firing toaster before.",
        }),
        fetch("v-remote", "Recover the Remote", "cool-shelf", "fizz", "The missing remote", {
          desc: "The lab remote is wedged by the shrink ray. Take it to Dr. Fizz.",
          mail: mail(
            FIZZ,
            "Found it",
            "I hear beeping from the cooling room. That is my remote. It runs the self-tuning. Oh dear.",
          ),
        }),
        game("v-note", "Spot the Forged Note", "spot-the-typo", {
          desc: "A note signed Robin spells Capeside wrong three ways. Read it closely.",
          mail: mail(
            MARIGOLD,
            "A nasty note",
            "Someone left a note signed Robin. Robin spells better than this. Check it.",
          ),
        }),
      ],
      optional: [
        game("v-patch", "Patch the Cape", "copier-jam", {
          desc: "The patched cape went through the printer. Of course.",
          mail: mail(CAP, "Again", "I was copying the patch for insurance. Free my cape."),
        }),
        game("v-timer", "Catch the Timer", "stapler-timing", {
          desc: "Stop the self-tuning timer at exactly the right moment.",
          mail: mail(
            FIZZ,
            "The timer",
            "Catch the self-tuning as it starts and we have proof. One press.",
          ),
        }),
        talk("v-call", "Call the Villain", "mothwing", {
          desc: "Sit with Mothwing while Mothwing phones Professor Gloom.",
          mail: mail(
            MARIGOLD,
            "A phone call",
            "Mothwing means to ring Gloom. Please sit nearby, with biscuits.",
          ),
        }),
        game("v-run", "Run It", "stapler-timing", {
          desc: "Run the course with Robin and Tuck. Hit the buzzer.",
          mail: mail(
            PIP,
            "Course time",
            "We are running the course! Press the buzzer when we cross. Precisely!",
          ),
        }),
        game("v-lights", "Log the Lights", "meeting-memory", {
          desc: "Match the night's light flashes to their twins.",
          mail: mail(GUST, "Flashes", "I drew every flash. Match them. I am not doing it."),
        }),
        courier(
          "v-courier-thu",
          "The Old Photograph",
          "parts-shelf",
          "nan",
          "A photograph for the hearing",
          NAN,
          "There is a photograph in the parts maze that the hearing needs, and I lock the hearing file at five.",
        ),
      ],
      meeting: {
        id: "v-hearing",
        title: "The Hearing",
        from: "meridian",
        room: "lounge",
        start: "13:00",
        end: "15:30",
        quizTitle: "The Evidence",
        invite: ["The hearing, 13:00", "Lounge. We decide about Robin. You speak first, support."],
        lines: [
          ["Captain Meridian", "The tower will now be serious."],
          ["Stone", "Robin's badge never crossed a misfire. I checked twice."],
          ["Dr. Fizz", "It was my self-tuning. It ran every midnight. I am very sorry."],
          ["Nan Ledger", "The toast is being charged to the lab."],
          ["Mothwing", "Gloom says Robin only ever filed. Very neatly."],
          ["Captain Meridian", "Then speak, support. Should Robin stay?"],
        ],
        quiz: [
          [
            "What was really firing the gadgets?",
            ["The self-tuning", "Robin", "Professor Gloom", "The pigeons", "The Gust"],
            "Dr. Fizz said the self-tuning.",
          ],
          [
            "What did Robin do for Gloom?",
            ["Filing", "Wiring", "Driving", "Cooking", "Spying"],
            "Mothwing: Robin only ever filed.",
          ],
        ],
        opinion: [
          "Your say comes first.",
          "Robin stays. I have watched them work all week.",
          "Give it a month, then vote again.",
          "I would rather not say.",
        ],
        choiceIds: ["for", "time", "quiet"],
        briefing: ["The evidence, once more.", "And now your word."],
      },
    },
    {
      goals: [
        { kind: "pp", min: 22 },
        { kind: "reputation", min: 48 },
        { kind: "social", axis: "vibe", min: 17 },
        { kind: "social-low", axis: "skill", max: -17 },
        { kind: "task", taskId: "v-introduce" },
      ],
      pick: 4,
      bonus: 36,
      main: [
        fetch("v-keys", "Hand Back the Keys", "booth2-files", "stone", "Robin's own keys", {
          giver: "stone",
          desc: "Stone is giving Robin keys. Fetch them from booth two.",
        }),
        game("v-parade", "Parade Wiring", "cable-connect", {
          desc: "Wire the float lights with Robin.",
          mail: mail(
            FIZZ,
            "Float lights",
            "Robin and I are wiring the float. Come and check us. Mostly me.",
          ),
        }),
        talk("v-introduce", "Introduce Them to Everyone", "marigold", {
          giver: "marigold",
          desc: "Walk Robin round the tower, starting with Marigold.",
        }),
      ],
      optional: [
        game("v-photo", "Group Photo", "meeting-memory", {
          desc: "Put a name to every face in the new team photo.",
          mail: mail(
            MARIGOLD,
            "Photo",
            "A new team photo! Label it for the wall. All of us, and Robin.",
          ),
        }),
        game("v-signatures", "Gather Signatures", "inbox-sort", {
          desc: "Sort the welcome card signatures that came in by mail.",
          mail: mail(
            MARIGOLD,
            "The card",
            "Everyone sent their signature separately, somehow. Sort them into the card.",
          ),
        }),
        talk("v-own", "Own Up Kindly", "fizz", {
          desc: "Help Dr. Fizz say sorry to Robin.",
          mail: mail(
            CAP,
            "An apology",
            "Fizz has written an apology with footnotes. Help make it a sentence.",
          ),
        }),
        fetch("v-hat", "Return the Hat", "costume-rack", "mothwing", "Professor Gloom's hat", {
          desc: "A villain's hat from 1971 is in the costume room. Mothwing will return it.",
          mail: mail(
            MOTH,
            "A hat",
            "I took Gloom's hat in 1971. It seems a good week to give it back.",
          ),
        }),
        fetch("v-stock", "Stock Them", "parts-shelf", "nan", "Labelled spares", {
          desc: "Take the labelled spares to Nan to be counted in.",
          mail: mail(
            NAN,
            "Stock",
            "The new spares are labelled, by Robin, in the maze. Bring them to me.",
          ),
        }),
        talk("v-debrief", "Debrief", "pip", {
          desc: "Debrief the course with Tuck.",
          mail: mail(
            STONE,
            "Debrief",
            "Tuck will not stop talking about the course. Please be the one who hears it.",
          ),
        }),
        talk("v-gustreport", "Report", "gust", {
          desc: "Tell The Gust the watch is over.",
          mail: mail(
            STONE,
            "Stand down",
            "The night watch may stand down. Tell The Gust, who has not moved.",
          ),
        }),
        courier(
          "v-courier-fri",
          "The Parade Permit",
          "loft-shelf",
          "marigold",
          "Parade permit",
          MARIGOLD,
          "The permit flew up to the pigeon loft. The town hall closes at five and so does my patience.",
        ),
      ],
    },
  ],
};
