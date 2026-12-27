// The nine people of Skyport Nine and the four characters. A work talk is the question and three
// answers (bold, middle, careful); a social question has a good, an okay and a poor answer, each
// with the reply.

const look = (height, size, skin, top, color, bottom, bottomColor, hair, gender, voice) => ({
  height,
  size,
  skinColor: skin,
  top,
  clothingColor: color,
  bottom,
  bottomColor,
  hair: hair !== null,
  ...(hair === null ? {} : { hairColor: hair }),
  gender,
  ...(voice ? { voice: `game-hello-${voice}` } : {}),
});

/** A greeting said on some days only. */
const on = (text, ...days) => ({ text, days });

const person = (id, name, title, type, room, at, person_, manner, lines, talks, social) => ({
  id,
  name,
  title,
  type,
  room,
  at,
  person: person_,
  manner,
  greetings: lines[0],
  ambient: lines[1],
  followUps: lines[2],
  talks,
  social,
});

export const PERSONALITIES = [
  { id: "captain", label: "Captain", capitals: ["power", "rules"] },
  { id: "driver", label: "Driver", capital: "power" },
  { id: "host", label: "Host", capital: "vibe" },
  { id: "expert", label: "Expert", capital: "skill" },
  { id: "strategist", label: "Strategist", capitals: ["skill", "power"] },
  { id: "auditor", label: "Auditor", capitals: ["skill", "rules"] },
  { id: "champion", label: "Champion", capitals: ["vibe", "power"] },
  { id: "regular", label: "Regular", capitals: [] },
  { id: "keeper", label: "Keeper", capital: "rules" },
];

