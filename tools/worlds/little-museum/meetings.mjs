// The daily sit-downs of the two medium weeks, on every day but Thursday, whose big meeting is in
// s2.mjs and s3.mjs. They are what keeps a medium week half busy.

/** `quiz` is [question, choices (the right one first), explanation]; `opinion` is [question, three answers]. */
const sitDown = (id, title, from, room, start, end, invite, lines, quiz, opinion) => ({
  id,
  title,
  from,
  room,
  start,
  end,
  quizTitle: `What Was Said: ${title}`,
  invite: [`${title}, ${start}`, invite],
  lines,
  quiz,
  opinion,
  briefing: ["First, what did you hear?", "And what do you think?"],
});

/** For Monday, Tuesday, Wednesday and Friday. */
export const LOAN_MEETINGS = [
  sitDown(
    "b-delivery",
    "Delivery Briefing",
    "amsel",
    "dinosaur-hall",
    "13:30",
    "14:00",
    "Five vans, five sets of forms. Under the skeleton at half past one.",
    [
      ["Dr. Amsel", "Five lenders. One dock. We will not stack anything."],
      ["Fitch", "Cases are built. All but one, which is a chair."],
      ["Eira", "No signature, no shelf."],
      ["Celeste", "And every driver gets a scone."],
    ],
    [
      [
        "What did Eira say about signatures?",
        [
          "No signature, no shelf",
          "Sign later",
          "One is plenty",
          "Drivers sign for us",
          "Signatures are optional",
        ],
        "Eira: no signature, no shelf.",
      ],
      [
        "What does every driver get?",
        ["A scone", "A badge", "A poster", "A map", "A torch"],
        "Celeste promised scones.",
      ],
    ],
    [
      "A van is early. What comes first?",
      "Carry it straight to the case.",
      "Check it at the dock, then carry it.",
      "Have the driver wait for the form.",
    ],
  ),
  sitDown(
    "b-call",
    "Lenders' Call",
    "gilly",
    "cafe",
    "13:30",
    "14:00",
    "The lenders want to hear how their things are. We take the call over tea, in the cafe.",
    [
      ["Gilly", "Ashby asked twice about the middle of the hall."],
      ["Celeste", "Pennock only asked whether the clock had been wound."],
      ["Dov", "It has. Eight turns, gently."],
      ["Gilly", "Calloway says: curtains, please. No sun."],
    ],
    [
      [
        "What did Pennock ask about?",
        [
          "Whether the clock was wound",
          "The middle of the hall",
          "The scones",
          "Curtains",
          "Parking",
        ],
        "Celeste said so.",
      ],
      [
        "How many turns did Dov give the clock?",
        ["Eight", "Two", "Twenty", "One", "None"],
        "Eight turns.",
      ],
    ],
    [
      "A lender wants a change today. You say?",
      "Yes, we'll manage it.",
      "Let me check what the loan form allows.",
      "I'll ask the director first.",
    ],
  ),
  sitDown(
    "b-signature",
    "The Missing Signature",
    "celeste",
    "office",
    "13:30",
    "14:00",
    "A form is unsigned and Eira has gone very quiet. Office, half past one.",
    [
      ["Celeste", "It is Lindmere's form, and it is blank at the bottom."],
      ["Bruno", "The urn is here. It didn't walk in by itself."],
      ["Dr. Amsel", "Then somebody received it. We find who, politely."],
      ["Fitch", "Wasn't me. I had both hands on a ladder."],
    ],
    [
      [
        "Whose form is unsigned?",
        ["Lindmere's", "Ashby's", "Thorne's", "Calloway's", "Pennock's"],
        "Celeste: Lindmere's form.",
      ],
      [
        "What did Fitch have both hands on?",
        ["A ladder", "The urn", "A pen", "A cake", "The vase"],
        "A ladder.",
      ],
    ],
    [
      "How do you handle a gap in the paperwork?",
      "Fill it in and move on.",
      "Ask everyone who was on the dock.",
      "Report it to the lender at once.",
    ],
  ),
  sitDown(
    "b-opening",
    "Opening Briefing",
    "celeste",
    "great-hall",
    "13:30",
    "14:00",
    "Tonight we open. One last walk through the hall with everyone.",
    [
      ["Celeste", "Doors at six. Smiles from five."],
      ["Dr. Amsel", "Cases locked at four. The registrar holds the key."],
      ["Dov", "I'll take the night. Somebody has to."],
      ["Eira", "Every form is in the folder. All of them."],
    ],
    [
      [
        "When are the cases locked?",
        ["At four", "At six", "At noon", "At five", "Never"],
        "Dr. Amsel: four.",
      ],
      ["Who takes the night?", ["Dov", "Eira", "Celeste", "Fitch", "Bruno"], "Dov said so."],
    ],
    [
      "A visitor leans on a case. What do you do?",
      "Tap the glass and point.",
      "Ask them kindly to step back.",
      "Put up a rope before anyone leans.",
    ],
  ),
];

