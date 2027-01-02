// Scenario 1, "Gadget Monday" (medium): the week before the city parade.
import { fetch, game, mail, talk } from "../parts.mjs";

const NAN = "Nan Ledger";
const MARIGOLD = "Marigold";
const PIP = "Tuck";
const STONE = "Stone";
const FIZZ = "Dr. Fizz";
const GUST = "The Gust";
const MOTH = "Mothwing";
const CAP = "Captain Meridian";

export const S1 = {
  id: "gadget-monday",
  title: "Support Technician",
  episode: "Ep. 1: Gadget Monday",
  difficulty: "medium",
  networkStep: 0,
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "medium", "medium", "medium"],
  minReputation: 10,
  start: { reputation: 40 },
  intro: {
    background:
      "Capeside's heroes have a tower, a parade on Friday and not one gadget that behaves. The last technician left to join a quieter circus.",
    level: "Gadget Monday: the week before the parade.",
    role: "You are {player}, the Support Technician: the only person here who reads the manual.",
    goal: "Fix the gear, calm its owners and get the parade out of the door. Start at your hero hotline.",
  },
  locks: [
    { connectionId: "f3-door-testcell", unlocksAt: { day: "mon", at: "12:00" } },
    { connectionId: "f3-door-vault", unlocksAt: { day: "tue", at: "09:00" } },
  ],
  choice: {
    day: "thu",
    id: "g-lead",
    person: "meridian",
    question: "Somebody has to lead the parade, and it is your call, support. Who?",
    answers: [
      ["pip", "Tuck. That wave has been earned."],
      ["meridian", "You, Captain. It is what the city expects."],
      ["straws", "Draw straws at the fountain."],
    ],
  },
  epics: [
    {
      id: "g-exam",
      name: "Sidekick Exam",
      description: "Help Tuck pass, with Tuck.",
      ending: "Tuck passed the Sidekick Exam. The certificate has been laminated twice.",
      tasks: ["g-manual", "g-knot", "g-recommend"],
    },
    {
      id: "g-invoice",
      name: "The Invoice",
      description: "Who pays for the wall, with Nan Ledger.",
      ending: "The wall is paid for. Nobody will say by whom, and Nan has a receipt anyway.",
      tasks: ["g-bricks", "g-receipt", "g-argue"],
    },
    {
      id: "g-glory",
      name: "Old Glory",
      description: "Mothwing's first cape.",
      ending: "Mothwing's first cape hangs in the lounge, newly stitched and faintly purple.",
      tasks: ["g-oldcape", "g-stitch", "g-story"],
    },
    {
      id: "g-lamp",
      name: "Lamp Duty",
      description: "The signal lamp, properly, with The Gust.",
      ending: "The signal lamp lights on the first try. The Gust has timed it and has no notes.",
      tasks: ["g-bulb", "g-aim", "g-noon"],
    },
    {
      id: "g-visitor",
      name: "Visitor Day",
      description: "A school visit, with Marigold.",
      ending:
        "The school went home with badges, a story and only one mild electric shock, from a balloon.",
      tasks: ["g-badges", "g-chairs", "g-greet"],
    },
  ],
  endings: {
    farewells: {
      "g-pip": [
        "pip",
        "Did you see me? Did you SEE me? I did the practised wave and only dropped it once!",
        "Nobody has ever let me go first before. I'm putting you in my origin story, {first}!",
      ],
      "g-meridian": [
        "meridian",
        "My left side, my right side, every corner of Capeside. Magnificent, was I not?",
        "And not one gadget exploded near my cape. I salute you, {first}. Hold the salute. There. Lovely.",
      ],
      "g-everyone": [
        "fizz",
        "Both lanes! The traffic office has called. I have never cared so little.",
        "All of us walked, and all of my gadgets came too. You kept them working. Precisely. Mostly. Thank you!",
      ],
    },
    promptId: "g-lead",
    headlines: [
      [
        "g-pip",
        "The Sidekick Leads",
        "Tuck led the parade, waving the practised wave. Meridian walked behind and briefed nobody, happily.",
        1.2,
        1.2,
        "pip",
      ],
      [
        "g-meridian",
        "A Very Shiny Captain",
        "Captain Meridian led the parade and posed at every corner. The photographs are excellent.",
        1.0,
        1.3,
        "meridian",
      ],
      [
        "g-everyone",
        "Everyone Walks",
        "Nobody was picked to lead, so everyone walked together. It took up both lanes.",
        1.0,
        1.0,
      ],
    ],
    high: "Heroes now ask for you by name, and only sometimes by the wrong one.",
    last: "A parade went by the tower, and nothing caught fire that was not supposed to.",
  },
  days: [
    {
      teaser: "Where did that small wrench go?",
      goals: [{ kind: "pp", min: 15 }],
      bonus: 29,
      main: [
        game("g-tickets", "The Ticket Pile", "inbox-sort", {
          desc: "Forty tickets, one desk. Sort what is on fire from what only smells of it.",
          mail: mail(
            MARIGOLD,
            "Welcome! Also, tickets",
            "Welcome to Capeside, love. The tickets have piled up since Friday. Sort the urgent ones first, and come and say hello when you can.",
          ),
        }),
        game("g-lamp-fix", "Fix the Signal Lamp", "cable-connect", {
          giver: "gust",
          desc: "The Gust says the signal lamp is dark. It is on the rooftop.",
        }),
        game("g-jam", "Unjam the Cape", "copier-jam", {
          desc: "Meridian's cape went into the printer. Get it out, preferably in one piece.",
          mail: mail(
            CAP,
            "My cape is in the printer",
            "I was photocopying my cape. Do not ask. It is stuck and I have a fitting. Unjam it, support, with dignity.",
          ),
        }),
      ],
      optional: [
        game("g-toolbox", "Sort the Toolbox", "inbox-sort", {
          desc: "Forty spare parts, one drawer. Sort the urgent from the odd.",
          mail: mail(
            FIZZ,
            "My toolbox",
            "I have tipped out my toolbox. Some of it is urgent. Some of it is a sandwich.",
          ),
        }),
        fetch("g-shakes", "Shakes for Meridian", "kitchen-shelf", "meridian", "Protein shake", {
          giver: "meridian",
          desc: "Meridian wants a shake from the kitchenette, stirred heroically.",
        }),
        fetch("g-fanmail", "Fan Mail", "post-shelf", "marigold", "Sack of fan mail", {
          desc: "Carry the sack of fan mail from the post nook to Marigold.",
          mail: mail(
            MARIGOLD,
            "The post is here",
            "The fan mail is in the post nook and it is heavier than me. Would you bring it to the desk?",
          ),
        }),
        fetch("g-radios", "Charge the Radios", "radio-shelf", "marigold", "Charged radios", {
          desc: "Take the charged radios from the radio hut to Marigold.",
          mail: mail(
            STONE,
            "Radios",
            "The radios in the radio hut have been charging since Sunday. Take them to the desk. Carry them upright.",
          ),
        }),
        fetch("g-manual", "Borrow the Manual", "lab-shelf", "pip", "Gadget manual", {
          giver: "pip",
          desc: "Tuck needs the gadget manual to study. Dr. Fizz keeps it on the lab shelf.",
        }),
        fetch("g-bulb", "New Bulb", "tool-shelf", "gust", "Signal bulb", {
          desc: "The lamp needs a new bulb from the tool store, up to The Gust.",
          mail: mail(GUST, "Bulb", "Tool store. Bulb. Roof. You know the rest."),
        }),
      ],
    },
    {
      teaser: "Parade colors, mind the sprayer.",
      goals: [
        { kind: "pp", min: 13 },
        { kind: "reputation", min: 45 },
        { kind: "social", axis: "skill", min: 4 },
      ],
      pick: 2,
      bonus: 27,
      main: [
        fetch("g-wrench", "Find the Small Wrench", "parts-shelf", "fizz", "Very small wrench", {
          desc: "The shrink ray shrank the wrench. It is somewhere in the parts maze.",
          mail: mail(
            FIZZ,
            "My wrench is tiny now",
            "The shrink ray caught my wrench. It fell behind a shelf in the parts maze. Bring it to me and bring a magnifying glass.",
          ),
        }),
        game("g-unshrink", "Unshrink It", "cable-connect", {
          giver: "fizz",
          desc: "Rewire the shrink ray so it puts the wrench back to size.",
        }),
        game("g-damage", "Log the Damage", "spreadsheet-sum", {
          giver: "nan",
          desc: "Nan needs the damage totalled before anybody else breaks something.",
        }),
      ],
      optional: [
        game("g-rota", "The Patrol Rota", "calendar-tetris", {
          desc: "Fit everyone's patrols around the parade rehearsal.",
          mail: mail(
            CAP,
            "The rota",
            "Arrange the patrols so that I am free to rehearse. Others may also be considered.",
          ),
        }),
        game("g-polish", "Polish the Van", "stapler-timing", {
          giver: "pip",
          desc: "Tuck wants the hero van gleaming. One clean pass at the right moment.",
        }),
        game("g-bricks", "Count the Bricks", "spreadsheet-sum", {
          desc: "Count the bricks in the broken wall for Nan's invoice.",
          mail: mail(
            NAN,
            "How many bricks",
            "The wall in the lounge is missing a piece. Count the bricks so I can price it. Guessing is not a method.",
          ),
        }),
        game("g-badges", "Print the Badges", "copier-jam", {
          giver: "marigold",
          desc: "Visitor badges for the school trip, if the printer allows.",
        }),
      ],
    },
    {
      teaser: "Something is off in the wiring.",
      goals: [
        { kind: "pp", min: 32 },
        { kind: "reputation", min: 48 },
        { kind: "social", axis: "skill", min: 8 },
      ],
      pick: 2,
      bonus: 46,
      main: [
        fetch("g-dye", "Carry the Dye Tank", "fuel-shelf", "fizz", "Purple dye tank", {
          desc: "The parade sprayer needs dye. The tank is in the fuel cupboard.",
          mail: mail(
            FIZZ,
            "Dye",
            "The sprayer is empty and I have a theory. The dye tank is in the fuel cupboard in the vehicle bay. Do not shake it.",
          ),
        }),
        game("g-sprayer", "Reset the Sprayer", "stapler-timing", {
          giver: "stone",
          desc: "The sprayer fired on Stone's badge. Stone wants it reset.",
        }),
        talk("g-calm", "Calm the Gust", "gust", {
          giver: "gust",
          desc: "The Gust is purple and unhappy about it. Talk The Gust down.",
        }),
      ],
      optional: [
        fetch("g-cake", "Birthday Cake", "kitchen-shelf", "marigold", "Birthday cake", {
          giver: "marigold",
          desc: "It is somebody's birthday. Fetch the cake from the kitchenette.",
        }),
        game("g-audit", "Badge Audit", "spot-the-typo", {
          desc: "One badge has a misspelled hero. Find it before the parade does.",
          mail: mail(
            STONE,
            "Badge audit",
            "A badge says GUTS where it should say GUST. There may be others. Check them.",
          ),
        }),
        game("g-knot", "Practice the Knot", "stapler-timing", {
          desc: "Tuck's exam has a knot in it. Practise together.",
          mail: mail(
            PIP,
            "The knot part",
            "There is a KNOT on the exam and I keep tying myself to a chair. Practise with me?",
          ),
        }),
        fetch("g-oldcape", "Find the Old Cape", "memorial-case", "mothwing", "A faded cape", {
          giver: "mothwing",
          desc: "Mothwing's first cape is in the memorial hall case.",
        }),
        game("g-aim", "Aim the Beam", "cable-connect", {
          desc: "Point the signal lamp at the sky instead of the neighbor.",
          mail: mail(GUST, "Aim", "Lamp points at a bakery. Fix the wiring. The baker is waving."),
        }),
      ],
      meeting: {
        id: "g-parade",
        title: "Parade Planning",
        from: "meridian",
        room: "lounge",
        start: "11:00",
        end: "12:45",
        quizTitle: "The Parade Plan",
        invite: [
          "Parade planning, 11:00",
          "Lounge, eleven o'clock. I will outline the route. I will outline it standing up.",
        ],
        lines: [
          [
            "Captain Meridian",
            "Friends. The parade starts at the bakery and ends at the fountain.",
          ],
          ["The Gust", "Can it start and end at the same moment?"],
          ["Marigold", "The school joins at the library corner. There will be cake."],
          ["Stone", "Everyone wears a badge. Even the float."],
          ["Nan Ledger", "The confetti budget is two bags. Not three."],
        ],
        quiz: [
          [
            "Where does the parade end?",
            ["At the fountain", "At the bakery", "At the library", "At the vault", "At the bay"],
            "Meridian said the fountain.",
          ],
          [
            "How many bags of confetti may there be?",
            ["Two", "Three", "One", "Five", "Ten"],
            "Nan said two bags.",
          ],
        ],
        opinion: [
          "Support, any concerns about the route?",
          "Move the whole thing to the roof.",
          "Walk it once on Thursday and time it.",
          "Ask the school how far little legs go.",
        ],
        briefing: ["Let us see who was listening.", "And now your professional opinion."],
      },
    },
    {
      teaser: "Capes on. Is the parade?",
      goals: [
        { kind: "pp", min: 34 },
        { kind: "reputation", min: 59 },
        { kind: "social", axis: "skill", min: 14 },
      ],
      pick: 2,
      bonus: 48,
      main: [
        game("g-fault", "Trace the Fault", "cable-connect", {
          giver: "fizz",
          desc: "The tower went dark. Dr. Fizz needs the fault traced.",
        }),
        game("g-fuse", "The Fuse Code", "sudoku-4x4", {
          giver: "stone",
          desc: "The fuse panel is locked with a code. Stone knows half of it.",
        }),
        talk("g-reassure", "Reassure Meridian", "meridian", {
          desc: "Meridian is sitting in the dark, not posing. Talk to him.",
          mail: mail(
            MARIGOLD,
            "He's not posing",
            "The Captain is sitting in the dark lounge and he is not even posing. Something is wrong. Will you look in on him?",
          ),
        }),
      ],
      optional: [
        game("g-blackjam", "Printer by Candlelight", "copier-jam", {
          desc: "The printer jammed in the dark, naturally.",
          mail: mail(
            NAN,
            "Printer",
            "It jammed with my invoice inside. Candles are not to go near it.",
          ),
        }),
        fetch("g-keys", "Van Keys", "bay-rack", "pip", "Van keys", {
          giver: "pip",
          desc: "The van keys are on the rack in the bay. Tuck has lost them before.",
        }),
        fetch("g-receipt", "Find the Receipt", "desk-cabinet", "nan", "Wall receipt", {
          desc: "The wall receipt is in the call desk cabinet. Nan wants it.",
          mail: mail(
            NAN,
            "The receipt",
            "Somebody filed the wall receipt in the call desk cabinet, not with me. Please correct that.",
          ),
        }),
        game("g-stitch", "Stitch It", "stapler-timing", {
          desc: "Stitch Mothwing's old cape where the moths have been.",
          mail: mail(
            MOTH,
            "A few holes",
            "Moths, dear. The irony is not lost. Could you stitch it for me?",
          ),
        }),
        fetch("g-chairs", "Lay the Chairs", "parts-shelf", "marigold", "Folding chairs", {
          desc: "Folding chairs are in the parts maze. Marigold needs them downstairs.",
          mail: mail(
            MARIGOLD,
            "Chairs!",
            "The school needs somewhere to sit. The folding chairs are somewhere in the parts maze. Bring some to me?",
          ),
        }),
      ],
    },
    {
      goals: [
        { kind: "pp", min: 49 },
        { kind: "reputation", min: 64 },
        { kind: "social", axis: "skill", min: 19 },
        { kind: "task", taskId: "g-signal" },
      ],
      pick: 3,
      bonus: 58,
      main: [
        game("g-lastcape", "Last Cape", "copier-jam", {
          desc: "One more cape, one more jam. The parade cape, naturally.",
          mail: mail(
            CAP,
            "The parade cape",
            "The parade cape has entered the printer. It was an accident both times.",
          ),
        }),
        fetch("g-handout", "Hand Out Radios", "radio-shelf", "gust", "Parade radios", {
          giver: "marigold",
          desc: "Marigold asks: take the parade radios from the radio hut to The Gust.",
        }),
        game("g-signal", "Light the Signal", "cable-connect", {
          desc: "Wire the signal lamp one last time. The whole city is looking.",
          mail: mail(GUST, "Signal", "When the lamp lights, we go. Do not make me wait."),
        }),
      ],
      optional: [
        game("g-confetti", "Count the Confetti", "spreadsheet-sum", {
          desc: "Make the confetti order add up before Nan sees it.",
          mail: mail(
            MARIGOLD,
            "Confetti sums",
            "I ordered confetti twice, love. Make the numbers look calm before Nan looks.",
          ),
        }),
        talk("g-wave", "Wave", "mothwing", {
          desc: "Mothwing would like one practice wave.",
          mail: mail(MOTH, "A wave", "Come and wave at an old lady, so I know how it is done now."),
        }),
        talk("g-recommend", "Recommend Them", "meridian", {
          desc: "Put in a word for Tuck with the Captain.",
          mail: mail(
            PIP,
            "Will you say something?",
            "If the Captain asks, say I am very brave and also good with vans.",
          ),
        }),
        talk("g-argue", "Argue It Down", "nan", {
          desc: "Argue the wall invoice down, politely, with Nan.",
          mail: mail(
            CAP,
            "That invoice",
            "Nan has billed me for a wall. I was defending the wall. Please reason with her.",
          ),
        }),
        talk("g-story", "Hear the Story", "mothwing", {
          desc: "Sit with Mothwing and hear about the first parade.",
          mail: mail(
            MARIGOLD,
            "Mothwing's story",
            "Mothwing only tells the first parade story to someone who sits down. Be that someone.",
          ),
        }),
        talk("g-noon", "Test at Noon", "gust", {
          desc: "Tell The Gust the noon test of the lamp went fine.",
          mail: mail(
            STONE,
            "Noon test",
            "The lamp test is logged for noon. Inform The Gust. In person.",
          ),
        }),
        talk("g-greet", "Greet the School", "marigold", {
          desc: "The school has arrived. Greet them with Marigold.",
          mail: mail(
            MARIGOLD,
            "They're here!",
            "Thirty small people and one teacher. Come to the desk and say hello with me.",
          ),
        }),
      ],
      meeting: {
        id: "g-gonogo",
        title: "Go or No Go",
        from: "nan",
        room: "desk",
        start: "10:00",
        end: "11:45",
        quizTitle: "The Checklist",
        invite: [
          "Go or no go, 10:00",
          "Call desk, ten sharp. We decide who leads and what it costs.",
        ],
        lines: [
          ["Nan Ledger", "Item one: the insurance covers capes, not confetti."],
          ["Dr. Fizz", "The sprayer is loaded with purple. Only purple."],
          ["Stone", "The vault stays locked until the float is back."],
          ["Tuck", "I have practised my wave four hundred times."],
          ["Captain Meridian", "And if it rains, we pose wetter."],
        ],
        quiz: [
          [
            "What does the insurance cover?",
            ["Capes", "Confetti", "Cake", "The float", "Pigeons"],
            "Nan said capes, not confetti.",
          ],
          [
            "What colour is loaded in the sprayer?",
            ["Purple", "Gold", "Red", "Green", "White"],
            "Dr. Fizz said purple.",
          ],
        ],
        opinion: [
          "One last thing before we go, support?",
          "Go now and improvise the rest.",
          "Check the sprayer once more, then go.",
          "Read the checklist aloud, all of it.",
        ],
        briefing: ["Checklist first.", "Then we go."],
      },
    },
  ],
};