export const PEOPLE = [
  person(
    "ora", "Chief Ora", "Tower chief", "captain", "tower", [43, 14],
    look("tall", "medium", "#8d5524", "suit", "#2B2D6B", "pants", "#14152B", "#C9CDD3", "female", "low"),
    "Calm, exact, short sentences, counts in minutes, warm only when the board is clear",
    [
      ["{first}. Report, then breathe.", "You found the tower. Good start.", "What is late, and why is it not later?", on("Festival week. Nobody sits.", "mon")],
      ["The board lies by two minutes. I allow it.", "I have never once run. I walk early.", "Every delay has a first minute."],
      ["Noted. Carry on.", "That will do."],
    ],
    [
      ["Two flights want one pad at noon. Who waits?", "The full one lands. The empty one circles.", "Whoever has more fuel waits.", "I'll ask both pilots before deciding."],
      ["The announcer called a gate that does not exist. Again.", "I'll switch it off and call gates myself.", "I'll correct it aloud and log it.", "I'll file a ticket with the vendor."],
      ["My schedule has no gap for lunch. Yours?", "Mine neither. I'll cover yours first.", "I'll eat at the desk and keep an ear out.", "I'll check when the board goes quiet."],
      ["A crew wants to leave early. Allow it?", "Yes, if their pad is clear now.", "Only after the manifest matches.", "Let the timetable stand."],
      ["Someone moved my chart pins.", "I'll move them back from memory.", "I'll ask who last dusted.", "Leave them and note the change."],
    ],
    [
      ["What makes a good delay announcement?", ["Say how long, and what to do meanwhile.", "Exactly. People can wait for a number."], ["Say sorry, several times.", "Once is polite. Five is a song."], ["Say nothing until you're sure.", "They will invent something worse."]],
      ["Should the tower answer every call?", ["Answer the urgent ones and name who takes the rest.", "Good. A tower is also a sorter."], ["Answer them in order.", "Fair, and slow on a Friday."], ["Let them ring until they stop.", "They never stop."]],
      ["A new dispatcher made a mistake. Your move?", ["Fix it together, then walk through why.", "Then they will not repeat it."], ["Fix it quietly yourself.", "Kind. They learn nothing."], ["Read the rule aloud to the room.", "Not in my room."]],
    ],
  ),
  person(
    "zip", "Zip", "Pilot", "driver", "pier1", [14, 16],
    look("medium", "small", "#e0ac69", "hoodie", "#FF3D9A", "pants", "#1F2340", "#21E6F0", "neutral", "energy-f"),
    "Fast, impatient, affectionate about the aircraft, talks in half sentences",
    [
      ["Go? Say go.", "Engines warm. Feet warmer.", "{first}! Am I cleared? Say yes.", on("Peak day. I love peak day.", "thu")],
      ["My taxi's called Pickle. Don't laugh.", "I once landed before the board knew I left.", "Waiting is just flying very badly."],
      ["On it. Off I go.", "Yep. Gone."],
    ],
    [
      ["Board says hold. Sky says go. You?", "Go, I'll clear the board myself.", "Hold two minutes, then go.", "Hold until the tower says."],
      ["My passenger wants a scenic route.", "Loop the harbor, charge the festival rate.", "One loop, then straight home.", "Straight line, apologies for the view."],
      ["Battery says forty percent. It's fine, right?", "Fine for a short hop, take it.", "Top up five minutes first.", "Full charge before anyone boards."],
      ["Two bags and a tuba. Take all three?", "Strap the tuba in a seat and go.", "Take the bags, send the tuba next.", "Weigh everything first."],
      ["Race you to the roof?", "Ready, go.", "Loser fills in the log.", "Some of us have paperwork."],
    ],
    [
      ["What's the best part of flying?", ["The moment the pad lets go of you.", "YES. That bit. You get it."], ["The view, probably.", "The view's good. Not the best."], ["Landing safely with all the forms.", "Forms. In the sky. Wow."]],
      ["Do you ever wait for late people?", ["Ninety seconds, then I text them the next flight.", "Ninety. I can live with ninety."], ["As long as they need.", "Then everyone else is late."], ["Never, doors shut on the dot.", "Harsh. Even I wait for Mrs. Pell."]],
      ["Should pilots file flight notes?", ["Yes, short ones, right after landing.", "Short. Right after. Fine."], ["At the end of the week.", "I'll forget Monday by Tuesday."], ["Only if something broke.", "Things break quietly."]],
    ],
  ),
  person(
    "lumi", "Lumi", "Lounge host", "host", "lounge", [39.5, 35],
    look("short", "medium", "#f1c9a5", "dress", "#FFD23F", "skirt", "#FFD23F", "#C0392B", "female", "soft-f"),
    "Soft, generous, remembers orders and birthdays, worries about people skipping meals",
    [
      ["Sit a second. Have you eaten?", "{first}, you look like a person who missed lunch.", "Welcome, welcome. Mind the small suitcase.", on("Fireworks tonight. I made too much cake.", "fri")],
      ["Everyone gets a warm cup on a delay. Rule of mine.", "Mrs. Pell's seat has a little dent. Leave it.", "A lounge is a kitchen that waits."],
      ["Lovely. Take a biscuit.", "You're a dear."],
    ],
    [
      ["The lounge is full and the kettle is slow.", "Open the spare room and pour from two pots.", "Hand out water while the kettle works.", "Ask people to wait their turn."],
      ["A child is crying by the window.", "Kneel and show them the taxis landing.", "Fetch a crayon pad from the desk.", "Find their grown-up first."],
      ["The snack order came in double.", "Call it a festival treat and give them out.", "Keep half for tomorrow.", "Send the extra back."],
      ["Someone complained the music is too blue.", "Turn it up and call it green.", "Turn it down a notch.", "Note it for the next meeting."],
      ["Can we host a birthday in the lounge?", "Of course, I'll light the candles myself.", "A quiet one, after the last flight.", "We'd need permission first."],
    ],
    [
      ["What do you do with a grumpy passenger?", ["Ask their name and bring something warm.", "Names and warm things. Yes."], ["Give them space.", "Sometimes. Not all day."], ["Explain the delay rules.", "Oh, please don't."]],
      ["Is it silly to remember regulars' orders?", ["No, that's how people feel expected.", "Expected. That's the word."], ["Useful for speed, at least.", "Speed is nice too."], ["It's a waste of memory.", "Then your memory's very tidy and very lonely."]],
      ["Should the lounge close during the rush?", ["Stay open, and rope off a quiet corner.", "A quiet corner! I'll fetch cushions."], ["Close for an hour at noon.", "Where would they go?"], ["Close all week.", "Over my teapot."]],
    ],
  ),
  person(
    "gearhart", "Gearhart", "Mechanic", "expert", "hangar", [24, 24],
    look("tall", "large", "#c68642", "t-shirt", "#E0793C", "pants", "#33363F", "#3b2a1a", "male", "rough-m"),
    "Slow, precise, speaks to machines before people, counts torque in newton meters",
    [
      ["Hmm. Mind the wrench.", "You're not a taxi. Good, I'm full.", "Listen. Hear that? Neither do I. Yet.", on("Pad four hums today. I don't like it.", "tue", "wed")],
      ["Forty newton meters. Not forty-one.", "A rotor tells you. You just have to be quiet.", "I name the bolts I drop."],
      ["Good. Tight.", "Hm. Accepted."],
    ],
    [
      ["Rotor two is humming. Ground it?", "Ground it and fly a spare, now.", "Run a test spin first.", "Log it and check at end of day."],
      ["Out of spare seals.", "Strip one from the retired taxi.", "Borrow from the night crew.", "Order and wait."],
      ["Pilot says it's fine. You?", "I say it isn't. Keep it down.", "Ask what 'fine' sounded like.", "Trust the pilot, watch the gauge."],
      ["My tools are sorted by size. Somebody resorted them.", "Lock the bench from now on.", "Sort them back together over tea.", "Leave a polite note."],
      ["Want to see the engine?", "Yes, hand me the lamp.", "Yes, show me the one thing to watch.", "Later, I have calls."],
    ],
    [
      ["How do you know a repair is done?", ["When the test spin matches the book numbers.", "Numbers. Good. You'll do."], ["When it sounds right.", "Ears help. Not alone."], ["When the flight is due.", "That is how things fall off."]],
      ["Should a mechanic explain or just fix?", ["Fix, then say what failed in one line.", "One line. My favorite length."], ["Explain everything as you go.", "I lose my place."], ["Say nothing ever.", "Then it breaks again, quietly."]],
      ["Old taxis or new?", ["Whichever has the fuller service record.", "Records. You read them. Good."], ["New ones, obviously.", "New ones have new problems."], ["The shiny one.", "Paint doesn't fly."]],
    ],
  ),
  person(
    "sable", "Sable", "Fixer", "strategist", "kiosk", [44.5, 24],
    look("medium", "medium", "#a5673f", "long-shirt", "#4B2E63", "pants", "#141833", "#111111", "male", "mid"),
    "Smooth, amused, keeps a ledger of favors, never raises the voice",
    [
      ["Ah. Someone who needs something.", "{first}. You owe me nothing. Yet.", "Buy something or tell me a secret.", on("Festival prices. Favors too.", "tue")],
      ["A favor is a coin that grows.", "I know which lift sticks. That's worth something.", "Never ask where the umbrellas come from."],
      ["Consider it noted. In pencil.", "Fair trade."],
    ],
    [
      ["I can get you a spare pad slot. For a price.", "Deal. Name it.", "Deal, if the price is written down.", "I'll wait for the official slot."],
      ["A vendor's late. Want to cover?", "Take the stall and split the take.", "Watch it for ten minutes.", "Tell the office."],
      ["Gossip says a celebrity is flying.", "Sell window seats before they're gone.", "Keep it quiet and clear a path.", "Ask the tower if it's true."],
      ["Somebody owes me and won't pay.", "Make them help at the kiosk for a day.", "Remind them nicely, with tea.", "Forgive it, it's festival week."],
      ["Want to know who's skipping the queue?", "Tell me everything.", "Only if it delays a flight.", "Not my business."],
    ],
    [
      ["Are favors better than money?", ["Favors, if both sides remember the same size.", "The size! Nobody gets the size right."], ["Depends what you need.", "Always does."], ["Money, then nobody owes anyone.", "And nobody calls you back."]],
      ["How do you get a no to become a yes?", ["Find what they're short of and offer that first.", "There. A craftsman."], ["Ask again later.", "Persistence. Cheap but it works."], ["Repeat it louder.", "Loud is for announcers."]],
      ["Should a fixer keep records?", ["Yes, honest ones, that both can read.", "Both can read. Bold. I like it."], ["In your head is safer.", "My head is busy."], ["Records are for auditors.", "Auditors are customers too."]],
    ],
  ),
  person(
    "quill", "Quill", "Compliance", "auditor", "records", [22, 34],
    look("medium", "small", "#f1c9a5", "suit", "#8A8F98", "long-skirt", "#2b2f36", "#d9b44a", "female", "high"),
    "Precise, dry, delighted by a matching manifest, quotes section numbers",
    [
      ["Name, pass, purpose.", "{first}. Did you sign the visitor line?", "Section four says hello.", on("City hall calls Thursday. Tidy everything.", "wed", "thu")],
      ["A manifest that matches is a small poem.", "I file the dog's ticket under D. Obviously.", "Stamps have dates. Dates have meaning."],
      ["Recorded.", "Compliant."],
    ],
    [
      ["The count says forty, the seats say forty-one.", "Stop the flight and recount aloud.", "Recount the tickets while they board.", "Note the difference and file it."],
      ["A form is missing one signature.", "Chase the signer before they leave.", "Accept a phone confirmation and log it.", "Reject the form."],
      ["The rulebook contradicts itself.", "Use the newer page and tell everyone.", "Ask the tower which applies.", "Follow both, very slowly."],
      ["Lumi gave a free cup without a receipt.", "Write the receipt yourself and smile.", "Remind Lumi at a quiet moment.", "Log an exception."],
      ["Could you audit my desk drawer?", "Yes, and I'll bring a box.", "Only the top tray.", "That drawer is private."],
    ],
    [
      ["What is the point of records?", ["So the next shift knows what really happened.", "The next shift. Yes. Exactly."], ["So we pass inspections.", "A point, not the point."], ["To keep Quill busy.", "I am never idle enough for that."]],
      ["Is a small error worth reporting?", ["Yes, with what you did about it.", "With what you did. Beautiful."], ["Only if it repeats.", "It repeats if unreported."], ["No, errors are private.", "Errors are public by section two."]],
      ["How should a rule change?", ["In writing, with a date, after someone tries it.", "Tried, written, dated. Perfect."], ["When enough people complain.", "Complaints are data. Barely."], ["Quietly, whenever handy.", "I felt that in my filing."]],
    ],
  ),
  person(
    "bo", "Bo", "Baggage lead", "champion", "belt", [7, 15],
    look("medium", "large", "#6b3f23", "t-shirt", "#21B8C4", "shorts", "#14152B", null, "male", "cheery-m"),
    "Loud, loyal, nicknames everyone, counts the team before the bags",
    [
      ["Heyyy, new legs! Grab a strap.", "{first}! Team's short one. That's you.", "If it beeps, it's mine. If it barks, it's yours.", on("Belt two ate a scarf. Moment of silence.", "mon", "tue")],
      ["We lift with the legs and complain with the mouth.", "Nobody goes home with a bag unclaimed.", "I counted the team. All here. Good day."],
      ["Legend.", "That's my people."],
    ],
    [
      ["Belt two jammed. Stop everything?", "Stop it and send everyone to pitch in.", "Stop belt two, keep the others going.", "Call maintenance and wait."],
      ["New kid keeps lifting wrong.", "Show them right now, in front of everyone.", "Pull them aside and show them.", "Send them the manual."],
      ["Shift ran long. Snacks?", "My treat, whole team.", "Split it between us.", "Claim it on expenses."],
      ["Someone's bag is shaped like a saxophone.", "Carry it by hand to the gate.", "Tag it fragile and belt it.", "Ask the owner what's inside."],
      ["Team wants a flag for the belt hall.", "Paint it tonight, I'll hold the ladder.", "Vote on a design first.", "Check the fire code."],
    ],
    [
      ["What keeps a tired team going?", ["Saying thank you by name, and rotating the heavy end.", "Rotating the heavy end! Poet."], ["Snacks.", "Snacks are half of it."], ["A stricter schedule.", "Stricter, he says. She says. Nope."]],
      ["Is it okay to ask for help?", ["Yes, early, before the bag's on your foot.", "Early. My foot thanks you."], ["If nobody's watching.", "Everyone's watching. That's the belt."], ["Winners don't ask.", "Winners limp."]],
      ["Who gets credit for a good day?", ["Everyone on the belt, said out loud.", "Out loud! Group hug incoming."], ["Whoever worked hardest.", "Hard to measure with tubas."], ["The lead.", "I'd rather it was the team."]],
    ],
  ),
  person(
    "pell", "Mrs. Pell", "Frequent flyer", "regular", "lounge", [36, 37],
    look("short", "small", "#f7d9c4", "long-shirt", "#9F8CFF", "long-skirt", "#4B2E63", "#C9CDD3", "female", "soft-f"),
    "Old, dry, has flown from here since the first week, knows everyone's gate",
    [
      ["You're new. I'm not.", "Is that my seat? It had better not be.", "{first}, the taxis were smaller in my day.", on("I've seen forty festivals. This one is loud.", "wed")],
      ["I always sit where I can see the pads.", "Gate D had lovely lamps.", "I never check a bag. I check the weather."],
      ["Hm. Good enough.", "You listen. Rare."],
    ],
    [
      ["My cushion has wandered off.", "I'll search every corner now.", "I'll look on my next round.", "The lounge will lend you one."],
      ["They moved my gate. Why?", "I'll walk you there and explain.", "Weather, and here is the new time.", "It's on the board."],
      ["I want the pilot with the pink hoodie.", "Done, I'll ask Zip directly.", "I'll request it, no promises.", "Pilots are assigned by rota."],
      ["The festival fireworks frighten my knees.", "Window seat on the far side, away from them.", "An early flight before they start.", "They only last an hour."],
      ["Do you know what this port used to be?", "Tell me, I've got five minutes.", "Tell me while we walk.", "Another day."],
    ],
    [
      ["What should a regular get?", ["The seat they know, and a hello by name.", "A hello. That's most of it."], ["Priority boarding.", "Nice. Not what I meant."], ["Nothing, everyone is equal.", "Equal and nameless. Charming."]],
      ["Are the old ways better?", ["Some were. Which one do you miss?", "Oh. Nobody asks that."], ["Some, sometimes.", "Diplomatic."], ["New is always better.", "Then you won't mind my umbrella."]],
      ["Should I still be flying at my age?", ["If you enjoy it, we'll make it easy.", "Easy. I'll take easy."], ["Ask your doctor.", "I did. The doctor flies too."], ["Maybe take the tram.", "The TRAM."]],
    ],
  ),
  person(
    "vesper", "Vesper", "Gate officer", "keeper", "ghall", [29.5, 17.5],
    look("tall", "medium", "#b57a50", "suit", "#2C4A48", "skirt", "#14152B", "#4B2E63", "neutral", "mid"),
    "Even, courteous, loves a queue, never hurries a word",
    [
      ["Boarding order, please.", "{first}. One at a time, and that means you.", "The gate is closed until it is open.", on("Gate B closes at noon. Please tell Zip. Twice.", "wed")],
      ["Group one, then group two. Never group one and a half.", "A rope is a kindness.", "I have seen what happens without numbers."],
      ["Thank you. Next.", "Quite right."],
    ],
    [
      ["A passenger in group three is at the front.", "Walk them to the back, smiling.", "Explain the groups and let them choose a spot.", "Let it go this once."],
      ["The scanner is down.", "Check passes by eye and keep moving.", "Scan one group, check the rest by list.", "Stop boarding until fixed."],
      ["A family wants to board together.", "Move them all to group one.", "Board them at the latest group they hold.", "Follow the printed groups."],
      ["The announcer mixed up gate and time.", "Grab the microphone and fix it.", "Put the right one on the board.", "Wait for it to correct itself."],
      ["Would you take a later shift?", "Yes, start me right away.", "Yes, after my gate closes.", "I must check the rota."],
    ],
    [
      ["Why do queues matter?", ["People can relax when they know their turn.", "Relax. That is it exactly."], ["They're efficient.", "Efficient, yes."], ["They don't, people sort it out.", "I have seen them sort it out."]],
      ["Is it ever right to break the order?", ["For someone who needs help, and say why aloud.", "Say why. Then nobody minds."], ["If they ask politely.", "Then everyone will ask."], ["Whenever it's faster.", "Faster for whom?"]],
      ["What's the gate officer's best tool?", ["A calm voice and a clear list.", "Both. In that order."], ["The scanner.", "When it works."], ["A very loud bell.", "Never the bell."]],
    ],
  ),
];

