// Scenario 2, "The First Project" (medium): one library competition, two ways of drawing it.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const AMBROSE = "Ambrose Tull";
const LARKIN = "Larkin Vale";
const ODUNSI = "Odunsi Achebe";
const REN = "Ren Okabe";
const SADE = "Sade Umber";
const KIT = "Wynn Solberg";

export const S2 = {
  id: "first-project",
  title: "Project Coordinator",
  episode: "Ep. 2: The First Project",
  difficulty: "medium",
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "medium", "medium", "medium"],
  minReputation: 10,
  start: { reputation: 40 },
  intro: {
    background:
      "The first project the joined studio enters together: a reading room for the town of Quillmere, on a sloping site by the river. The entry is due on Friday.",
    level: "The First Project: two schemes, one deadline.",
    role: "You are {player}, the Project Coordinator.",
    goal: "Help the two sides turn two schemes into one entry, and send it on Friday.",
  },
  epics: [
    {
      id: "the-model",
      name: "The Model",
      description: "A model at one to two hundred, with Sade.",
      ending: "The jury kept the model. They say the tiny people look happy.",
      tasks: ["p-balsa", "p-glue-roof", "p-tiny-people"],
    },
    {
      id: "the-jury",
      name: "The Jury",
      description: "What the panel likes, with Ambrose.",
      ending: "The entry form was perfect. The panel remarked on it, which panels never do.",
      tasks: ["p-winners", "p-form", "p-fill"],
    },
    {
      id: "studio-night",
      name: "Studio Night",
      description: "One evening for both sides, with Juniper.",
      ending: "Studio night is now monthly. Ren chooses the music with a spreadsheet.",
      tasks: ["p-speaker", "p-playlist", "p-invite"],
    },
    {
      id: "site-visit",
      name: "Site Visit",
      description: "Boots on the slope, with Wynn.",
      ending: "The ramp follows the old path down to the river, as Wynn said it should.",
      tasks: ["p-boots", "p-slope", "p-report"],
    },
    {
      id: "paperwork",
      name: "Paperwork",
      description: "Permits, dates and files, with Ren.",
      ending: "Every file is where it should be. Ren took the afternoon off to celebrate.",
      tasks: ["p-permit", "p-dates", "p-file"],
    },
  ],
  endings: {
    farewells: {
      "p-big-roof": [
        "larkin",
        "One roof! One! I keep drawing it on things that are not paper.",
        "Children will run under that, {first}. You helped me keep it big when everyone wanted to trim it.",
      ],
      "p-courtyard": [
        "odunsi",
        "A small court, one tree, and somewhere to sit. I have written it down under good days.",
        "You listened to the quiet scheme long enough to hear it. Thank you, {first}.",
      ],
      "p-merged": [
        "pascal",
        "Short version: two studios, one drawing, out of the door on time.",
        "I thought the merge would cost us a day. It cost us some pride, which we had spare. Good week, {first}.",
      ],
      "p-as-it-came": [
        "pascal",
        "It is in the post. Two schemes and one staple. I did not choose the staple.",
        "Next time we decide before the courier arrives. You will be in that meeting. I am booking it now.",
      ],
    },
    promptId: "decide-opinion",
    headlines: [
      [
        "p-big-roof",
        "The Big Roof",
        "One great timber roof over the reading room. Children in Quillmere call it the upturned boat.",
        1,
        1.3,
        "roof",
      ],
      [
        "p-courtyard",
        "The Quiet Courtyard",
        "Rooms round a small court with one tree. The panel wrote that they wanted to sit down in it.",
        1.3,
        1,
        "courtyard",
      ],
      [
        "p-merged",
        "A Roof Over a Courtyard",
        "A wide roof with a hole in it for the tree. It took both studios to draw it, and it shows.",
        1.2,
        1.2,
        "merged",
      ],
      [
        "p-as-it-came",
        "Sent As It Came",
        "The entry went off with two schemes stapled together. The panel found it brave.",
        1,
        1,
      ],
    ],
    high: "Both partners want you on the next one.",
    last: "The entry is in the post. Now everyone pretends not to wait.",
  },
  days: [
    {
      teaser: "Two sketches are going on the wall.",
      goals: [{ kind: "pp", min: 32 }],
      bonus: 48,
      main: [
        quiz(
          "p-brief",
          "Read the Brief",
          [
            [
              "How large is the reading room in the brief?",
              [
                "240 square meters",
                "900 square meters",
                "90 square meters",
                "24 square meters",
                "400 square meters",
              ],
              "The brief asks for 240 m² of reading room.",
            ],
            [
              "How far does the site fall toward the river?",
              ["2 meters", "20 meters", "It is flat", "5 meters", "Half a meter"],
              "The site falls 2 m.",
            ],
            [
              "When is the entry due?",
              ["Friday", "Monday", "Wednesday", "Next month", "Thursday"],
              "Friday.",
            ],
          ],
          {
            desc: "Three questions on the competition brief.",
            mail: mail(
              LARKIN,
              "The brief! Our first!",
              "Quillmere wants a reading room. 900 square meters in all, 240 of them the reading room itself. The site falls two meters toward the river. It is due Friday. I have already drawn a roof.",
            ),
          },
        ),
        fetch("p-take-brief", "Take It to Both Partners", "om-shelf", "odunsi", "Printed brief", {
          desc: "Odunsi wants the brief printed and dated. It is on the Agenda Room shelf. Carry it over.",
          mail: mail(
            ODUNSI,
            "The brief, on paper",
            "Please bring me a printed copy from the Agenda Room shelf. Larkin will have had the screen version with a roof drawn on it.",
          ),
        }),
      ],
      optional: [
        fetch("p-photos", "Site Photos", "ls-shelf", "pascal", "Site photos", {
          giver: "pascal",
          desc: "Pascal left the site photos on Larkin Studio's shelf. Bring them back to him.",
        }),
        fetch("p-balsa", "Find Balsa", "ms-cabinet", "sade", "Balsa strips", {
          giver: "sade",
          desc: "The balsa is in the model shop cabinet, behind the glitter nobody admits to.",
        }),
        fetch("p-boots", "Pack the Boots", "gallery-cards", "kit", "Muddy boots", {
          giver: "kit",
          desc: "Wynn wants the site boots. They are under the gallery bookcase.",
        }),
      ],
      meeting: {
        id: "kickoff",
        title: "Kickoff",
        from: "larkin",
        room: "commons",
        start: "10:00",
        end: "11:15",
        quizTitle: "Kickoff Notes",
        invite: [
          "Kickoff, 10:00, Commons",
          "Our first together. Come hungry for ideas and also in general.",
        ],
        lines: [
          ["Larkin", "One roof. Big, warm, you can see it from the bridge."],
          ["Odunsi", "A court. Quiet rooms around a tree. You hear it from inside."],
          ["Wynn", "Go and stand on the slope before either of you draws another line."],
          ["Pascal", "Both sides sketch by Tuesday. Crit at two."],
          ["Ambrose", "And nobody staples anything yet."],
        ],
        quiz: [
          [
            "What did Wynn tell them to do first?",
            ["Stand on the slope", "Build a model", "Call the client", "Draw a roof", "Vote"],
            "Wynn wants boots on the slope.",
          ],
          [
            "What was at the middle of Odunsi's idea?",
            ["A tree", "A fountain", "A roof light", "A stair", "A kettle"],
            "Quiet rooms around a tree.",
          ],
        ],
        opinion: [
          "How should the two sides work this week?",
          "One team from the start, mixed desks.",
          "Two sketches, then one crit.",
          "Agree the rules of the brief first.",
        ],
        briefing: ["Quick one: were we listening?", "Your view on how we work."],
      },
    },
    {
      teaser: "Somebody should check those figures.",
      goals: [
        { kind: "pp", min: 38 },
        { kind: "reputation", min: 44 },
        { kind: "social", axis: "skill", min: 5 },
      ],
      pick: 2,
      bonus: 54,
      main: [
        talk("p-wall", "See the Wall Sketches", "juniper", {
          desc: "Larkin's side has a wall of sketches. Juniper will walk you through it.",
          mail: mail(
            LARKIN,
            "Come see the wall",
            "Juniper will show you our scheme. It is on the wall, the whole wall.",
          ),
        }),
        talk("p-binder", "See the Binder", "ren", {
          desc: "Odunsi's side has a binder. Ren will take you through it.",
          mail: mail(ODUNSI, "The binder", "Ren will show you our scheme, tab by tab."),
        }),
        quiz(
          "p-needs",
          "What the Site Needs",
          [
            [
              "Which way does Wynn say the site falls?",
              [
                "Toward the river",
                "Toward the road",
                "Toward the school",
                "It does not fall",
                "Toward the church",
              ],
              "Wynn's note: it falls to the river.",
            ],
            [
              "What does Wynn say is already on the site?",
              ["An old footpath", "A pond", "A chapel", "A car park", "A bus shelter"],
              "There is an old path.",
            ],
          ],
          {
            giver: "kit",
            desc: "Wynn has walked the site. Listen, then answer.",
          },
        ),
      ],
      optional: [
        game("p-cut", "Cut Card", "stapler-timing", {
          giver: "sade",
          desc: "Sade wants one clean cut for the site model.",
        }),
        quiz(
          "p-winners",
          "Read Past Winners",
          [
            [
              "What did last year's Quillmere winner have?",
              [
                "A long bench by the door",
                "A glass tower",
                "No windows",
                "A roof garden",
                "A fountain",
              ],
              "Ambrose's cutting: a long bench by the door.",
            ],
            [
              "What did the panel dislike last year?",
              [
                "Entries that arrived without the form",
                "Wooden buildings",
                "Courtyards",
                "Sketches",
                "Models",
              ],
              "Two entries had no form.",
            ],
          ],
          {
            giver: "ambrose",
            desc: "Ambrose kept the newspaper cuttings of past competitions.",
          },
        ),
        fetch("p-permit", "Find the Permit", "oo-shelf", "ren", "Planning permit", {
          desc: "The site's old planning permit is in Odunsi's office. Ren needs it.",
          mail: mail(
            REN,
            "Permit",
            "There is an old permit for the site on the shelf in Odunsi's office. I would like it before anyone draws over the boundary.",
          ),
        }),
      ],
      meeting: {
        id: "crit",
        title: "Crit",
        from: "larkin",
        room: "larkin-meeting",
        start: "14:00",
        end: "15:15",
        quizTitle: "Crit Notes",
        invite: ["Crit, 14:00, Beanbag Room", "Both schemes on the wall. Be kind, be exact."],
        lines: [
          ["Juniper", "The roof makes one big room that everyone shares."],
          ["Ren", "It also makes one big gutter, seven meters up."],
          ["Odunsi", "Our court brings light to every room."],
          ["Pascal", "Your court eats sixty square meters of reading room."],
          ["Sade", "Both models will need more card."],
        ],
        quiz: [
          [
            "What worried Ren about the big roof?",
            ["The gutter", "The cost of card", "The color", "The tree", "The door"],
            "One big gutter.",
          ],
          [
            "What did Pascal say the court costs?",
            [
              "Sixty square meters of reading room",
              "Two weeks",
              "The budget",
              "The roof",
              "The path",
            ],
            "Sixty square meters.",
          ],
        ],
        opinion: [
          "What do you tell the two sides?",
          "Pick one now and stop drawing two.",
          "Each side fixes its own weak point by tomorrow.",
          "List what the brief needs and test both against it.",
        ],
        briefing: ["First the facts of the crit.", "Now your advice."],
      },
    },
    {
      teaser: "Two plans have to become one.",
      goals: [
        { kind: "pp", min: 44 },
        { kind: "reputation", min: 47 },
        { kind: "social", axis: "skill", min: 8 },
      ],
      pick: 2,
      bonus: 60,
      main: [
        fetch("p-figures", "Fetch the Area Figures", "os-binders", "ren", "Area figures", {
          giver: "ren",
          desc: "The area figures are in the binders on Odunsi Studio's wall.",
        }),
        game("p-check", "Check Them", "spreadsheet-sum", {
          desc: "The two schemes' areas must add up to the brief.",
          mail: mail(
            REN,
            "Check the totals",
            "Please check my sums before the review. I have checked them once, which is not enough.",
          ),
        }),
        talk("p-calm", "Calm Pascal", "pascal", {
          desc: "Pascal has seen the review agenda. Go and calm him down.",
          mail: mail(
            "Juniper Marr",
            "Pascal",
            "Pascal read the agenda for the review. It has nineteen items. Please go before he prints it out to tear it up.",
          ),
        }),
      ],
      optional: [
        fetch("p-dig", "Plan Chest Dig", "os-binders", "kit", "Old survey", {
          giver: "kit",
          desc: "Wynn remembers a survey of the site from long ago, filed with Odunsi's binders.",
        }),
        game("p-lunch", "Lunch Run", "coffee-run", {
          desc: "Both teams are too busy to fetch lunch.",
          mail: mail(AMBROSE, "Lunch", "Nobody has eaten. Please do the order."),
        }),
        game("p-glue-roof", "Glue the Roof", "stapler-timing", {
          desc: "Sade needs the roof pressed once, at the right moment.",
          mail: mail(SADE, "Roof glue", "It grabs in four seconds. Come."),
        }),
        fetch("p-speaker", "Borrow the Speaker", "lm-shelf", "juniper", "Speaker", {
          giver: "juniper",
          desc: "Juniper wants the speaker from the Beanbag Room for studio night.",
        }),
        game("p-slope", "Sketch the Slope", "sudoku-4x4", {
          desc: "Fill in the slope grid from the survey.",
          mail: mail(
            KIT,
            "Levels",
            "A grid of levels with gaps in it. Every row and column takes each height once.",
          ),
        }),
      ],
      meeting: {
        id: "scheme-review",
        title: "Scheme Review",
        from: "odunsi",
        room: "odunsi-meeting",
        start: "11:00",
        end: "12:15",
        quizTitle: "Review Notes",
        invite: [
          "Scheme review, 11:00, Agenda Room",
          "Nineteen items. We will reach at least four.",
        ],
        lines: [
          ["Odunsi", "Item one: the area table. Ren?"],
          ["Ren", "The roof scheme is 30 square meters over. The court scheme is 18 under."],
          ["Larkin", "So together they are nearly perfect!"],
          ["Odunsi", "That is not how buildings work."],
          ["Wynn", "It is sometimes how partners work."],
        ],
        quiz: [
          [
            "By how much is the roof scheme over?",
            [
              "30 square meters",
              "18 square meters",
              "60 square meters",
              "3 square meters",
              "240 square meters",
            ],
            "Ren said 30 over.",
          ],
          [
            "By how much is the court scheme under?",
            [
              "18 square meters",
              "30 square meters",
              "60 square meters",
              "It is over",
              "2 square meters",
            ],
            "18 under.",
          ],
        ],
        opinion: [
          "What happens to the two schemes now?",
          "Start a fresh drawing together tonight.",
          "Keep both and borrow the best of each.",
          "Trim each one to the brief first.",
        ],
        briefing: ["The numbers, please.", "And your recommendation."],
      },
    },
    {
      teaser: "Send-off day. Carry carefully.",
      goals: [
        { kind: "pp", min: 46 },
        { kind: "reputation", min: 50 },
        { kind: "social", axis: "skill", min: 11 },
      ],
      pick: 2,
      bonus: 62,
      main: [
        game("p-merge", "Merge the Plans", "calendar-tetris", {
          giver: "pascal",
          desc: "Fit both studios' hours into one day of drawing.",
        }),
        fetch("p-base", "Build the Model Base", "ms-table", "sade", "Model base", {
          giver: "sade",
          desc: "The base board is on the model table. Sade wants it where Sade can see it.",
        }),
        game("p-words", "Words for the Panel", "spot-the-typo", {
          desc: "Proofread the page the panel will read first.",
          mail: mail(
            LARKIN,
            "The words",
            "I wrote the page of words. Somebody with patience has to read it. That is not me.",
          ),
        }),
      ],
      optional: [
        fetch("p-snacks", "Snacks", "ok-shelf-2", "juniper", "Snack tin", {
          giver: "juniper",
          desc: "Odunsi's kitchen has a labeled snack tin on the second shelf.",
        }),
        fetch("p-form", "Find the Form", "sideboard", "ambrose", "Entry form", {
          desc: "The entry form is somewhere on the Commons sideboard.",
          mail: mail(
            AMBROSE,
            "The form",
            "Without the form the panel reads nothing. I put it somewhere safe, which is the problem. Try the sideboard.",
          ),
        }),
        game("p-playlist", "Make a Playlist", "meeting-memory", {
          desc: "Remember who asked for which song.",
          mail: mail(
            "Juniper Marr",
            "Songs",
            "Everyone told me a song. I wrote them on sticky notes. Help.",
          ),
        }),
        game("p-dates", "Check the Dates", "calendar-tetris", {
          desc: "Fit the permit dates around the deadline.",
          mail: mail(
            REN,
            "Dates",
            "Permit, post, panel. None of the dates agree. Please fit them.",
          ),
        }),
      ],
      meeting: {
        id: "decide",
        title: "Decide",
        from: "ambrose",
        room: "commons",
        start: "14:45",
        end: "16:00",
        quizTitle: "Before Deciding",
        invite: [
          "Decide, 15:00, Commons",
          "One scheme leaves this room. Or one and a half. Not two.",
        ],
        lines: [
          ["Ambrose", "We have a day. Choose."],
          ["Larkin", "The roof. It is what a town remembers."],
          ["Odunsi", "The court. It is what a reader feels."],
          ["Sade", "I built both. The roof fits over the court. I tried it at lunch."],
          ["Pascal", "Somebody who has not drawn either, decide."],
        ],
        quiz: [
          [
            "What did Sade try at lunch?",
            [
              "Putting the roof over the court",
              "Gluing the form",
              "Moving the tree",
              "A third scheme",
              "Painting the models",
            ],
            "Sade fitted the roof over the court.",
          ],
          [
            "What did Odunsi say the court was?",
            [
              "What a reader feels",
              "What a town remembers",
              "Cheaper",
              "Faster to build",
              "Bigger",
            ],
            "What a reader feels.",
          ],
        ],
        opinion: [
          "Which scheme goes to Quillmere?",
          "The big roof.",
          "The quiet courtyard.",
          "A roof over a courtyard.",
        ],
        choiceIds: ["roof", "courtyard", "merged"],
        briefing: ["Last check that you heard Sade.", "Your call. We will stand by it."],
      },
    },
    {
      goals: [
        { kind: "pp", min: 34 },
        { kind: "reputation", min: 48 },
        { kind: "social", axis: "skill", min: 12 },
        { kind: "task", taskId: "p-sign" },
      ],
      pick: 3,
      bonus: 46,
      main: [
        quiz(
          "p-final",
          "Final Numbers",
          [
            [
              "How large is the reading room on the final sheet?",
              [
                "240 square meters",
                "270 square meters",
                "222 square meters",
                "900 square meters",
                "180 square meters",
              ],
              "Back to the brief: 240.",
            ],
            [
              "How far does the ramp have to fall?",
              ["2 meters", "7 meters", "1 meter", "It is level", "5 meters"],
              "The site falls 2 m.",
            ],
          ],
          {
            giver: "ren",
            desc: "Ren asks you to confirm the two figures on the cover.",
          },
        ),
        fetch("p-carry", "Carry the Model", "ms-table", "sade", "Finished model", {
          giver: "sade",
          desc: "Carry the model from the table to Sade for its box. Level.",
        }),
        talk("p-sign", "Sign Together", "odunsi", {
          desc: "Both partners sign. Larkin already has. Take the pen to Odunsi.",
          mail: mail(
            LARKIN,
            "Signature",
            "I signed. Slightly large. Would you get Odunsi to sign next to it?",
          ),
        }),
      ],
      optional: [
        talk("p-phone", "Phone the Jury", "ambrose", {
          desc: "Someone should confirm the delivery time. Ambrose has the number.",
          mail: mail(
            AMBROSE,
            "The jury's number",
            "Somebody should ring the panel about the delivery time. Come to the Commons and we will ring together.",
          ),
        }),
        fetch("p-tiny-people", "Add Tiny People", "ms-cabinet", "sade", "Box of tiny people", {
          desc: "A model without people is a sculpture. Fetch Sade's box.",
          mail: mail(SADE, "People", "Tiny people. In the cabinet. Bring them all."),
        }),
        game("p-fill", "Fill It In", "spot-the-typo", {
          desc: "Fill in the entry form with no slips.",
          mail: mail(
            AMBROSE,
            "The form, again",
            "Filled in, please, by someone who spells both names right.",
          ),
        }),
        talk("p-invite", "Invite Everyone", "larkin", {
          desc: "Ask Larkin to studio night, and to bring Odunsi.",
          mail: mail(
            "Juniper Marr",
            "Tonight",
            "Tell Larkin it is tonight. If Larkin comes, everyone comes.",
          ),
        }),
        quiz(
          "p-report",
          "Report Back",
          [
            [
              "What did Wynn find on the slope?",
              ["An old footpath", "A spring", "A wall", "A bench", "Nothing"],
              "The old path to the river.",
            ],
            [
              "What should the ramp follow, by Wynn's note?",
              [
                "The old path",
                "The road",
                "The roof line",
                "The boundary",
                "The contour of the hill",
              ],
              "Follow the old path.",
            ],
          ],
          {
            desc: "Tell the team what the site visit found.",
            mail: mail(
              KIT,
              "For the team",
              "Tell them: there is an old footpath down to the river, and the ramp should follow it. That is the whole report.",
            ),
          },
        ),
        game("p-file", "File It", "spot-the-typo", {
          desc: "Name the files so they can be found again.",
          mail: mail(REN, "Filing", "Twelve files called final. Please fix."),
        }),
      ],
    },
  ],
};
