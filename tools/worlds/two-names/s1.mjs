// Scenario 1, "Two Kitchens" (medium): software, chairs, kitchens, and on Friday the new name.
import { fetch, game, mail, quiz, talk } from "../parts.mjs";

const AMBROSE = "Ambrose Tull";
const PASCAL = "Pascal Reyl";
const JUNIPER = "Juniper Marr";
const KIT = "Wynn Solberg";

export const S1 = {
  id: "two-kitchens",
  title: "Integration Coordinator",
  episode: "Ep. 1: Two Kitchens",
  difficulty: "medium",
  gameDifficulty: "medium",
  objectDifficulty: ["medium", "medium", "medium", "medium", "medium"],
  minReputation: 10,
  start: { reputation: 40 },
  intro: {
    background:
      "Larkin and Odunsi, two small architecture studios, moved onto one floor over the weekend. One works from whiteboards and hugs, the other from binders and agendas.",
    level: "Two Kitchens: the first week of the merger.",
    role: "You are {player}, the Integration Coordinator: the only person both sides will talk to.",
    goal: "Get through the week of software, chairs and kitchens, and help them choose one name on Friday. Start at your drafting table.",
  },
  locks: [
    { connectionId: "f1-door-library", unlocksOnAccept: "k-meet-ambrose" },
    { connectionId: "f1-door-commons", unlocksOnAccept: "k-meet-ambrose" },
    { connectionId: "f1-door-model-shop", unlocksAt: { day: "mon", at: "12:00" } },
  ],
  epics: [
    {
      id: "long-table",
      name: "The Long Table",
      description: "One table for two studios, with Juniper.",
      ending: "On Fridays both studios now eat at one table. Nobody remembers agreeing to it.",
      tasks: ["k-tablecloth", "k-cook", "k-seat-mixed"],
    },
    {
      id: "numbers",
      name: "Numbers",
      description: "Two budgets that have to become one, with Ren.",
      ending: "There is one budget. Ren has checked it twice and seems almost happy.",
      tasks: ["k-budgets", "k-reconcile", "k-explain"],
    },
    {
      id: "kits-stories",
      name: "Wynn's Stories",
      description: "What the two partners were like, with Wynn.",
      ending:
        "Wynn's stories are now told to new people, with Wynn's permission and a few corrections.",
      tasks: ["k-album", "k-chapel", "k-retell"],
    },
    {
      id: "model-shop",
      name: "The Model Shop",
      description: "A model both partners can stand behind, with Sade.",
      ending: "The model of the floor, both halves, sits in the commons. It has two tiny kettles.",
      tasks: ["k-knife", "k-trim", "k-show"],
    },
    {
      id: "quiet-desk",
      name: "Quiet Desk",
      description: "The small jobs nobody wants, with Ren.",
      ending: "Nothing has been lost since. Ren has mentioned this to nobody, fondly.",
      tasks: ["k-invoices", "k-missing", "k-gap"],
    },
  ],
  endings: {
    farewells: {
      "k-larkin-odunsi": [
        "larkin",
        "{first}! Come and see the napkin. Framed! I have never had a napkin framed before.",
        "I will be gracious about going first. I have been practicing all afternoon. Go home, you have earned it.",
      ],
      "k-odunsi-larkin": [
        "odunsi",
        "The plate is ordered, {first}, and the order is filed in three places.",
        "I did not expect to enjoy this week. Please do not write that down. I already have.",
      ],
      "k-common-ground": [
        "juniper",
        "Both partners are telling people it was their idea. I am going to let them.",
        "I saved you the last of the soup. Nobody ate alone today, and that was partly you.",
      ],
      "k-two-names": [
        "ambrose",
        "I have put fresh tape on the paper sign. I expect it to see out the month.",
        "Two mergers, {first}, and the names are always last. You did fine. Take a pencil for the road.",
      ],
    },
    promptId: "name-meeting-opinion",
    headlines: [
      [
        "k-larkin-odunsi",
        "Larkin Odunsi",
        "The plate reads Larkin Odunsi. Larkin's side framed a napkin of it. Odunsi's side filed the napkin.",
        1,
        1.3,
        "larkin-first",
      ],
      [
        "k-odunsi-larkin",
        "Odunsi Larkin",
        "The plate reads Odunsi Larkin, approved in triplicate. Larkin says it sounds better with the big name last.",
        1.3,
        1,
        "odunsi-first",
      ],
      [
        "k-common-ground",
        "Common Ground",
        "Neither name goes first. The plate reads Common Ground, and both partners say it was their idea.",
        1.2,
        1.2,
        "new-word",
      ],
      [
        "k-two-names",
        "Two Names, for Now",
        "The door still carries a paper sign with both names on it. It is holding up well.",
        1,
        1,
      ],
    ],
    high: "Both sides now save you a chair.",
    last: "Two names on a door, and one office behind it, more or less.",
  },
  days: [
    {
      teaser: "Two tool lists, one office.",
      goals: [{ kind: "pp", min: 32 }],
      bonus: 46,
      main: [
        talk("k-meet-ambrose", "Meet Ambrose", "ambrose", {
          desc: "Ambrose runs the office. Find the Commons and say hello.",
          mail: mail(
            AMBROSE,
            "Welcome, both of you",
            "There is only one of you, which is the point. Come and find me in the Commons, the room with the long table. Larkin's side is to the west and Odunsi's to the east. Please do not pick one yet.",
          ),
        }),
        quiz(
          "k-lunch",
          "What Each Side Calls Lunch",
          [
            [
              "What does Larkin's side call lunch?",
              ["The table", "The interval", "The huddle", "The break", "The second breakfast"],
              "Ambrose's note on lunch says Larkin's side call it the table.",
            ],
            [
              "When is Odunsi's interval?",
              ["12:30 sharp", "13:00", "12:00", "Whenever the work allows", "14:00"],
              "Odunsi's interval starts at 12:30 sharp.",
            ],
          ],
          {
            desc: "Two questions about lunch. Read Ambrose's note again if you like.",
            mail: mail(
              AMBROSE,
              "A note on lunch (read this)",
              "Larkin's side call lunch the table. It starts at one, everyone together, and nobody may eat at a desk.\n\nOdunsi's side call it the interval. It starts at 12:30 sharp, it lasts thirty minutes, and people may sit wherever they like.\n\nDo not, this week, call it lunch.",
            ),
          },
        ),
        fetch("k-card", "Carry the Welcome Card", "gallery-cards", "odunsi", "Welcome card", {
          desc: "Take the card from the gallery bookcase to Odunsi, in the office at the east end.",
          mail: mail(
            AMBROSE,
            "A card for Odunsi",
            "Larkin's side drew a welcome card for Odunsi. They left it on the bookcase in the gallery because nobody dared carry it. You are not nobody.",
          ),
        }),
      ],
      optional: [
        fetch("k-mugs", "Two Mugs", "lk-shelf", "ambrose", "Two mugs", {
          desc: "Take two mugs from Larkin's kitchen shelf to Ambrose.",
          mail: mail(
            AMBROSE,
            "Mugs",
            "I have guests and no mugs. Larkin's kitchen has forty. Bring me two from the shelf.",
          ),
        }),
        fetch("k-tablecloth", "Borrow a Tablecloth", "ok-shelf", "juniper", "Tablecloth", {
          giver: "juniper",
          desc: "Juniper needs a tablecloth. Odunsi's kitchen has a folded one on the first jar shelf.",
        }),
        fetch("k-knife", "Borrow the Knife", "lk-shelf", "sade", "Model knife", {
          giver: "sade",
          desc: "Sade's knife was last seen on Larkin's kitchen shelf, cutting cake. Bring it back to the model shop.",
        }),
      ],
      meeting: {
        id: "all-hands",
        title: "First All Hands",
        from: "ambrose",
        room: "commons",
        start: "11:00",
        end: "11:45",
        quizTitle: "Who Said What",
        invite: [
          "First all hands, 11:00",
          "Everyone, both studios, in the Commons at eleven. There will be chairs for most of you.",
        ],
        lines: [
          [
            "Ambrose",
            "Welcome. Two studios, one floor, one kettle pending. Third merger of my life.",
          ],
          [
            "Larkin",
            "We start with the big idea. A studio where nobody is afraid to draw on the wall.",
          ],
          ["Odunsi", "We start with item one. Which wall, and who paints over it."],
          ["Ambrose", "Lunch is at half past twelve and also at one. We will discuss that never."],
          ["Juniper", "I brought biscuits for both times."],
        ],
        quiz: [
          [
            "What did Larkin want to start with?",
            ["The big idea", "Item one", "The kettle", "The chairs", "The new name"],
            "Larkin said it first.",
          ],
          [
            "Which merger is this for Ambrose?",
            ["The third", "The first", "The second", "The fifth", "The tenth"],
            "Ambrose said: third merger of my life.",
          ],
        ],
        opinion: [
          "What should the first shared rule be?",
          "Anyone may draw on any wall.",
          "Ask before you wipe a wall.",
          "Each wall gets a name and a date.",
        ],
        briefing: [
          "Let us see who was listening. It is allowed to have listened to both.",
          "One rule, please. Short enough to fit on a mug.",
        ],
      },
    },
    {
      teaser: "Has anyone counted the chairs?",
      goals: [
        { kind: "pp", min: 38 },
        { kind: "reputation", min: 44 },
        { kind: "social", axis: "vibe", min: 5 },
      ],
      pick: 2,
      bonus: 52,
      main: [
        fetch("k-lists", "Collect Both Lists", "ls-shelf", "ren", "Two software lists", {
          giver: "ren",
          desc: "Both studios' software lists are on Larkin Studio's shelf, clipped together by accident. Bring them to Ren.",
        }),
        quiz(
          "k-tools",
          "Which Tool Does What",
          [
            [
              "Which program does Larkin's side sketch in?",
              ["Doodlebase", "Gridwright", "Ledgerline", "The plan chest", "Wallpaint"],
              "Pascal's mail says Larkin sketches in Doodlebase.",
            ],
            [
              "Which program does Odunsi's side draw in, with layers?",
              ["Gridwright", "Doodlebase", "Sketchpad Nine", "Ledgerline", "Snapline"],
              "Odunsi's side draws in Gridwright.",
            ],
          ],
          {
            desc: "Two questions about the two drawing programs.",
            mail: mail(
              PASCAL,
              "Software, the facts",
              "Us: Doodlebase, freehand, fast. Them: Gridwright, layers, a hundred and forty of them. Both save to the same server, called the Shelf. Neither can open the other's files. This is the meeting at two.",
            ),
          },
        ),
      ],
      optional: [
        talk("k-jars", "Label the Jars", "juniper", {
          giver: "odunsi",
          desc: "Odunsi would like Larkin's kitchen jars labeled. Ask Juniper, kindly.",
        }),
        fetch("k-glue", "Model Glue Run", "ms-cabinet", "sade", "Model glue", {
          giver: "sade",
          desc: "Sade's glue lives in the model shop cabinet, on the top shelf, out of Sade's reach.",
        }),
        fetch("k-budgets", "Find the Two Budgets", "lib-bookcase", "ren", "Two budgets", {
          desc: "Each studio's budget was filed in the library, in a different year. Take both to Ren.",
          mail: mail(
            "Ren Okabe",
            "Two budgets",
            "There are two budgets for one company. Both are in the library bookcase. I would like them on my desk.",
          ),
        }),
        game("k-invoices", "Sort the Invoices", "inbox-sort", {
          desc: "Two studios' bills in one heap. Decide what gets paid first.",
          mail: mail(
            "Ren Okabe",
            "Invoices",
            "The invoices of both firms now arrive in one place. Please sort them before somebody pays the kettle twice.",
          ),
        }),
      ],
      meeting: {
        id: "software",
        title: "Software",
        from: "pascal",
        room: "larkin-meeting",
        start: "14:00",
        end: "14:45",
        quizTitle: "What the Software Meeting Said",
        invite: [
          "Software, 14:00, the Beanbag Room",
          "Two programs, one server. We decide today, or at least we start deciding. Bring a chair if you hate beanbags.",
        ],
        lines: [
          ["Pascal", "Decision by three. Doodlebase, Gridwright, or both."],
          ["Ren", "Both means every drawing is drawn twice."],
          ["Juniper", "Doodlebase is friendly. You can draw with your finger."],
          ["Odunsi", "You can draw with your finger. You cannot measure with it."],
          ["Pascal", "Fine. Sketch in one, build the set in the other, and a date on every file."],
        ],
        quiz: [
          [
            "What did Ren say about using both programs?",
            [
              "Every drawing is drawn twice",
              "It saves time",
              "The server would fill up",
              "Nobody would mind",
              "Juniper would leave",
            ],
            "Ren said both means drawing twice.",
          ],
          [
            "What did Pascal ask for on every file?",
            ["A date", "A name", "A color", "Two signatures", "A sketch"],
            "Pascal wanted a date on every file.",
          ],
        ],
        opinion: [
          "How do we make the switch?",
          "Everyone moves to the new way on Monday.",
          "One project tries it first.",
          "Write down what goes where before anyone moves.",
        ],
        briefing: ["Quick check before we decide anything.", "Say how we switch. One sentence."],
      },
    },
    {
      teaser: "The partners want a word.",
      goals: [
        { kind: "pp", min: 36 },
        { kind: "reputation", min: 48 },
        { kind: "social", axis: "vibe", min: 9 },
      ],
      pick: 2,
      bonus: 56,
      main: [
        game("k-count", "Count the Chairs", "spreadsheet-sum", {
          giver: "ren",
          desc: "Ren's chair count does not add up. Find the numbers that do.",
        }),
        fetch("k-chair-letter", "The Chair Letter", "lo-cabinet", "odunsi", "Letter about chairs", {
          desc: "Larkin has written Odunsi a letter about chairs. It is in Larkin's office cabinet.",
          mail: mail(
            "Larkin Vale",
            "Would you take Odunsi a letter?",
            "I wrote down how we feel about chairs. It is three pages. It is in my cabinet. Take it over before I add a fourth.",
          ),
        }),
      ],
      optional: [
        talk("k-beanbag", "Beanbag Truce", "ren", {
          giver: "juniper",
          desc: "Juniper offers Ren one real chair in the Beanbag Room. Go and tell Ren.",
        }),
        talk("k-pin-up", "Pin Up the Plan", "pascal", {
          desc: "The new desk plan needs Pascal's pin in it. Go and ask.",
          mail: mail(
            AMBROSE,
            "Desk plan",
            "I have drawn a desk plan. Pascal has to agree before it goes on the wall. Ask in person; Pascal does not read me.",
          ),
        }),
        quiz(
          "k-cook",
          "Cook Something",
          [
            [
              "The table wants soup and the interval wants food without crumbs. What do you cook?",
              [
                "Soup in mugs, with lids",
                "A flaky pastry",
                "A bowl of crisps",
                "A large watermelon",
                "Nothing at all",
              ],
              "Soup in a lidded mug suits a table and a desk.",
              "easy",
            ],
            [
              "Who labels the jars in Odunsi's kitchen, by Juniper's note?",
              ["Whoever fills them", "Ambrose", "Odunsi alone", "Nobody", "The newest person"],
              "Juniper's note: whoever fills a jar labels it.",
            ],
          ],
          {
            desc: "Plan a shared lunch. Juniper's note helps.",
            mail: mail(
              JUNIPER,
              "Cooking for both",
              "I am cooking on Friday and I want their side to come. They like to eat where they like, so nothing that drips. I learned their rule too: whoever fills a jar labels it. I quite like it.",
            ),
          },
        ),
        fetch("k-album", "Fetch the Album", "lib-bookcase", "kit", "Photo album", {
          giver: "kit",
          desc: "Wynn's album of the two partners as students is in the library bookcase.",
        }),
        game("k-trim", "Trim the Roof", "stapler-timing", {
          desc: "Sade needs one clean cut on the model roof.",
          mail: mail("Sade Umber", "Roof", "One cut. I have shaky hands today. Come when you can."),
        }),
      ],
      meeting: {
        id: "chairs",
        title: "Chairs",
        from: "odunsi",
        room: "odunsi-meeting",
        start: "10:30",
        end: "11:15",
        quizTitle: "What the Chair Meeting Said",
        invite: [
          "Chairs, 10:30, the Agenda Room",
          "Agenda attached. Item one: chairs. Items two to nine: also chairs.",
        ],
        lines: [
          ["Odunsi", "Item one. We own thirty chairs, fourteen beanbags and thirty-four people."],
          ["Larkin", "A beanbag is a chair that trusts you."],
          ["Odunsi", "A beanbag is a chair that keeps you."],
          ["Ren", "My back would like the record to show that it voted."],
          ["Odunsi", "The record shows it. Item two."],
        ],
        quiz: [
          [
            "How many beanbags do they own?",
            ["Fourteen", "Thirty", "Thirty-four", "Four", "Forty"],
            "Odunsi read it out: fourteen.",
          ],
          [
            "What did Ren want on the record?",
            [
              "That Ren's back had voted",
              "The price of chairs",
              "A new item two",
              "Larkin's napkin",
              "The date",
            ],
            "Ren's back voted.",
          ],
        ],
        opinion: [
          "How should the chairs be shared out?",
          "Whoever arrives first chooses.",
          "Real chairs for long work, beanbags for talk.",
          "Ask each person what their back needs.",
        ],
        briefing: ["Before item two, please confirm item one.", "Your proposal, for the minutes."],
      },
    },
    {
      teaser: "A new name needs a new plate.",
      goals: [
        { kind: "pp", min: 44 },
        { kind: "reputation", min: 52 },
        { kind: "social", axis: "vibe", min: 13 },
      ],
      pick: 2,
      bonus: 58,
      main: [
        quiz(
          "k-ask-partners",
          "Ask Each Partner",
          [
            [
              "What does Larkin want the name to do?",
              [
                "Make people want to walk in",
                "Come first in the alphabet",
                "Fit on a mug",
                "Sound expensive",
                "Stay the same",
              ],
              "Larkin wants a name you want to walk through.",
            ],
            [
              "What does Odunsi want before the name is chosen?",
              [
                "It written down and agreed by both",
                "A public vote",
                "A year to think",
                "A logo",
                "Larkin's napkin",
              ],
              "Odunsi wants it written and agreed.",
            ],
          ],
          {
            desc: "Both partners wrote to you about the name. Know what each one wants.",
            mail: mail(
              AMBROSE,
              "What they told me",
              "Larkin says the name must make people want to walk in. Odunsi says it must be written down and agreed by both before anyone says it aloud. Please do not repeat either to the other with that face.",
            ),
          },
        ),
        fetch("k-drawing", "Bring Wynn's Old Drawing", "lm-shelf", "kit", "Old drawing", {
          giver: "kit",
          desc: "Wynn drew a door once with both names on it. It is on the Beanbag Room bookcase.",
        }),
      ],
      optional: [
        game("k-letterhead", "Proof the Letterhead", "spot-the-typo", {
          giver: "ambrose",
          desc: "Three letterheads, one for each name. Find the slips before they are printed.",
        }),
        game("k-lunch-order", "Lunch Order", "coffee-run", {
          giver: "juniper",
          desc: "Both studios order at once. Get every cup right.",
        }),
        game("k-reconcile", "Reconcile Them", "spreadsheet-sum", {
          desc: "Make the two budgets agree.",
          mail: mail(
            "Ren Okabe",
            "One budget",
            "I need a second pair of eyes on the joined figures.",
          ),
        }),
        talk("k-chapel", "Hear the Chapel Story", "kit", {
          desc: "Wynn has a story about a chapel roof and the two partners. Go and hear it.",
          mail: mail(
            KIT,
            "The chapel",
            "You should know how those two got through the chapel roof. Come and sit.",
          ),
        }),
        fetch("k-missing", "Find the Missing One", "lm-shelf", "pascal", "Missing drawing", {
          desc: "A drawing went missing in the Software meeting. It is in the Beanbag Room.",
          mail: mail(
            PASCAL,
            "Sheet 12",
            "One sheet is missing from the set. Last seen in the Beanbag Room. Find it, bring it.",
          ),
        }),
      ],
      meeting: {
        id: "name-meeting",
        title: "The Name",
        from: "larkin",
        room: "commons",
        start: "15:00",
        end: "15:45",
        quizTitle: "Before the Vote",
        invite: [
          "The name, 15:00, Commons",
          "Today we say it out loud. Bring your honest opinion. I will bring cake in case.",
        ],
        lines: [
          ["Larkin", "Larkin Odunsi. It rolls. Say it."],
          ["Odunsi", "Odunsi Larkin. It is alphabetical if you begin in the middle."],
          ["Wynn", "Or a word that is neither of you. I drew one once."],
          ["Juniper", "As long as it fits on the soup pot."],
          ["Ambrose", "Then we ask the one person who has no name in it."],
        ],
        quiz: [
          [
            "Who suggested a word that is neither name?",
            ["Wynn", "Juniper", "Ren", "Ambrose", "Pascal"],
            "Wynn drew one once.",
          ],
          [
            "Where did Juniper want the name to fit?",
            ["On the soup pot", "On the door", "On a mug", "On the letterhead", "On the roof"],
            "On the soup pot.",
          ],
        ],
        opinion: [
          "So which name do you back?",
          "Larkin Odunsi.",
          "Odunsi Larkin.",
          "A new word: Common Ground.",
        ],
        choiceIds: ["larkin-first", "odunsi-first", "new-word"],
        briefing: [
          "First, so that we know you heard us all.",
          "Now yours. Take a breath. No pressure at all.",
        ],
      },
    },
    {
      goals: [
        { kind: "pp", min: 50 },
        { kind: "reputation", min: 52 },
        { kind: "social", axis: "vibe", min: 14 },
        { kind: "task", taskId: "k-hang" },
      ],
      pick: 3,
      bonus: 64,
      main: [
        fetch("k-plate", "Fetch the New Plate", "sideboard", "ambrose", "Brass name plate", {
          desc: "The new plate is on the Commons sideboard. Take it to Ambrose.",
          mail: mail(
            AMBROSE,
            "The plate has arrived",
            "It is on the sideboard. Bring it to me. I will not say what it reads until two o'clock.",
          ),
        }),
        quiz(
          "k-recap",
          "Recap Who Said What",
          [
            [
              "Who said that a beanbag is a chair that trusts you?",
              ["Larkin", "Odunsi", "Ren", "Juniper", "Wynn"],
              "Larkin, at the chair meeting.",
            ],
            [
              "What did Pascal want on every file?",
              ["A date", "A signature", "A color code", "Wynn's initials", "A sketch"],
              "A date on every file.",
            ],
            [
              "Whose back voted?",
              ["Ren's", "Sade's", "Wynn's", "Ambrose's", "Pascal's"],
              "Ren's back voted.",
            ],
          ],
          {
            giver: "kit",
            desc: "Wynn wants the week told back, properly.",
          },
        ),
        game("k-hang", "Hang It Straight", "stapler-timing", {
          desc: "Put up the plate with one clean press.",
          mail: mail(
            AMBROSE,
            "Hanging",
            "Somebody with no name on the plate should hang it. That is you. Once, straight.",
          ),
        }),
      ],
      optional: [
        talk("k-toast", "Toast", "larkin", {
          giver: "juniper",
          desc: "Juniper wants a toast. Ask Larkin to give it, and keep it short.",
        }),
        talk("k-seat-mixed", "Seat Them Mixed", "odunsi", {
          desc: "Ask Odunsi to sit on Larkin's side of the table today.",
          mail: mail(
            JUNIPER,
            "Seating",
            "Would Odunsi sit with our lot? I cannot ask. I would cry or bake.",
          ),
        }),
        talk("k-explain", "Explain It Kindly", "ren", {
          desc: "One budget means Ren's favorite line is gone. Explain it, kindly.",
          mail: mail(
            AMBROSE,
            "Ren's line",
            "The joined budget drops the line Ren called “checking time”. Ren should hear it from a friend.",
          ),
        }),
        quiz(
          "k-retell",
          "Retell It",
          [
            [
              "In Wynn's story, what did the chapel roof take?",
              ["Three winters", "One week", "Ten years", "A single night", "Two summers"],
              "Wynn said three winters.",
            ],
            [
              "Who did Wynn teach?",
              ["Both partners", "Only Larkin", "Only Odunsi", "Sade", "Nobody"],
              "Wynn taught both.",
            ],
          ],
          {
            desc: "Tell the chapel story to the new people.",
            mail: mail(
              KIT,
              "Your turn to tell it",
              "Somebody young should tell the chapel story. It took three winters. I taught them both. Keep those two facts and invent nothing else.",
            ),
          },
        ),
        talk("k-show", "Show Both Partners", "larkin", {
          desc: "Sade's model of the whole floor is ready. Get Larkin to look, with Odunsi.",
          mail: mail(
            "Sade Umber",
            "Model is done",
            "Both halves. Tell Larkin first; Larkin is slower to arrive.",
          ),
        }),
        quiz(
          "k-gap",
          "Explain the Gap",
          [
            [
              "Ren found a gap between the two budgets. Where did it come from?",
              [
                "The kettle was counted twice",
                "A missing chair",
                "Larkin's napkins",
                "A theft",
                "The door plate",
              ],
              "Ren's note: the kettle was bought twice.",
            ],
            [
              "Who should hear about it first, by Ren's note?",
              ["Both partners together", "Only Odunsi", "Only Larkin", "The client", "Nobody"],
              "Both partners, together.",
            ],
          ],
          {
            desc: "Ren's note explains the last figure. Read it, then explain it.",
            mail: mail(
              "Ren Okabe",
              "The gap",
              "Found it: the kettle was counted twice, once by each firm. Tell both partners together, so neither thinks it was theirs.",
            ),
          },
        ),
      ],
      meeting: {
        id: "unveiling",
        title: "Unveiling",
        from: "ambrose",
        room: "commons",
        start: "14:00",
        end: "14:45",
        quizTitle: "The Unveiling",
        invite: [
          "Unveiling, 14:00, Commons",
          "Everyone. There is a cloth over something brass. There is also soup.",
        ],
        lines: [
          ["Ambrose", "Five days. No resignations. A personal best."],
          ["Juniper", "The soup is in lidded mugs, so sit wherever you like."],
          ["Odunsi", "I have read the plate. It has been checked."],
          ["Larkin", "I have not read it. I like surprises."],
          ["Ambrose", "Three, two, one."],
        ],
        quiz: [
          [
            "How is the soup served?",
            ["In lidded mugs", "In bowls", "From the pot", "On plates", "In jars"],
            "Juniper said lidded mugs.",
          ],
          [
            "Who had already read the plate?",
            ["Odunsi", "Larkin", "Wynn", "Juniper", "Sade"],
            "Odunsi had checked it.",
          ],
        ],
        opinion: [
          "A few words from the coordinator?",
          "Here's to arguing well for a long time.",
          "Thank you, both studios, for this week.",
          "The kettle rota is on the fridge.",
        ],
        briefing: ["One last check. You know the form by now.", "And now you say something."],
      },
    },
  ],
};