export const CHARACTERS = [
  {
    id: "ari",
    firstName: "Ari",
    lastName: "Tan",
    person: look("medium", "medium", "#e0ac69", "suit", "#14152B", "pants", "#14152B", "#21E6F0", "neutral", "mid"),
    thoughts: { break: ["Two minutes. No calls.", "Feet up on the rail."] },
  },
  {
    id: "mika",
    firstName: "Mika",
    lastName: "Oren",
    person: look("tall", "medium", "#8d5524", "long-shirt", "#C9CDD3", "pants", "#2b2f36", "#F4F7FF", "female", "low"),
    adjust: { social: { power: 10, vibe: -5 } },
    thoughts: { break: ["Even the tower rests.", "I'll call it a strategy pause."] },
  },
  {
    id: "juno",
    firstName: "Juno",
    lastName: "Vale",
    person: look("short", "medium", "#f1c9a5", "hoodie", "#FF3D9A", "shorts", "#2b2f36", "#3b2a1a", "female", "energy-f"),
    adjust: { social: { vibe: 10, rules: -5 } },
    thoughts: { break: ["Snack time, obviously.", "Who's got gossip?"] },
  },
  {
    id: "rafi",
    firstName: "Rafi",
    lastName: "Khan",
    person: look("medium", "large", "#c68642", "t-shirt", "#FF8A3D", "pants", "#2b2f36", "#14100e", "male", "rough-m"),
    adjust: { social: { rules: 10, skill: -5 } },
    thoughts: { break: ["Sit. Sip. Sign back in.", "Break, logged and dated."] },
  },
];

