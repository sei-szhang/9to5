// The daily briefings of the days whose story does not bring its own meeting. Meetings are most of
// the game time of a week: they set how much of it is idle (see best-practices.md).

const meeting = (id, title, from, room, start, end, lines, quiz, opinion, invite) => ({
  id,
  title,
  from,
  room,
  start,
  end,
  quizTitle: `${title}: Notes`,
  invite,
  lines,
  quiz,
  opinion,
  briefing: ["A short check of what was said.", "Then your view."],
});

/** A question whose first choice is right. */
const q = (question, choices, explanation) => [question, choices, explanation];

export const BRIEFINGS = {
  "gadget-monday": {
    mon: meeting(
      "g-welcome",
      "Welcome Tea",
      "marigold",
      "lounge",
      "14:00",
      "15:45",
      [
        ["Marigold", "Sit, love. Tea first. The tickets will still be there."],
        ["Captain Meridian", "The parade is Friday. I have been ready since June."],
        ["Dr. Fizz", "Rule one in my lab: if it hums, do not hum back."],
        ["Stone", "Badges are worn on the left."],
      ],
      [
        q(
          "Where are badges worn?",
          ["On the left", "On the cape", "On the right", "In a pocket", "On a belt"],
          "Stone said on the left.",
        ),
        q(
          "What is Dr. Fizz's first rule?",
          ["Do not hum back", "Do not touch red", "Read page six", "Wear goggles", "Run"],
          "If it hums, do not hum back.",
        ),
      ],
      [
        "Your first impression, support?",
        "Lovely. Is there always cake?",
        "It is a lot of capes.",
        "I will need a longer ladder.",
      ],
      [
        "Welcome tea, 14:00",
        "Lounge, two o'clock. Everyone wants a look at you. There will be tea.",
      ],
    ),
    tue: meeting(
      "g-keysbrief",
      "Key Briefing",
      "stone",
      "desk",
      "13:30",
      "15:15",
      [
        ["Stone", "The vault is open from today. Open does not mean careless."],
        ["Nan Ledger", "Every opening is logged, and every log is priced."],
        ["Tuck", "Can I have a key? A small one?"],
        ["Stone", "You may have a key ring. Empty."],
      ],
      [
        q(
          "What does Tuck get?",
          ["An empty key ring", "A small key", "A badge", "A torch", "Nothing at all"],
          "Stone offered an empty key ring.",
        ),
        q(
          "From when is the vault open?",
          ["Today", "Friday", "Next week", "Never", "Midnight"],
          "Stone said from today.",
        ),
      ],
      [
        "Should anything else be locked?",
        "The printer, from Meridian.",
        "Nothing. Keys slow people down.",
        "The fridge, for Nan's receipts.",
      ],
      ["Key briefing, 13:30", "Call desk. Keys will be discussed, and counted."],
    ),
    thu: meeting(
      "g-blackout",
      "Blackout Huddle",
      "marigold",
      "lounge",
      "11:00",
      "12:45",
      [
        ["Marigold", "No lights, but I have candles from seven birthdays."],
        ["Dr. Fizz", "The fault is one loose lead. Somewhere in two kilometres of lead."],
        ["The Gust", "I looked everywhere. Twice. Fast."],
        ["Nan Ledger", "Candles are a fire cost."],
      ],
      [
        q(
          "Where do the candles come from?",
          ["Seven birthdays", "The vault", "A shop", "The lab", "Last winter"],
          "Marigold saved them from seven birthdays.",
        ),
        q(
          "How much lead is there to search?",
          ["Two kilometres", "Two metres", "Ten kilometres", "One spool", "Seven rooms"],
          "Dr. Fizz said two kilometres.",
        ),
      ],
      [
        "What do we do until the lights are back?",
        "Trace the lead floor by floor.",
        "Wait. It may mend itself.",
        "Ask The Gust to look a third time.",
      ],
      ["Blackout huddle, 11:00", "Lounge. Bring a torch. The Captain is not himself."],
    ),
  },
  "secret-identities": {
    mon: meeting(
      "s-records",
      "Records Briefing",
      "nan",
      "desk",
      "13:00",
      "15:30",
      [
        ["Nan Ledger", "A record with a real name goes in the red folder."],
        ["Stone", "The red folder goes in the vault at five."],
        ["Marigold", "The reporter takes milk, no sugar. Be kind."],
        ["Tuck", "I have already forgotten my own surname."],
      ],
      [
        q(
          "Which folder takes real names?",
          ["The red folder", "The blue folder", "Folder M", "The dull folder", "The green folder"],
          "Nan said the red folder.",
        ),
        q(
          "How does the reporter take tea?",
          ["Milk, no sugar", "Black", "Two sugars", "With lemon", "Not at all"],
          "Marigold said milk, no sugar.",
        ),
      ],
      [
        "What worries you most this week?",
        "Loose paper with names on it.",
        "The costumes, frankly.",
        "Running out of biscuits.",
      ],
      ["Records briefing, 13:00", "Call desk. Every document is now a secret. Attend."],
    ),
    wed: meeting(
      "s-nearmiss",
      "Near Miss Review",
      "fizz",
      "lounge",
      "11:00",
      "13:30",
      [
        ["Dr. Fizz", "At nine the reporter opened the costume room by mistake."],
        ["Mothwing", "I said it was my sewing. They admired the stitching."],
        ["Stone", "The door now needs two turns of the handle."],
        ["The Gust", "I was out of costume in half a second."],
      ],
      [
        q(
          "What did Mothwing say the costumes were?",
          ["Sewing", "Catering", "A theatre's", "Laundry", "Gifts"],
          "Mothwing said it was sewing.",
        ),
        q(
          "What does the door need now?",
          ["Two turns of the handle", "A key", "A code", "A knock", "A badge"],
          "Stone said two turns.",
        ),
      ],
      [
        "How do we stop the next near miss?",
        "Somebody walks with the reporter all day.",
        "Hang a sign: no capes inside.",
        "Trust to luck and sewing.",
      ],
      ["Near miss review, 11:00", "Lounge. Nothing happened, very nearly. We will discuss it."],
    ),
    fri: meeting(
      "s-sweep",
      "Final Sweep",
      "stone",
      "desk",
      "11:00",
      "13:30",
      [
        ["Stone", "The pass expires at noon. The article closes at noon."],
        ["Nan Ledger", "No invoice leaves a drawer today."],
        ["Marigold", "Goodbye cake is carrot."],
        ["Captain Meridian", "I shall wear a jumper. It is the hardest thing I have done."],
      ],
      [
        q(
          "What cake says goodbye?",
          ["Carrot", "Lemon", "Chocolate", "Seed", "None"],
          "Marigold said carrot.",
        ),
        q(
          "What will Meridian wear?",
          ["A jumper", "Both capes", "A suit", "A mask", "Pyjamas"],
          "Meridian said a jumper.",
        ),
      ],
      [
        "Anything still loose, clerk?",
        "One last walk through every room.",
        "Nothing I can think of.",
        "Only the Captain's posture.",
      ],
      ["Final sweep, 11:00", "Call desk. One day left. We check everything."],
    ),
  },
  "villains-intern": {
    mon: meeting(
      "v-onboard",
      "Onboarding",
      "nan",
      "lounge",
      "13:00",
      "15:30",
      [
        ["Nan Ledger", "The intern is on a trial wage and a trial mug."],
        ["Stone", "No vault for a month."],
        ["Marigold", "Their name is Robin and they like lemon."],
        ["Captain Meridian", "Everyone deserves a second cape."],
      ],
      [
        q(
          "What does Robin like?",
          ["Lemon", "Carrot", "Toast", "Soup", "Capes"],
          "Marigold said lemon.",
        ),
        q(
          "Where may Robin not go for a month?",
          ["The vault", "The lab", "The roof", "The desk", "The bay"],
          "Stone said no vault.",
        ),
      ],
      [
        "How should Robin start?",
        "On tickets, next to someone friendly.",
        "Sweeping the bay, out of the way.",
        "Straight into the lab.",
      ],
      ["Onboarding, 13:00", "Lounge. We have an intern. There are forms."],
    ),
    wed: meeting(
      "v-night",
      "Night Report",
      "stone",
      "desk",
      "11:00",
      "13:30",
      [
        ["Stone", "Last night: the van horn, then every breaker."],
        ["Dr. Fizz", "My bench log stops at one minute to midnight."],
        ["Tuck", "Robin was on the last bus. I waved."],
        ["The Gust", "I saw a light in the cooling room. Blue."],
      ],
      [
        q(
          "What colour was the light?",
          ["Blue", "Red", "Purple", "Green", "White"],
          "The Gust said blue.",
        ),
        q(
          "Who saw Robin on the last bus?",
          ["Tuck", "Stone", "Nan Ledger", "Marigold", "Mothwing"],
          "Tuck waved.",
        ),
      ],
      [
        "What should we check next?",
        "What runs by itself at midnight.",
        "Robin's pockets.",
        "The bus timetable.",
      ],
      ["Night report, 11:00", "Call desk. It has happened again. I have a longer list."],
    ),
    fri: meeting(
      "v-team",
      "Team Breakfast",
      "mothwing",
      "lounge",
      "11:00",
      "13:30",
      [
        ["Mothwing", "In my day a new hand made the porridge."],
        ["Marigold", "Today the new hand gets the first plate."],
        ["Nan Ledger", "Plates are on the team fund, just this once."],
        ["Captain Meridian", "To Robin. Also, briefly, to me."],
      ],
      [
        q(
          "Who gets the first plate?",
          ["The new hand", "The Captain", "Mothwing", "The Gust", "Stone"],
          "Marigold said the new hand.",
        ),
        q(
          "Who pays for the plates?",
          ["The team fund", "Robin", "Meridian", "Dr. Fizz", "Gloom"],
          "Nan said the team fund.",
        ),
      ],
      [
        "A wish for the team?",
        "That we ask before we suspect.",
        "Fewer midnight toasts.",
        "More plates.",
      ],
      ["Team breakfast, late", "Lounge, eleven. Breakfast, because nobody made it at nine."],
    ),
  },
};

/** Game minutes of a meeting, by scenario: they set how idle the week is. */
const MINUTES = { "gadget-monday": 105, "secret-identities": 130, "villains-intern": 140 };

const after = (start, minutes) => {
  const [h, m] = start.split(":").map(Number);
  const t = h * 60 + m + minutes;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/** Gives every day its meeting, the story's own or a briefing, at the scenario's length. */
export function withBriefings(scenario) {
  const days = ["mon", "tue", "wed", "thu", "fri"].map((day, n) => {
    const d = scenario.days[n];
    const own = d.meeting ?? BRIEFINGS[scenario.id][day];
    return { ...d, meeting: { ...own, end: after(own.start, MINUTES[scenario.id]) } };
  });
  return { ...scenario, days };
}