export const LABEL_MEETINGS = [
  sitDown(
    "s-shuffle",
    "Label Muster",
    "eira",
    "great-hall",
    "13:30",
    "14:00",
    "Every label in one heap on one table. We sort out who takes which room.",
    [
      ["Eira", "Forty-one labels. Forty objects. One is a mystery."],
      ["Gilly", "I'll take the sea room. Obviously."],
      ["Fitch", "Screws are out. Don't lose them."],
      ["Dr. Amsel", "A label goes back only when two of us agree."],
    ],
    [
      [
        "How many labels are there?",
        ["Forty-one", "Forty", "Fourteen", "Four", "A hundred"],
        "Eira counted forty-one.",
      ],
      [
        "When does a label go back?",
        [
          "When two people agree",
          "At once",
          "On Friday",
          "When Fitch says",
          "After the cafe closes",
        ],
        "Dr. Amsel's rule.",
      ],
    ],
    [
      "One label fits nothing. What now?",
      "Put it in the nearest case.",
      "Set it aside and check the ledger.",
      "Ask everyone at the next meeting.",
    ],
  ),
  sitDown(
    "s-school",
    "School Visit Plan",
    "dov",
    "sea-gallery",
    "13:30",
    "14:00",
    "Thirty children on Friday. Sit with us under the whale and plan it.",
    [
      ["Dov", "Thirty children, two teachers, one whale."],
      ["Gilly", "Start them on the gurnard. It's their size."],
      ["Celeste", "No snacks in the galleries. None."],
      ["Fitch", "And nobody sits on the plinths."],
    ],
    [
      [
        "Where does Gilly want the children to start?",
        ["At the gurnard", "At the vase", "In the dock", "At the clock", "In the office"],
        "The gurnard is their size.",
      ],
      [
        "What is not allowed in the galleries?",
        ["Snacks", "Drawing", "Questions", "Shoes", "Coats"],
        "Celeste: no snacks.",
      ],
    ],
    [
      "A child asks why the labels are wrong. You say?",
      "A mouse did it.",
      "They got mixed up and we're checking each.",
      "Let's work one out together.",
    ],
  ),
  sitDown(
    "s-ledger",
    "Ledger Reading",
    "amsel",
    "office",
    "13:30",
    "14:00",
    "We read the old ledgers aloud until somebody finds 1911. Bring patience.",
    [
      ["Dr. Amsel", "Page one. 1911. A gift of the founder."],
      ["Bruno", "Gift of what? It says 'one vase, blue'."],
      ["Eira", "No maker. A ledger with no maker is half a ledger."],
      ["Dov", "Old Penrose was thrifty. Very."],
    ],
    [
      [
        "What does the ledger call the gift?",
        ["One vase, blue", "A court vase", "One teapot", "A silver cup", "A clock"],
        "Bruno read it out.",
      ],
      [
        "What is missing from the entry, Eira says?",
        ["The maker", "The date", "The year", "The page", "The giver"],
        "No maker.",
      ],
    ],
    [
      "The ledger is vague. How far do you trust it?",
      "It's written down, so it's true.",
      "Only where something else agrees.",
      "Ask the lab before believing any of it.",
    ],
  ),
  sitDown(
    "s-rehearsal",
    "Tour Rehearsal",
    "celeste",
    "clock-room",
    "10:30",
    "11:00",
    "A full run of Friday's tour before the doors. Bring your best voice.",
    [
      ["Celeste", "From the top. Smile first."],
      ["Gilly", "Fish, then whale, then fish again."],
      ["Dr. Amsel", "The vase last. Let them have time."],
      ["Dov", "And mind the third floorboard."],
    ],
    [
      [
        "Which exhibit comes last?",
        ["The vase", "The whale", "The clock", "The gurnard", "The skeleton"],
        "Dr. Amsel: the vase last.",
      ],
      [
        "What should the tour guide mind?",
        [
          "The third floorboard",
          "The first stair",
          "The whale's jaw",
          "The cafe door",
          "The crates",
        ],
        "Dov's warning.",
      ],
    ],
    [
      "You forget a date mid-tour. What do you do?",
      "Make a confident guess.",
      "Say you'll check, and carry on.",
      "Ask the visitors to read the label.",
    ],
  ),
];
