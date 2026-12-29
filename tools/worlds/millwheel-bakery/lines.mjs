// What each person says in each week (SCR-2510): greetings, small talk and one work talk and
// social question of their own. See docs/world-designs/best-practices.md, "Lines of this week".
export const LINES = {
  "fair-week": {
    mabel: {
      hi: [
        "{first}. Taller than the door, they want it.",
        { tue: "Find the margin before you find the flour." },
        { "a-find-stain": "You found the stain. Nutmeg, or tears?" },
        { "a-margin": "You've read 1978's margin. Now you're dangerous." },
      ],
      chat: [
        "Nobody's made the tall one since 1978. Nobody dared.",
        "The door is six foot two. I measured.",
        { "a-restore": "Recipe's whole again. Gran can rest." },
      ],
      talk: [
        [
          1,
          "The 1978 note is stained where the oven time was.",
          "Guess long. Fairs forgive brown.",
          "Ask who was here in 1978.",
          "Test one small layer first.",
        ],
      ],
      ask: [
        [
          1,
          "Is the 1978 cake worth making again?",
          ["Yes, because someone still remembers eating it.", "Osric cried. Don't say I said."],
          ["If it wins.", "It's a fair, not a war."],
          ["Make a new one.", "Then why keep the tin?"],
        ],
      ],
    },
    osric: {
      hi: [
        "{first}. The fair's cake needs forty pounds of flour.",
        { wed: "Fair day. Wind holding. So far." },
        { "a-grease": "The shaft runs quiet. That was you." },
        { "a-grind": "A whole sack. Sixteen ounces to the pound." },
      ],
      chat: [
        "In 1978 the sails lost a slat. Same week.",
        "A tall cake wants fine flour. Fine wants time.",
        { "a-weigh": "Your weights were exact. I checked. Twice." },
      ],
      talk: [
        [
          1,
          "No wind, and the fair cake's flour isn't ground.",
          "Use shop flour. Who'd know?",
          "Grind half and blend.",
          "Watch the sails an hour and plan.",
        ],
      ],
      ask: [
        [
          4,
          "How should a cake taller than the door be measured?",
          ["In layers, each one that fits through.", "Sensible. In layers."],
          ["By eye.", "Your eye and the doorframe disagree."],
          ["After it's baked.", "After is too late."],
        ],
      ],
    },
    pim: {
      hi: [
        "{first}. Cake. Loft. Hill. In that order?",
        { tue: "A cake has to get upstairs. Not by me alone." },
        { "a-change": "Change counted. Not one egg in it." },
        { "a-ride": "You rode along! You only screamed once." },
      ],
      chat: [
        "Fair field's at the bottom. Cake's at the top.",
        "Nine minutes down with a cake. Eight if brave.",
        { "a-cake-up": "It's in the loft. Now it has to come back. Ha." },
      ],
      talk: [
        [
          1,
          "Tall cake and the bun round, same morning, one cart.",
          "Stack both and fly.",
          "Cake alone, buns after.",
          "Ask Hettie which can wait.",
        ],
      ],
      ask: [
        [
          1,
          "Fair cake down the hill: fast or first?",
          ["Whole. Then as fast as whole allows.", "Ha. Fine. Walking pace. Ugh."],
          ["Fast.", "Now you're talking. Probably wrong."],
          ["First.", "First to drop it."],
        ],
      ],
    },
    hettie: {
      hi: [
        "{first}! The whole valley's asking about the cake.",
        { mon: "First day, love. Fair's Wednesday. Eat now." },
        { "a-sign": "That sign! Two people bought buns at it." },
        { "a-likes": "You learned who likes what. Now you're family." },
      ],
      chat: [
        "Vicar says in 1978 it needed a ladder.",
        "There's money on the slate about the cake's height.",
        { "a-berries": "Those berries! Somebody hide them from Lark." },
      ],
      talk: [
        [
          3,
          "Folk at the counter say the tall cake will fall.",
          "Bet them a bun it won't.",
          "Say come and see on Wednesday.",
          "Ask who saw the last one.",
        ],
      ],
      ask: [
        [
          1,
          "Someone at the counter remembers 1978. Now what?",
          ["Sit them down with tea and listen.", "Margin gold, that."],
          ["Ask them for the recipe.", "In the queue? Poor dear."],
          ["Smile and serve.", "And lose the only witness."],
        ],
      ],
    },
    barnaby: {
      hi: [
        "{first}. Berta takes it sideways or not at all.",
        { wed: "Fair day. Last layer. Don't open my door." },
        { "a-loaf": "You pulled a loaf right. I logged it." },
        { "a-last-layer": "Last layer's out. In the log in red." },
      ],
      chat: [
        "Seven layers. Two ovens. One me.",
        "Nobody asks the ovens about tall cakes.",
        { "a-rules": "Three rules. You know them. Good." },
      ],
      talk: [
        [
          4,
          "Cake layers and fair buns both want the hot oven.",
          "Cram them in together.",
          "Layers first, buns after.",
          "Write the hours out before lighting.",
        ],
      ],
      ask: [
        [
          4,
          "A tall cake. Would you bake it without a timer?",
          ["Never. Seven layers, seven timers.", "Good. I have six. Bring one."],
          ["By smell.", "Your nose isn't in the log."],
          ["Sure.", "Out."],
        ],
      ],
    },
    lark: {
      hi: [
        "{first}! Taller than the door. TALLER.",
        { mon: "1978 had four tiers. I want five." },
        { "a-ice": "You iced from memory! Mabel's memory!" },
        { "a-eggs": "Eggs! Royal icing is saved." },
      ],
      chat: [
        "The fair judges look up. I'm planning for that.",
        "Sugar windmill on top? Small. Ish.",
        { "a-cake-up": "In the loft! I can reach the top. Just." },
      ],
      talk: [
        [
          4,
          "The fair cake leans, and it's not even iced yet.",
          "Ice it thick and hope.",
          "Put a dowel through it.",
          "Take the top tier off and relevel.",
        ],
      ],
      ask: [
        [
          4,
          "Who should cut the first slice at the fair?",
          ["Whoever remembers the last one.", "Oh! That's lovely. I hate that."],
          ["You.", "Me! I'd faint."],
          ["The mayor.", "The mayor wasn't even born."],
        ],
      ],
    },
    fennel: {
      hi: [
        "{first}. Admiral wants to see this tall cake.",
        { tue: "Berries are ready. Fair-ready, mind." },
        { "a-goose": "Admiral's fed. He won't eat the cake now. Much." },
        { "a-sweep": "Loft's swept. Room for a very tall guest." },
      ],
      chat: [
        "Old folk say the 1978 cake left in a hay cart.",
        "A goose and a tall cake. Keep them apart.",
        { "a-slice": "Heard the first slice sold. Who got it?" },
      ],
      talk: [
        [
          2,
          "Admiral keeps eyeing the loft where the cake goes.",
          "Shoo him with the broom.",
          "Shut him in the yard for the day.",
          "Feed him first and see.",
        ],
      ],
      ask: [
        [
          3,
          "Good rumor: the cake's taller than the church. Stop it?",
          ["Let it run, and invite them to see.", "A rumor with a date. Lovely."],
          ["Correct it.", "Spoilsport. Admiral agrees."],
          ["Make it bigger.", "Then Lark will try."],
        ],
      ],
    },
  },
  "runaway-starter": {
    mabel: {
      hi: [
        "{first}. A hundred years old and it's walked off.",
        { wed: "No starter, no bread. Look in the warm places." },
        { "b-crock": "You saw the crock. Scraped, not spilled." },
        { "b-open": "It was in the cupboard. My knees wept." },
      ],
      chat: [
        "My grandmother fed that starter through a flood.",
        "The margin says: never leave it cold.",
        { "b-feed": "It's bubbling again. Clever hands." },
      ],
      talk: [
        [
          4,
          "If the starter's gone, do we start a new one quietly?",
          "Yes, and tell nobody.",
          "Start one, but keep looking.",
          "Ask the village who holds a share.",
        ],
      ],
      ask: [
        [
          3,
          "Who fed the starter last is in four handwritings. Add one?",
          ["Yes, date it, and say what happened.", "So the next fool knows."],
          ["Only if we find it.", "Fair."],
          ["Keep it clean.", "Clean margins lose starters."],
        ],
      ],
    },
    osric: {
      hi: [
        "{first}. Flour on the stair. Not my size.",
        { tue: "Ask me about last night. Precisely." },
        { "b-miller": "You asked me first. Accurate of you." },
        { "b-share": "A weighed share. Now there's a spare. Wise." },
      ],
      chat: [
        "Wind dropped at midnight. I heard a lid.",
        "Prints go out the door. Some have toes.",
        { "b-match": "Matched. A print is a measurement." },
      ],
      talk: [
        [
          4,
          "Someone's prints by my sacks look like the starter thief's.",
          "Name the obvious suspect.",
          "Measure them before talking.",
          "Cover them and compare all.",
        ],
      ],
      ask: [
        [
          1,
          "Why would anyone take a sourdough starter?",
          ["To feed it, perhaps. Ask who's been fretting.", "A kind theft. Possible."],
          ["To sell it.", "At what weight?"],
          ["Spite.", "Spite rarely carries crocks carefully."],
        ],
      ],
    },
    pim: {
      hi: [
        "{first}. No bread on the round. People are glaring.",
        { mon: "Crock's empty. Not me. I'd have dropped it." },
        { "b-prints": "You followed the prints? Where'd they stop?" },
        { "b-tell": "Village knows. My round is friendlier." },
      ],
      chat: [
        "Left late last night. Saw a lantern. Or a goose.",
        "Thin loaves. Customers weigh them at me.",
        { "b-loaf": "Real bread again! I smelt it from the hill." },
      ],
      talk: [
        [
          5,
          "Customers want to pay extra for the last old loaves.",
          "Take it, sell to the highest.",
          "One each, same price.",
          "Ask Hettie who needs it most.",
        ],
      ],
      ask: [
        [
          2,
          "Who decides what I say on the round about the starter?",
          ["The bakery, together, and only what's true.", "Boring. Fine. True."],
          ["You do.", "I'll say a dragon."],
          ["Say nothing.", "They'll make one up."],
        ],
      ],
    },
    hettie: {
      hi: [
        "{first}! Don't say “starter” loudly.",
        { tue: "Try the proving cupboard. I'm only saying." },
        { "b-ribbon": "Its blue ribbon! Where was it, love?" },
        { "b-night-buns": "Night buns. Someone was up baking, eh?" },
      ],
      chat: [
        "Vicar thinks it was foxes. Foxes don't use lids.",
        "Half the village saw something. All different.",
        { "b-lockup": "You read the lock-up list. Interesting, eh?" },
      ],
      talk: [
        [
          1,
          "Mrs. Plum wants to know why her loaf is flat.",
          "Blame the weather.",
          "Say we're sorry and sort it.",
          "Ask how much she's heard.",
        ],
      ],
      ask: [
        [
          2,
          "I've heard who was up last night. Bad to pass on?",
          ["Tell me, and we ask them kindly.", "Kindly. Right. Sit."],
          ["Tell everyone.", "Even I wouldn't."],
          ["Hush.", "Then you'll never know."],
        ],
      ],
    },
    barnaby: {
      hi: [
        "{first}. Somebody opened my oven at night.",
        { wed: "No starter in the log since Sunday." },
        { "b-bank": "Fire banked right. It stayed in all night." },
        { "b-log": "You read the oven log. Note the gap." },
      ],
      chat: [
        "Yeast bread. In my ovens. The shame.",
        "Whoever walked in left floury prints on my peel.",
        { "b-ash": "Ash swept. No crocks in it. Good." },
      ],
      talk: [
        [
          1,
          "The oven log has a gap the night the starter went.",
          "Fill it in from memory.",
          "Leave it and mark it “unknown”.",
          "Ask each who was in, then write.",
        ],
      ],
      ask: [
        [
          2,
          "New rule for the starter. How many?",
          ["One: whoever moves it writes it down.", "One good one. Done."],
          ["Lots.", "Lots get skipped."],
          ["None. It's home.", "Home, says you."],
        ],
      ],
    },
    lark: {
      hi: [
        "{first}! I did NOT take it for sugar work.",
        { mon: "No starter. No bread. I'll ice crackers." },
        { "b-scald": "Jar's scalded. Ready for whatever we find." },
        { "b-label": "That label! Nobody loses a jar with a heart." },
      ],
      chat: [
        "I saw a print shaped like a very small boot.",
        "The starter's older than the church clock.",
        { "b-apology": "Iced apology sent. Gold lettering. Obviously." },
      ],
      talk: [
        [
          2,
          "I left the proving cupboard open for my sugar. Say so?",
          "Keep quiet till it's found.",
          "Tell Mabel alone.",
          "Tell everyone what you did.",
        ],
      ],
      ask: [
        [
          1,
          "I feel it's my fault. Is that too much?",
          ["Tell us what you did, then help look.", "Helping. Yes. Where's my lantern?"],
          ["A bit.", "A bit is still my bit."],
          ["It probably is.", "Oh. Oh no."],
        ],
      ],
    },
    fennel: {
      hi: [
        "{first}. Admiral has flour on his feet.",
        { tue: "Prints in the yard. Some are webbed." },
        { "b-measure": "Your measuring. Big feet, small feet." },
        { "b-catch": "Caught the walker! Admiral claims the credit." },
      ],
      chat: [
        "I sleep in the loft. I heard shuffling.",
        "Somebody carried something warm past the gate.",
        { "b-alibi": "So Admiral has an alibi. Don't look so shocked." },
      ],
      talk: [
        [
          5,
          "The yard gate was open the night it vanished. Mine to shut.",
          "Say it was Pim.",
          "Shut it from now on.",
          "Tell them, and walk the prints back.",
        ],
      ],
      ask: [
        [
          1,
          "Could a goose steal a starter, would you say?",
          ["He could knock it. He couldn't shut the lid.", "Admiral resents and accepts."],
          ["Easily.", "He's offended."],
          ["Geese don't think.", "He's thinking about you now."],
        ],
      ],
    },
  },
  "three-weddings": {
    mabel: {
      hi: [
        "{first}. Three weddings, one good oven.",
        { tue: "Two couples not speaking. Cakes don't care." },
        { "c-nuts": "No nuts for the Marshes' side. Good lad or lass." },
        { "c-together": "One cart, two couples' cakes. Peace by bakery." },
      ],
      chat: [
        "I iced my sister's wedding cake. She never forgave.",
        "Lemon splits if you rush. So do families.",
        { "c-tray": "They tasted. They argued. Good sign." },
      ],
      talk: [
        [
          1,
          "Lemon layers want Barnaby's time, the margin says more.",
          "Cut the time. Three cakes wait.",
          "Meet halfway and watch it.",
          "Bake a test slice first.",
        ],
      ],
      ask: [
        [
          4,
          "The bride wants a fifth tier. Today. Well?",
          ["Ask what she wants it to mean.", "Flowers. It was only flowers."],
          ["Yes.", "Then another groom doesn't eat."],
          ["No.", "Short. Like you."],
        ],
      ],
    },
    osric: {
      hi: [
        "{first}. Three cakes: ninety-six ounces of flour. Each.",
        { wed: "Noon. Three carts' worth. Weigh before you load." },
        { "c-flour": "Flour for three, exact. Nobody will thank us." },
        { "c-thank": "Thanked. That is rare. Rare is nice." },
      ],
      chat: [
        "The Marshes paid me in weights. The Fairleys in talk.",
        "Weddings are windy. I checked the tent ropes.",
        { "c-load": "Loaded low and heavy. Good balance." },
      ],
      talk: [
        [
          2,
          "One couple's order says more flour than their guests need.",
          "Make it as ordered.",
          "Weigh it out and check the list.",
          "Ask them what it's for.",
        ],
      ],
      ask: [
        [
          2,
          "North wind for noon. Move the green tables?",
          ["Turn them side on, and weight the cloths.", "You think like a miller."],
          ["Wait and see.", "Seeing is cake in grass."],
          ["Move indoors.", "Three weddings? Where?"],
        ],
      ],
    },
    pim: {
      hi: [
        "{first}. Three cakes, one hill, one of me.",
        { tue: "Seating plan first. Then cakes. Then I fly." },
        { "c-sample": "Sample delivered. They ate it on the step." },
        { "c-tall": "The tall one's down. I didn't breathe." },
      ],
      chat: [
        "One couple's at each end of the green.",
        "If I drop one, which is safest? Asking.",
        { "c-buns": "Last buns gone. Cart's all cake now." },
      ],
      talk: [
        [
          3,
          "Each couple wants their cake down first.",
          "Fastest rolls first.",
          "Shortest trip order, and say so.",
          "Ask both which hour matters.",
        ],
      ],
      ask: [
        [
          2,
          "Who decides the order of the three cakes?",
          ["We agree it with all three, today.", "A meeting. On a cart day. Fine."],
          ["Whoever paid first.", "Then there's a fourth argument."],
          ["You, on the day.", "I'll pick by hill."],
        ],
      ],
    },
    hettie: {
      hi: [
        "{first}! Guess who's not speaking to whom.",
        { mon: "Three couples at my counter. Loudly." },
        { "c-quarrel": "Now you know the quarrel. All over a hedge." },
        { "c-feud": "You seated them! Far apart, I hope." },
      ],
      chat: [
        "One aunt says she'll sit nowhere near the other.",
        "I've a button jar for guesses on who cries first.",
        { "c-toast": "Your toast! Even the hedge people clapped." },
      ],
      talk: [
        [
          5,
          "Both feuding mothers want the counter's good table at once.",
          "Hide in the flour store.",
          "One now, one after, with buns.",
          "Seat them both and pour.",
        ],
      ],
      ask: [
        [
          3,
          "A table on the green for both feuding families?",
          ["One long table, each with a job on it.", "Nobody fights holding a teapot."],
          ["Two tables, far apart.", "Peaceful and sad."],
          ["No tables.", "They'll fight standing."],
        ],
      ],
    },
    barnaby: {
      hi: [
        "{first}. Three cakes. One decent oven. Hours matter.",
        { wed: "It's noon at noon. Not after." },
        { "c-hours": "Your oven hours work. I've copied them." },
        { "c-save": "You saved the day. Don't let it be a habit." },
      ],
      chat: [
        "Right oven takes two tiers. Left one sulks.",
        "Weddings. Everyone wants to peek.",
        { "c-lemon": "Lemon's out, level. I nearly smiled." },
      ],
      talk: [
        [
          2,
          "Left oven runs hot and we need it for the third cake.",
          "Use it and turn often.",
          "Lower it and bake longer.",
          "Check it with a test layer.",
        ],
      ],
      ask: [
        [
          3,
          "Up since three for three weddings. Say something.",
          ["What goes in next, and who can help?", "Lemon. And you. Fine."],
          ["Nearly done.", "Nowhere near."],
          ["You look tired.", "I am the oven master. Out."],
        ],
      ],
    },
    lark: {
      hi: [
        "{first}! Three cakes, three styles, ONE me.",
        { mon: "Lemon layers and a seating plan. Thrilling." },
        { "c-spare": "A spare! I can relax. I won't." },
        { "c-ice": "All three iced! Don't breathe near any." },
      ],
      chat: [
        "One couple wants doves. One wants no doves.",
        "The third couple just wants cake. Bless them.",
        { "c-ribbons": "Ribbons! Blue for Marsh, green for Fairley." },
      ],
      talk: [
        [
          2,
          "Two feuding brides chose the very same icing.",
          "Say nothing. They'll see at noon.",
          "Change one's ribbons.",
          "Tell them both and let them choose.",
        ],
      ],
      ask: [
        [
          3,
          "Which cake will they clap for most?",
          ["The one that looks most like its couple.", "Then I'd better meet them."],
          ["The tallest.", "I knew it!"],
          ["They won't clap.", "Cruel."],
        ],
      ],
    },
    fennel: {
      hi: [
        "{first}. Admiral expects an invitation.",
        { tue: "I heard the cousins are swapping seats." },
        { "c-names": "Names copied. Three brides, no smudges." },
        { "c-cousin": "The last cousin's seated. Beside a goose?" },
      ],
      chat: [
        "The green's mine on Sundays. Borrowed for love.",
        "Rose petals or blackberries? Petals. Fine.",
        { "c-calm": "Lark's calm. I offered a berry." },
      ],
      talk: [
        [
          4,
          "I know why the two couples aren't speaking. Tell?",
          "Tell it at the counter.",
          "Keep it, and seat them apart.",
          "Tell the one who can mend it.",
        ],
      ],
      ask: [
        [
          3,
          "Good rumor for a wedding week, would you say?",
          ["One that makes two people like each other.", "Ooh. I could start that."],
          ["Who's rich.", "Dull. True, though."],
          ["No rumors.", "Admiral is disappointed."],
        ],
      ],
    },
  },
};
