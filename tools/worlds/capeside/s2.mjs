// Scenario 2, "Secret Identities" (hard): a reporter is in the tower all week.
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

export const S2 = {
  id: "secret-identities",
  title: "Records Clerk",
  episode: "Ep. 2: Secret Identities",
  difficulty: "hard",
  networkStep: 9,
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "hard", "hard", "hard"],
  minReputation: 20,
  start: { reputation: 30 },
  intro: {
    background:
      "Dana Quill of the Capeside Courant has a visitor pass for one week. Every hero in the tower has a day job, a neighbor and a reason to keep both.",
    level: "Secret Identities: a reporter in the building.",
    role: "You are {player}, the Records Clerk: everything with a real name on it is yours.",
    goal: "Get through Friday's deadline without a mask slipping. Start at your hero hotline.",
  },
  epics: [
    {
      id: "s-alibis",
      name: "Alibis",
      description: "One story each, with Marigold.",
      ending: "Every hero now has an alibi. Three of them involve pottery.",
      tasks: ["s-stories", "s-agree", "s-deliver"],
    },
    {
      id: "s-decoy",
      name: "Decoy",
      description: "A fake hero, with Dr. Fizz.",
      ending: "The decoy is still waving from the balcony. It has its own fan mail.",
      tasks: ["s-build", "s-voice", "s-walk"],
    },
    {
      id: "s-diary",
      name: "Mothwing's Secret",
      description: "An old diary, with Mothwing.",
      ending: "Mothwing's diary is in the vault, where Mothwing can read it on Sundays.",
      tasks: ["s-diary-find", "s-closed", "s-lock"],
    },
    {
      id: "s-paper",
      name: "Paper Trail",
      description: "Invoices with names on them, with Nan Ledger.",
      ending:
        "No invoice in the tower names a person. Several name a suspicious quantity of spandex.",
      tasks: ["s-invoices", "s-rows", "s-file"],
    },
    {
      id: "s-lookout",
      name: "Lookout",
      description: "A quiet camera, with Stone.",
      ending: "Stone's log shows every visit, to the minute, and Stone is very content.",
      tasks: ["s-camera", "s-hours", "s-report"],
    },
    {
      id: "s-shift",
      name: "Sidekick Shift",
      description: "Cover for Tuck.",
      ending: "Tuck got a whole day off and spent it at the tower.",
      tasks: ["s-cover", "s-errand", "s-secret"],
    },
  ],
  endings: {
    farewells: {
      "s-decoy-won": [
        "nan",
        "A cardboard hero on the front of the Courant. I have entered it under expenses.",
        "Cheapest week of security we ever had. Hand your receipts in before you go, {first}.",
      ],
      "s-profile": [
        "marigold",
        "They printed the birthday cakes! No names, no masks, and a lovely bit about the icing.",
        "You let people see we're nice without seeing who we are. Take a slice, sunshine.",
      ],
      "s-frontpage": [
        "stone",
        "Front page. There is an arrow. The arrow is large.",
        "Badges were worn where they could be seen. Masks too, mostly. You may go. Return the pass.",
      ],
    },
    promptId: "s-damage-opinion",
    headlines: [
      [
        "s-decoy-won",
        "Nobody Saw a Thing",
        "The Courant ran a large photo of a cardboard hero and a smaller one of a pigeon.",
        1.5,
        1.2,
        "decoy",
      ],
      [
        "s-profile",
        "A Friendly Profile",
        "The Courant ran a warm piece about a tower that bakes on birthdays. No names, no masks.",
        1.2,
        1.5,
        "truth",
      ],
      [
        "s-frontpage",
        "Front Page",
        "The story ran on the front page, with a lot of guessing and one very large arrow.",
        1.0,
        1.0,
      ],
    ],
    high: "Nobody in the tower says your name without lowering their voice, out of respect.",
    last: "The reporter's pass went in the drawer, and everyone took their masks off to eat.",
  },
  days: [
    {
      teaser: "Civvies on, masks out of sight.",
      goals: [{ kind: "pp", min: 40 }],
      bonus: 54,
      main: [
        game("s-mail", "Sort the Clearance Mail", "inbox-sort", {
          desc: "Some of this mail has real names on it. Find those first.",
          mail: mail(
            STONE,
            "Clearance mail",
            "The mail has piled up and the reporter arrives at ten. Sort it. Anything with a real name is urgent.",
          ),
        }),
        fetch("s-album", "Hide the Photo Album", "memorial-case", "stone", "Photo album", {
          desc: "Take the unmasked photo album from the memorial hall to Stone.",
          mail: mail(
            MARIGOLD,
            "The album!",
            "The photo album with everyone UNMASKED is out in the memorial hall. Please take it to Stone before someone reads it.",
          ),
        }),
        talk("s-warn", "Warn Meridian", "meridian", {
          giver: "meridian",
          desc: "Tell the Captain there is a reporter, and no, not for a photo.",
        }),
        game("s-roster", "Redact the Roster", "spot-the-typo", {
          desc: "Black out the real names on the roster and leave the rest right.",
          mail: mail(
            NAN,
            "The roster",
            "The roster lists everyone's surname. Redact it, and do not introduce new typos while you are at it.",
          ),
        }),
      ],
      optional: [
        fetch("s-badge", "Guest Badge", "desk-cabinet", "stone", "Guest badge", {
          giver: "stone",
          desc: "The reporter needs a guest badge from the call desk cabinet.",
        }),
        game("s-tea", "Tea for the Visitor", "coffee-run", {
          giver: "marigold",
          desc: "Take the visitor's order. Keep them in the armchair.",
        }),
        talk("s-stories", "Collect the Stories", "gust", {
          desc: "Ask The Gust where The Gust was on Saturdays, for the alibi.",
          mail: mail(
            MARIGOLD,
            "Stories straight",
            "Everyone needs one story for their weekends. Start with The Gust, who talks too fast to lie well.",
          ),
        }),
        fetch("s-invoices", "Pull the Invoices", "booth2-files", "nan", "Invoices with names", {
          desc: "Pull the named invoices from booth two for Nan.",
          mail: mail(
            NAN,
            "Invoices",
            "Booth two holds every invoice with a home address on it. Bring them to me before they are read aloud.",
          ),
        }),
        courier(
          "s-courier-mon",
          "The Visitor Form",
          "parts-shelf",
          "marigold",
          "Signed visitor form",
          MARIGOLD,
          "The visitor's form went astray in the parts maze, love. I must have it before five, or the pass lapses.",
        ),
      ],
    },
    {
      teaser: "That trophy can't stay where it is.",
      goals: [
        { kind: "pp", min: 45 },
        { kind: "reputation", min: 36 },
      ],
      bonus: 59,
      main: [
        fetch("s-civvies", "Carry the Civvies", "costume-rack", "pip", "Bag of ordinary clothes", {
          giver: "pip",
          desc: "Tuck needs the everyday clothes from the costume room. Quietly.",
        }),
        game("s-faces", "Match Names to Masks", "meeting-memory", {
          giver: "nan",
          desc: "Nan needs to know which mask belongs to which file, without writing it down.",
        }),
        talk("s-prep", "Prep the Gust", "gust", {
          giver: "gust",
          desc: "The Gust has a cover job as a courier. Rehearse it.",
        }),
        game("s-blur", "Blur the Footage", "cable-connect", {
          desc: "Rewire the lobby camera so faces come out soft.",
          mail: mail(
            STONE,
            "The camera",
            "The reporter has seen our door camera. Rewire it so that faces come out blurred.",
          ),
        }),
      ],
      optional: [
        fetch("s-glasses", "Lost Glasses", "lab-shelf", "fizz", "Disguise glasses", {
          giver: "fizz",
          desc: "Dr. Fizz's disguise is a pair of glasses, and they are lost.",
        }),
        fetch("s-build", "Build a Decoy", "parts-shelf", "fizz", "Decoy parts", {
          desc: "Fetch parts from the maze for a decoy hero.",
          mail: mail(
            FIZZ,
            "Decoy",
            "I will build a fake hero. It will be beautiful and empty. Bring me the parts from the maze.",
          ),
        }),
        game("s-camera", "Set the Camera", "cable-connect", {
          desc: "Set up a lookout camera on the rooftop stairs.",
          mail: mail(
            STONE,
            "A lookout",
            "One more camera, on the rooftop door. For our eyes only.",
          ),
        }),
        courier(
          "s-courier-tue",
          "The Spare Mask",
          "radio-shelf",
          "marigold",
          "Spare mask",
          MARIGOLD,
          "A spare mask is by the radio up top. Bring it down to me, the cleaners come at five.",
        ),
      ],
      meeting: {
        id: "s-cover",
        title: "Cover Briefing",
        from: "stone",
        room: "lounge",
        start: "13:00",
        end: "15:30",
        quizTitle: "Cover Stories",
        invite: ["Cover briefing, 13:00", "Lounge. Bring your story. Do not bring your name."],
        lines: [
          ["Stone", "The reporter may see the lounge, the desk and the roof. Not the vault."],
          ["Marigold", "If asked, we are a catering company."],
          ["Nan Ledger", "Our cover invoices say catering. Please do not order capes."],
          ["Tuck", "I am a dog walker. I have no dog."],
          ["The Gust", "I deliver things. Fast. Keep it short."],
        ],
        quiz: [
          [
            "What does the tower claim to be, if asked?",
            ["A catering company", "A theatre", "A post office", "A gym", "A school"],
            "Marigold said catering.",
          ],
          [
            "What may the reporter not see?",
            ["The vault", "The lounge", "The desk", "The roof", "The kitchenette"],
            "Stone said not the vault.",
          ],
        ],
        opinion: [
          "The weakest story in the room. Whose?",
          "Tuck's. Borrow a dog today.",
          "The Gust's. Nobody is that quick.",
          "All of them. Rehearse again.",
        ],
        briefing: ["A short check of the stories.", "Then your honest view."],
      },
    },
    {
      teaser: "Somebody has been printing.",
      goals: [
        { kind: "pp", min: 40 },
        { kind: "reputation", min: 41 },
        { kind: "social", axis: "rules", min: 10 },
        { kind: "social", axis: "vibe", min: 10 },
      ],
      pick: 3,
      bonus: 54,
      main: [
        fetch(
          "s-trophy",
          "Move the Trophy",
          "memorial-case",
          "mothwing",
          "Trophy with a real name",
          {
            giver: "mothwing",
            desc: "The old trophy has a surname on it. Carry it out of sight.",
          },
        ),
        game("s-lockfix", "Fix the Door Lock", "sudoku-4x4", {
          giver: "stone",
          desc: "The lock on the private door has forgotten its code.",
        }),
        game("s-plaque", "Rewrite the Plaque", "spot-the-typo", {
          desc: "The new plaque must say nothing true, spelled correctly.",
          mail: mail(
            MOTH,
            "The plaque",
            "The hall plaque names my old street. Write a new one, and spell it properly.",
          ),
        }),
        talk("s-distract", "Distract at Reception", "marigold", {
          giver: "marigold",
          desc: "Help Marigold keep the reporter talking about cake.",
        }),
      ],
      optional: [
        game("s-shred", "Shred Day", "stapler-timing", {
          desc: "Feed the old timesheets to the shredder, one clean press at a time.",
          mail: mail(
            NAN,
            "Shred day",
            "Old timesheets, real names. You know where the shredder is. So, soon, will they.",
          ),
        }),
        game("s-agree", "Make Them Agree", "sudoku-4x4", {
          desc: "Fit three heroes' weekend stories together with no clashes.",
          mail: mail(
            MARIGOLD,
            "Clashing stories",
            "Two of them were at the same pottery class. It was not the same class. Make it fit.",
          ),
        }),
        fetch("s-diary-find", "Find the Diary", "costume-rack", "mothwing", "An old diary", {
          desc: "Mothwing's diary is somewhere in the costume room.",
          mail: mail(
            MOTH,
            "My diary",
            "I hid a diary in a cape pocket in 1971. Do fetch it before the reporter does.",
          ),
        }),
        game("s-rows", "Rename the Rows", "spreadsheet-sum", {
          desc: "Replace names with numbers and keep the totals right.",
          mail: mail(
            NAN,
            "Rows",
            "The ledger rows are named after people. Number them, and check they still add up.",
          ),
        }),
        game("s-cover-desk", "Cover the Desk", "inbox-sort", {
          giver: "pip",
          desc: "Tuck is rehearsing a cover job. Take Tuck's pile.",
        }),
        courier(
          "s-courier-wed",
          "The Proof Sheet",
          "fuel-shelf",
          "gust",
          "Photo proof sheet",
          GUST,
          "Proof sheet in the fuel cupboard. Faces on it. Get it to me before five.",
        ),
      ],
    },
    {
      teaser: "One day left to keep the secret.",
      goals: [
        { kind: "pp", min: 54 },
        { kind: "reputation", min: 47 },
        { kind: "social", axis: "rules", min: 14 },
        { kind: "social", axis: "vibe", min: 14 },
      ],
      pick: 3,
      bonus: 68,
      main: [
        game("s-printer", "Find Who Printed It", "copier-jam", {
          desc: "A page with real names jammed halfway. See what the printer remembers.",
          mail: mail(
            CAP,
            "A page is loose",
            "Someone printed our roster and half of it is inside the printer. Extract it, support.",
          ),
        }),
        game("s-logs", "Check the Logs", "spreadsheet-sum", {
          giver: "nan",
          desc: "Add up the print counts and find the extra page.",
        }),
        talk("s-ask-pip", "Ask Tuck Gently", "pip", {
          giver: "pip",
          desc: "Tuck printed something yesterday. Ask without frightening Tuck.",
        }),
        fetch("s-page", "Fetch the Page", "radio-shelf", "stone", "The printed page", {
          desc: "The missing page blew up to the roof. Take it to Stone.",
          mail: mail(GUST, "Page on roof", "Paper by the radio. Flapping. Names on it. Yours now."),
        }),
      ],
      optional: [
        fetch("s-pigeons", "Feed the Pigeons", "fuel-shelf", "gust", "Bag of seed", {
          giver: "gust",
          desc: "The Gust's backup messengers are hungry. Seed is in the fuel cupboard.",
        }),
        game("s-voice", "Wire Its Voice", "cable-connect", {
          desc: "Give the decoy a heroic voice.",
          mail: mail(
            FIZZ,
            "A voice",
            "The decoy needs a voice. Deep, confident and saying nothing. Wire it.",
          ),
        }),
        talk("s-closed", "Keep It Closed", "mothwing", {
          desc: "Promise Mothwing the diary stays shut.",
          mail: mail(
            STONE,
            "The diary",
            "Mothwing worries somebody will read it. Go and give your word.",
          ),
        }),
        game("s-hours", "Note the Hours", "calendar-tetris", {
          desc: "Fit the lookout shifts together so the roof is never unwatched.",
          mail: mail(
            STONE,
            "Shifts",
            "The roof must be watched every hour. Fit the shifts. No gaps, no overlaps.",
          ),
        }),
        fetch("s-errand", "Run the Errand", "post-shelf", "pip", "A parcel for Tuck", {
          desc: "Collect Tuck's parcel before the reporter reads the label.",
          mail: mail(
            PIP,
            "My parcel!",
            "It has my REAL name on it. In big letters. Please get it from the post nook!",
          ),
        }),
        courier(
          "s-courier-thu",
          "The Retraction Fax",
          "parts-shelf",
          "nan",
          "Fax for the Courant",
          NAN,
          "The draft fax is lost in the parts maze. The paper goes to press at five.",
        ),
      ],
      meeting: {
        id: "s-damage",
        title: "Damage Control",
        from: "meridian",
        room: "desk",
        start: "11:00",
        end: "13:30",
        quizTitle: "What Leaked",
        invite: [
          "Damage control, 11:00",
          "Call desk. Something has leaked, and for once it is not the sprayer.",
        ],
        lines: [
          [
            "Captain Meridian",
            "The reporter has one page. It has six names, and mine is spelled well.",
          ],
          ["Nan Ledger", "Printed on Wednesday, at five past four."],
          ["Stone", "The reporter files on Friday at noon."],
          ["Tuck", "It was me. I was making a birthday list."],
          ["Marigold", "Nobody shout. There is lemon cake."],
        ],
        quiz: [
          [
            "When does the reporter file?",
            ["Friday at noon", "Thursday night", "Monday", "Friday at five", "Today"],
            "Stone said Friday at noon.",
          ],
          [
            "Why was the list printed?",
            ["For birthdays", "For payroll", "For the reporter", "For the badges", "For a parade"],
            "Tuck was making a birthday list.",
          ],
        ],
        opinion: [
          "What do we give the reporter?",
          "A decoy: a whole hero who does not exist.",
          "A small true story, about the cakes.",
          "Nothing. Lock the doors.",
        ],
        choiceIds: ["decoy", "truth", "nothing"],
        briefing: ["First the facts.", "Now decide with us."],
      },
    },
    {
      goals: [
        { kind: "pp", min: 36 },
        { kind: "reputation", min: 49 },
        { kind: "social", axis: "rules", min: 17 },
        { kind: "social", axis: "vibe", min: 17 },
        { kind: "task", taskId: "s-goodbye" },
      ],
      pick: 4,
      bonus: 50,
      main: [
        game("s-redact", "Final Redaction", "spot-the-typo", {
          desc: "One last read of the press pack.",
          mail: mail(
            STONE,
            "Press pack",
            "Read the press pack once more. A single surname is a disaster.",
          ),
        }),
        fetch("s-swap", "Swap the Files", "booth2-files", "nan", "Decoy folder", {
          desc: "Swap the real folder for the dull one.",
          mail: mail(
            NAN,
            "Folders",
            "The dull folder is in booth two. Bring it, and I shall leave it lying about.",
          ),
        }),
        game("s-exits", "Schedule the Exits", "calendar-tetris", {
          desc: "Nobody may leave the tower at the same time as the reporter.",
          mail: mail(
            CAP,
            "Exits",
            "Arrange our departures so that no hero shares a doorway with the press.",
          ),
        }),
        talk("s-goodbye", "Say Goodbye to the Reporter", "marigold", {
          giver: "marigold",
          desc: "See the reporter out with Marigold, warmly and without names.",
        }),
      ],
      optional: [
        game("s-cape", "Cape Check", "copier-jam", {
          desc: "A cape is jammed in plain view. Clear it.",
          mail: mail(CAP, "Cape, printer", "Not a word. Just free it before the press walks past."),
        }),
        fetch("s-deliver", "Deliver Them", "post-shelf", "gust", "Alibi cards", {
          desc: "Take the alibi cards to the roof before anyone is asked.",
          mail: mail(
            MARIGOLD,
            "Alibi cards",
            "I have typed everyone's story on a card. They are in the post nook. The Gust hands them out.",
          ),
        }),
        talk("s-walk", "Walk It Past", "fizz", {
          desc: "Tell Dr. Fizz the moment to roll the decoy.",
          mail: mail(GUST, "Now", "Reporter on the stairs. Tell Fizz. Go."),
        }),
        game("s-lock", "Lock It Away", "sudoku-4x4", {
          desc: "Set a new code on the vault for Mothwing's diary.",
          mail: mail(MOTH, "Lock it", "Put it in the vault, dear, and choose a code I can manage."),
        }),
        game("s-file", "File Deep", "inbox-sort", {
          desc: "File the named invoices where no visitor would look.",
          mail: mail(NAN, "Filing", "Under M for miscellaneous. Nobody has ever opened M."),
        }),
        talk("s-report", "Report Back", "stone", {
          desc: "Tell Stone what the lookout saw.",
          mail: mail(GUST, "Lookout", "All clear from the roof. Tell Stone. I am busy."),
        }),
        talk("s-secret", "Keep the Secret", "pip", {
          desc: "Tuck wants to confess to the reporter. Talk Tuck out of it.",
          mail: mail(MARIGOLD, "Tuck", "Tuck is practising a confession in the mirror. Please go."),
        }),
        courier(
          "s-courier-fri",
          "The Last Photo",
          "loft-shelf",
          "nan",
          "Photo left upstairs",
          NAN,
          "There is one photo left in the pigeon loft, and the van collects the bins at five.",
        ),
      ],
    },
  ],
};