export const THOUGHTS = {
  break: ["The sky can hold a minute.", "Sit between two departures."],
  reputation: {
    0: ["Even the announcer corrects me, {first}."],
    25: ["Vesper made me queue twice. On purpose."],
    40: ["New on the deck. Which way is pier three?", "I still confuse the lift and the stair."],
    60: ["Pilots wave before they land.", "Lumi saved me the warm seat."],
    75: ["The board stays green when I look at it."],
    100: ["They named a pad after me. The hummy one."],
  },
  skill: {
    "-50": ["Is the charger the blue one or the sparky one?"],
    10: ["I balanced a manifest. First try.", "I know which lead goes where."],
    25: ["Gearhart let me hold the torque wrench."],
    50: ["I could rewire a rotor in the dark."],
  },
  vibe: {
    "-50": ["The lounge goes quiet when I arrive."],
    10: ["Bo gave me a nickname. A nice one.", "Mrs. Pell said good morning."],
    25: ["Someone brought me soup."],
    50: ["The whole port cheers my clock-off."],
  },
  power: {
    "-50": ["I said wait. Zip did not."],
    10: ["Zip waited. A whole minute.", "People check with me first now."],
    25: ["Chief Ora asked what I'd do."],
    50: ["The sky runs on my say-so."],
  },
  rules: {
    "-50": ["My pass is in the snack counter."],
    10: ["Signed, scanned, filed.", "I enjoy a clean queue."],
    25: ["Quill smiled. Small, but real."],
    50: ["The manifests match themselves around me."],
  },
};
