// What each person says in each week (SCR-2510): greetings, small talk and one work talk and
// social question of their own. See docs/world-designs/best-practices.md, "Lines of this week".
export const LINES = {
  "two-kitchens": {
    larkin: {
      hi: [
        "{first}! Two studios, one floor. Isn't it marvelous?",
        { mon: "Boxes everywhere, {first}. Start with Ambrose." },
        { "k-seat-mixed": "I sat by Ren at lunch. We discussed stairs!" },
        { "k-show": "That model! Odunsi and I agreed for a whole minute." },
      ],
      chat: [
        "Odunsi has binders for the chairs. Binders!",
        "Whose name goes on the door? Ask me Thursday.",
        { "k-recap": "Your recap made my idea sound finished. Lovely." },
      ],
      talk: [
        [
          3,
          "Odunsi wants an agenda for the naming talk. For a name!",
          "No agenda. Say names until one sticks.",
          "Three lines of agenda, and see how it goes.",
          "Let me write it so you both get a turn.",
        ],
      ],
      ask: [
        [
          2,
          "Juniper wants one mug design for both studios. A vote?",
          ["Vote, and drink from whatever wins.", "A mug parliament. Odunsi will draft rules."],
          ["You pick. They will get used to it.", "Half of them hate my taste."],
          ["Keep two sets, one per side.", "Two sets. On one table? No."],
        ],
      ],
    },
    juniper: {
      hi: [
        "{first}! Larkin soup or Odunsi crackers?",
        { "mon,tue": "Odunsi's side eats at twelve sharp. Who knew?" },
        { "k-tablecloth": "That tablecloth covers both kitchens' crumbs. Ha!" },
        { "k-cook": "The pot came back empty. Both sides had seconds!" },
      ],
      chat: [
        "Ren eats lunch alone by the plan chest. Not for long.",
        "Two kitchens, two kettles. I am working on it.",
        { "k-mugs": "Ambrose has the two mugs. Nobody is jealous yet." },
      ],
      talk: [
        [
          1,
          "Nobody from Odunsi's side came to the long table. Now what?",
          "Carry lunch to their desks and sit down there.",
          "Invite Sade and Ren by name for tomorrow.",
          "Ask Odunsi when their side likes to eat.",
        ],
      ],
      ask: [
        [
          4,
          "Both kitchens have a kettle. Should one of them go?",
          ["One kettle. People wait together.", "Waiting together! I'll hide one tonight."],
          ["Ask Ambrose what mergers usually do.", "He'd say wait for Friday."],
          ["Keep both. It's quicker.", "Quick, and nobody ever meets."],
        ],
      ],
    },
    pascal: {
      hi: [
        "{first}. Two tool lists. One office. Short version?",
        { wed: "Chairs today. Count before you argue." },
        { "k-tools": "One tool per job. Finally. Next: the name." },
        { "k-pin-up": "The plan's on the wall. People can stop asking." },
      ],
      chat: [
        "Ren wants both lists kept. I want one.",
        "Odunsi schedules chats. Larkin never ends them.",
        { "k-beanbag": "The beanbag truce is holding. Don't touch it." },
      ],
      talk: [
        [
          2,
          "The chairs meeting has run an hour. Still two chair camps.",
          "Stop it. Order the chairs yourself.",
          "Ten more minutes and one question: which chairs?",
          "Write down both options and decide tomorrow.",
        ],
      ],
      ask: [
        [
          2,
          "Two drawing programs, one office. Who picks?",
          ["Whoever draws with them daily, this week.", "Done by Friday. Good."],
          ["Ask Ren to compare them.", "Ren's comparison lands in June."],
          ["Let each side keep its own.", "Two offices with one kettle. No."],
        ],
      ],
    },
    odunsi: {
      hi: [
        "Good morning, {first}. Which half are you in today?",
        { mon: "Larkin labelled a box “misc”. I am coping." },
        { "k-card": "The welcome card is filed. Under W, and fondly." },
        { "k-ask-partners": "You asked us separately. Very wise, {first}." },
      ],
      chat: [
        "Larkin calls the meeting room the Beanbag Room.",
        "A door plate is ordered once. Choose slowly.",
        { "k-jars": "Every jar has a label. I slept well." },
      ],
      talk: [
        [
          2,
          "Larkin's team will not sign the chair order sheet.",
          "Order no chairs until they sign.",
          "Shorten the sheet to three boxes.",
          "Explain what a lost order once cost us.",
        ],
      ],
      ask: [
        [
          1,
          "Larkin wishes to name the office on a whim. Your view?",
          ["Let the whim speak, then write it down.", "A minuted whim. I can live with that."],
          ["Put it on the agenda for later.", "Later. Friday is rather close."],
          ["Ignore it until it passes.", "Larkin's whims never pass. They get framed."],
        ],
      ],
    },
    ren: {
      hi: [
        "{first}. Two budgets. They do not add up yet.",
        { thu: "Today the two budgets become one. In theory." },
        { "k-reconcile": "One budget. I checked it twice. I smiled once." },
        { "k-gap": "You explained the gap. Nobody shouted. Rare." },
      ],
      chat: [
        "Larkin's side pays for lunch from “ideas”.",
        "Count the chairs: twice, then ask who is away.",
        { "k-lists": "Both tool lists. Fourteen items overlap." },
      ],
      talk: [
        [
          5,
          "Larkin's side and ours keep different holiday calendars.",
          "Delete theirs. Ours has dates on it.",
          "Mark one as current and tell both sides.",
          "Compare them day by day first.",
        ],
      ],
      ask: [
        [
          3,
          "A Larkin invoice says “stuff, various”. Accept it?",
          ["Ask what the stuff was, kindly.", "Card and glue, it turns out. Filed."],
          ["Accept it this once.", "This once, I note. Dated."],
          ["Send it back with a red stamp.", "They would frame the stamp."],
        ],
      ],
    },
    sade: {
      hi: [
        "{first}. Mind the model. Both halves are wet.",
        { mon: "My knife is in one of two kitchens." },
        { "k-trim": "Roof trimmed. It sits on both sides now." },
        { "k-show": "Both partners bent down to look. Same time." },
      ],
      chat: [
        "The model has one kettle. I need to add one.",
        "Larkin builds curves. Odunsi measures them.",
        { "k-glue": "Glue's back. The east wall can stand again." },
      ],
      talk: [
        [
          4,
          "Someone added Larkin's beanbags to my model at night.",
          "Sweep them off.",
          "Leave them and ask who did it.",
          "Photograph them, then move them gently.",
        ],
      ],
      ask: [
        [
          1,
          "My model shows two kitchens. Should it show one?",
          ["Show what is there, then a second with one.", "Two studies. Yes. I have card."],
          ["One. Show the hope.", "A model that fibs. Hm."],
          ["Leave the kitchens off.", "Then where do they eat?"],
        ],
      ],
    },
    ambrose: {
      hi: [
        "{first}! The only one both sides phone.",
        { fri: "Unveiling day. The new plate goes up. Deep breath." },
        { "k-letterhead": "A proofed letterhead! My second merger had typos." },
        { "k-plate": "The plate is here. Hands off until Friday's done." },
      ],
      chat: [
        "Larkin's mugs and Odunsi's mugs. I count, I weep.",
        "Both partners asked me to pick the name. No.",
        { "k-lunch-order": "One lunch order for two studios. History, that." },
      ],
      talk: [
        [
          2,
          "One notebook for both studios. Spiral or bound?",
          "Spiral. Decided. Ordered.",
          "Order both and let people pick.",
          "Ask each side to try them for a week.",
        ],
      ],
      ask: [
        [
          3,
          "Which do you merge first, the kitchens or the calendars?",
          [
            "Calendars on paper, kitchens by invitation.",
            "Masterly. Juniper will send the invitations.",
          ],
          ["Calendars. Kitchens can wait.", "Sound, if a little dry."],
          ["Kitchens, at once, no warning.", "I see you have never lost a kettle."],
        ],
      ],
    },
    kit: {
      hi: [
        "{first}. I taught them both. Sit, it's safer here.",
        { "mon,wed": "Old photo on the wall. Two students, one desk." },
        { "k-album": "The album! Look how thin their binders were." },
        { "k-retell": "I hear you told the chapel story. Nearly right." },
      ],
      chat: [
        "Larkin and Odunsi split a napkin once. Down the middle.",
        "The old office had one kettle. That was the secret.",
        { "k-drawing": "That drawing is older than both their studios." },
      ],
      talk: [
        [
          4,
          "They ask me which studio was better. What do I say?",
          "Say Larkin's and Odunsi's were both dull alone.",
          "Say it is too early to tell.",
          "Ask what each of them misses first.",
        ],
      ],
      ask: [
        [
          1,
          "Why put two studios under one door, would you say?",
          ["So each has someone to argue with well.", "Yes. That is how it began."],
          ["To share the rent.", "Half of it. The paid half."],
          ["So one can win.", "Then you will have one studio and a ghost."],
        ],
      ],
    },
  },
  "first-project": {
    larkin: {
      hi: [
        "{first}! A library by a river. I can see it already!",
        { mon: "Kickoff day. I brought nine napkins." },
        { "p-wall": "You saw my wall! The big roof. You love it, yes?" },
        { "p-merge": "A roof over a courtyard. Why was I fighting?" },
      ],
      chat: [
        "Quillmere wants a reading room. I want a roof.",
        "Odunsi's courtyard is very good. Don't tell.",
        { "p-photos": "Pascal's photos: that slope! That light!" },
      ],
      talk: [
        [
          2,
          "Odunsi wants a courtyard. It cuts my big roof in half.",
          "Fight for the roof. It is the whole entry.",
          "Draw both and let the roof look better.",
          "Ask what the courtyard is for first.",
        ],
      ],
      ask: [
        [
          3,
          "We may lose Quillmere to a plainer entry. Thoughts?",
          ["Then we learn what Quillmere wanted.", "Yes. Ask the town, not the jury."],
          ["One jury is luck.", "Luck. Cruel, rainy luck."],
          ["Plain often is better.", "Ouch. In front of the napkins."],
        ],
      ],
    },
    juniper: {
      hi: [
        "{first}! River project fuel: soup.",
        { thu: "Deciding day. I made enough for both schemes." },
        { "p-speaker": "The speaker works! Studio night is on." },
        { "p-invite": "Everyone's invited. Even Ren said yes. Once." },
      ],
      chat: [
        "Sade forgets to eat when gluing.",
        "Two sketches on the wall, one pot on the stove.",
        { "p-snacks": "Snacks on the model table. Not on the model." },
      ],
      talk: [
        [
          4,
          "Pascal says no studio night until the entry is sent.",
          "Tell him studio night is the work.",
          "Make it one hour, with food at desks.",
          "Ask him what would make him come.",
        ],
      ],
      ask: [
        [
          2,
          "The two sides sit apart at the crit. What would you do?",
          ["Ask one side about the other's sketch.", "Oh, that's sneaky and kind."],
          ["Wait until the scheme is chosen.", "That's days of silence."],
          ["Tell them to mingle.", "Poor things. No."],
        ],
      ],
    },
    pascal: {
      hi: [
        "{first}. Entry's due Friday. What's blocked?",
        { thu: "One plan today. Not two. One." },
        { "p-merge": "Merged plan. I could kiss the plotter." },
        { "p-phone": "You rang the jury. Good. No surprises." },
      ],
      chat: [
        "Two schemes. That's one too many.",
        "The site slopes. So does our schedule.",
        { "p-photos": "Photos in. The slope is worse than I said." },
      ],
      talk: [
        [
          1,
          "The entry leaves Friday and the area sheet is wrong.",
          "Send it now and follow with a fix.",
          "Fix the sheet tonight and send at nine.",
          "Ring Quillmere and ask for one more day.",
        ],
      ],
      ask: [
        [
          2,
          "Who should walk the Quillmere slope?",
          ["Whoever decides fastest out there. You.", "Correct. I'll find boots."],
          ["Ren, to measure it.", "Ren will measure every pebble."],
          ["Everyone, then we vote.", "A committee on a hillside. No."],
        ],
      ],
    },
    odunsi: {
      hi: [
        "Good morning, {first}. Have you read the brief?",
        { wed: "Scheme review. I have numbered my objections." },
        { "p-take-brief": "You brought me the brief first. Or second. Noted." },
        { "p-form": "The entry form, found. Page four was hiding." },
      ],
      chat: [
        "Larkin's roof is lovely. It will also leak.",
        "The panel counts pages. So do I.",
        { "p-permit": "The permit is filed where permits live." },
      ],
      talk: [
        [
          3,
          "Quillmere's brief changed after we began drawing.",
          "Ignore it. The old brief was approved.",
          "Note it and price the extra work.",
          "Record it and put it to both sides.",
        ],
      ],
      ask: [
        [
          2,
          "The panel wants twelve pages. Nobody knows why. Obey?",
          ["Ask why, then send twelve good ones.", "Precisely. There is often a reason."],
          ["Send twelve. It costs little.", "Little. Sleep, chiefly."],
          ["Send three brilliant ones.", "And be brilliantly disqualified."],
        ],
      ],
    },
    ren: {
      hi: [
        "{first}. The site falls two meters. Or three.",
        { wed: "The area figures disagree with each other." },
        { "p-check": "The figures hold. I can exhale." },
        { "p-file": "Filed. Every revision, dated. Beautiful." },
      ],
      chat: [
        "Larkin's roof has no dimensions. Only enthusiasm.",
        "A reading room floods once. Check the levels.",
        { "p-dates": "Friday's date is right. I looked twice." },
      ],
      talk: [
        [
          3,
          "The roof supplier's price looks too good for Quillmere.",
          "Put it in. Good news is news.",
          "Put it in with a margin.",
          "Ring them and ask how they got it.",
        ],
      ],
      ask: [
        [
          1,
          "The slope survey is rough. Show the panel anyway?",
          ["Yes, marked rough, and say why.", "Honest error bars. Thank you."],
          ["Show it. It's close enough.", "Close. The river may disagree."],
          ["Draw the ground flat.", "The reading room will roll away."],
        ],
      ],
    },
    sade: {
      hi: [
        "{first}. Card. River. Slope. Don't lean.",
        { wed: "No roof yet. I can't glue an argument." },
        { "p-base": "Base is done. Now the slope is real." },
        { "p-tiny-people": "Tiny readers inside. Now it's a library." },
      ],
      chat: [
        "Larkin keeps lifting the roof to look in.",
        "The river is blue card. The best part.",
        { "p-glue-roof": "Roof's on. Nobody breathe near it." },
      ],
      talk: [
        [
          1,
          "The model's big roof sags over the courtyard.",
          "Cut the courtyard cover off.",
          "Brace it from below.",
          "Check the drawing. The real one may sag too.",
        ],
      ],
      ask: [
        [
          3,
          "The reading room sits on a slope. How to build it?",
          ["Layered card, one layer for each contour.", "Correct. Slow and correct."],
          ["Foam, it is faster.", "Faster. Also uglier."],
          ["Flat board. Nobody checks.", "The river runs uphill, then."],
        ],
      ],
    },
    ambrose: {
      hi: [
        "{first}! Deadline week. I've hidden the biscuits.",
        { fri: "Send-off day. Carry everything with two hands." },
        { "p-winners": "You read the past winners. Lots of benches, eh?" },
        { "p-phone": "The jury picked up? Marvelous. They never do." },
      ],
      chat: [
        "The panel likes libraries with a stove. I hear.",
        "One entry, two egos, three kettles. I counted.",
        { "p-fill": "The form is filled. In one pen color, even." },
      ],
      talk: [
        [
          4,
          "Both partners want to sign the entry first.",
          "Flip a coin and be done.",
          "Let them sign at the same moment.",
          "Put the order to both of them.",
        ],
      ],
      ask: [
        [
          2,
          "The two schemes' authors aren't speaking. Step in?",
          ["Give them one small thing to build together.", "A shared bench. The oldest trick."],
          ["Wait until Friday passes.", "Friday is what they're not speaking about."],
          ["Order them to agree.", "Ordered schemes look it."],
        ],
      ],
    },
    kit: {
      hi: [
        "{first}. Quillmere. I fished there once.",
        { mon: "Read the brief twice. Towns hide things in it." },
        { "p-slope": "You sketched the slope. Did your legs notice it?" },
        { "p-report": "So you walked it. Where did you want to sit?" },
      ],
      chat: [
        "That river rises every spring. Ask anyone old.",
        "Their first sketches fought. Good sign.",
        { "p-boots": "My boots! They still know the way." },
      ],
      talk: [
        [
          2,
          "Quillmere wants its reading room to look important.",
          "Give them columns. Many columns.",
          "One generous door does more.",
          "Ask who in town will feel small beside it.",
        ],
      ],
      ask: [
        [
          2,
          "What would make a reading room by a river feel kind?",
          ["Light from two sides and a seat to see water.", "You have been listening."],
          ["A warm color.", "It helps on wet days."],
          ["Being grand.", "Grand rooms can be very cold."],
        ],
      ],
    },
  },
  "one-year-on": {
    larkin: {
      hi: [
        "{first}. Three months late. You noticed?",
        { thu: "All hands today. I've prepared no napkins. None." },
        { "y-offer": "You carried my offer over. What did Odunsi's face do?" },
        { "y-set-table": "One table again. I had missed the arguing." },
      ],
      chat: [
        "Odunsi emails me from twelve meters away.",
        "Councillor Ashby rings Friday. I rehearse.",
        { "y-napkin": "That napkin. We actually promised that?" },
      ],
      talk: [
        [
          5,
          "Odunsi and I both claimed the Quillmere delay is the other's.",
          "Tell Odunsi it was mine and stop there.",
          "Split it: half each, then fix it.",
          "Ask us each what we'd do differently.",
        ],
      ],
      ask: [
        [
          4,
          "A year on. Should the door still say what it says?",
          ["Only if you both still walk through it.", "Then I'd better walk over there."],
          ["It's a fine plate. Leave it.", "Fine. Plates are fine."],
          ["Take it down until Friday.", "Down? Don't even."],
        ],
      ],
    },
    juniper: {
      hi: [
        "{first}! Two kitchens again. Did you see?",
        { mon: "Nobody's eating together. I checked twice." },
        { "y-invite-back": "You asked them back. I put out extra bowls." },
        { "y-set-table": "A full table! I cried into the soup a bit." },
      ],
      chat: [
        "Larkin's side hides the good biscuits now.",
        "Late projects make people eat standing up.",
        { "y-cook-two": "Cooking for two sides again. Worth it." },
      ],
      talk: [
        [
          1,
          "Odunsi's side has gone back to their own kitchen.",
          "Carry lunch over and sit down there.",
          "Invite Ren and Sade by name for Friday.",
          "Ask what made them stop coming.",
        ],
      ],
      ask: [
        [
          3,
          "I made a cake for the client call. It sank. Serve it?",
          ["Serve it. Call it the three-months-late cake.", "Ha! Even Odunsi's side will laugh."],
          ["Trim it and serve the good bits.", "Clever and tidy."],
          ["Bin it. Not this week.", "That was my whole evening."],
        ],
      ],
    },
    pascal: {
      hi: [
        "{first}. Ashby calls Friday. What's late? All of it.",
        { wed: "Partners meet today. I want one decision." },
        { "y-setup-desk": "The new desk is up. Someone to teach. Me. Great." },
        { "y-review": "You reviewed the drawing. Kinder than I would." },
      ],
      chat: [
        "I stopped asking Ren to hurry. Mistake?",
        "Nobody owns the schedule. So nobody moves it.",
        { "y-rework": "New schedule. It has slack in it. Slack!" },
      ],
      talk: [
        [
          4,
          "The new hire drew the Quillmere stair backwards.",
          "Redraw it myself before Ashby calls.",
          "Show them and give them an hour.",
          "Sit with them and draw it together.",
        ],
      ],
      ask: [
        [
          4,
          "Larkin still adds ideas to a late project. Thoughts?",
          ["Say Friday's set is frozen, and hold it.", "Finally. Somebody."],
          ["One idea, then no more.", "One becomes five."],
          ["Let it run.", "That's how we got three months."],
        ],
      ],
    },
    odunsi: {
      hi: [
        "Good morning, {first}. Ninety-one days late.",
        { tue: "Delay review. I shall bring the minutes. All." },
        { "y-courier-mon": "The stamped permit. You are a relief." },
        { "y-ask": "You asked what we promised. Uncomfortable. Good." },
      ],
      chat: [
        "Larkin's side no longer reads my memos.",
        "Councillor Ashby is punctual. We are not.",
        { "y-find-file": "An old client's file. We kept our word, then." },
      ],
      talk: [
        [
          2,
          "Since spring, nobody signs the drawing register.",
          "Lock the printer until they do.",
          "Shorten it to three boxes.",
          "Show what the missing entries cost Quillmere.",
        ],
      ],
      ask: [
        [
          4,
          "A year on, Larkin's side calls me cold. Am I?",
          [
            "You're clear. They may need to hear you miss them.",
            "I shall draft something. Unfiled.",
          ],
          ["A little, lately.", "Lately has been long."],
          ["Very. Everyone says so.", "Everyone might put it in writing."],
        ],
      ],
    },
    ren: {
      hi: [
        "{first}. The money. I have most of it.",
        { thu: "All hands. I will say the number. Once." },
        { "y-balance": "It balances. The hole was rework." },
        { "y-show-partners": "Both partners saw the books. Nobody left." },
      ],
      chat: [
        "Two kitchens cost two coffee budgets.",
        "A lost drawing cost us three weeks.",
        { "y-receipts": "Your receipts. One is from a kite shop." },
      ],
      talk: [
        [
          2,
          "Pascal sent Ashby a drawing I haven't checked.",
          "Recall it at once and say why.",
          "Check it now and send a correction.",
          "Ask him to wait for me next time.",
        ],
      ],
      ask: [
        [
          2,
          "Part of the delay is my mistake. Say so Friday?",
          ["Yes, with the fix and a new check.", "That is what I'll do. Thank you."],
          ["Only if Ashby asks.", "Quiet things come back."],
          ["Leave it out. It's past.", "I would not sleep."],
        ],
      ],
    },
    sade: {
      hi: [
        "{first}. The model fell. Don't ask.",
        { mon: "Shelf gave way. Library's in pieces." },
        { "y-rescue": "Walls are back up. You saved the river." },
        { "y-plant": "First plant's in. Real scale. Very nice." },
      ],
      chat: [
        "Nobody's opened the model shop in weeks.",
        "The planters by the door are bare. Shame.",
        { "y-put-table": "It's on the table. Both sides keep looking." },
      ],
      talk: [
        [
          2,
          "Ashby wants a mended model Friday. Glue wants Saturday.",
          "Carry it wet.",
          "Tape the fast parts and say nothing.",
          "Say what's mended and what isn't.",
        ],
      ],
      ask: [
        [
          4,
          "The real site has new trees. Change the model?",
          ["Yes, at their true height.", "Honest shade. Good."],
          ["A few, for charm.", "Charm is allowed. In small amounts."],
          ["No. It's late enough.", "Late, and wrong."],
        ],
      ],
    },
    ambrose: {
      hi: [
        "{first}. A year, and the kettles separated.",
        { fri: "Ashby calls today. Phone's charged. I checked." },
        { "y-post": "House rules are up. Read twice, mocked once." },
        { "y-courier": "The set's with the courier. I can feel my legs." },
      ],
      chat: [
        "My second merger came apart in month thirteen.",
        "The complaint jar is full. Ominous.",
        { "y-plant-water": "You watered the plant. It remembers Larkin's side." },
      ],
      talk: [
        [
          3,
          "Someone wrote “LATE” on the other side's fridge.",
          "Pin it up and name names.",
          "Swap it for a kind note.",
          "Have a quiet word with whoever did it.",
        ],
      ],
      ask: [
        [
          4,
          "The complaint jar is full of late-project notes. Read it?",
          ["Read the themes, never the names.", "Kind and useful."],
          ["Read them all on Friday.", "In front of the client's call? Brave."],
          ["Burn them unread.", "Tempting. No."],
        ],
      ],
    },
    kit: {
      hi: [
        "{first}. Late, I hear. The chapel was too.",
        { wed: "They both came to see me. Separately, of course." },
        { "y-advice": "Did they take my advice? Half? That's plenty." },
        { "y-read": "You read them their own promise. Braver than me." },
      ],
      chat: [
        "Every good building was late. So were bad ones.",
        "A year is when offices find out what they are.",
        { "y-walk": "You walked both kitchens. Which smelled lonely?" },
      ],
      talk: [
        [
          3,
          "They want me to chair Friday's call. Should I?",
          "No. Let them manage alone.",
          "Sit in and say nothing.",
          "Ask what they're afraid Ashby will hear.",
        ],
      ],
      ask: [
        [
          3,
          "Three months late. Redraw, or finish what's there?",
          ["See what's built, then decide together.", "Both studios, in one breath."],
          ["Redraw. Do it right.", "Ashby will have retired."],
          ["Finish it exactly as drawn.", "Mistakes and all."],
        ],
      ],
    },
  },
};
