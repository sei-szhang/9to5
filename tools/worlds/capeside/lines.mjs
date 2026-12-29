// What each person says in each week (SCR-2510): greetings, small talk and one work talk and
// social question of their own. See docs/world-designs/best-practices.md, "Lines of this week".
export const LINES = {
  "gadget-monday": {
    meridian: {
      hi: [
        "{first}! Parade Friday. Which side of me is the float?",
        { wed: "Something's off in the wiring. Not my chin." },
        { "g-shakes": "That shake! I flexed at it for a full minute." },
        { "g-radios": "Radios charged. I can hear myself on all of them." },
      ],
      chat: [
        "No technician, five floors, one parade. Heroic!",
        "Fizz says the sprayer is fine. It dyed my glove.",
        { "g-reassure": "You reassured me. I needed that. Don't tell Gust." },
      ],
      talk: [
        [
          2,
          "Parade week and no technician. What do I tell the Courant?",
          "Tell them the gadgets are perfect.",
          "Say we have new help and leave it there.",
          "Ask what they've already heard.",
        ],
      ],
      ask: [
        [
          1,
          "I don't know where the van keys are. Admit it?",
          ["Yes, and ask who drove it last.", "Honesty! Tuck will faint."],
          ["Say the keys are classified.", "Classified keys. Very me."],
          ["Blame the last technician.", "They're at the circus. Unkind."],
        ],
      ],
    },
    fizz: {
      hi: [
        "{first}. The sprayer is loaded. Do not sneeze.",
        { mon: "Small wrench is missing. Somewhere. Small." },
        { "g-wrench": "The small wrench! I could kiss it. I won't." },
        { "g-fault": "You traced it. The fault was... not mine? Mostly." },
      ],
      chat: [
        "The last technician labeled nothing. Nothing!",
        "Parade colors and a pressure hose. What could go wrong?",
        { "g-unshrink": "It's full size again. So is my confidence." },
      ],
      talk: [
        [
          2,
          "Meridian wants a confetti cannon built before the parade.",
          "Build it. Test it on the day.",
          "Build a small one and test it first.",
          "Ask what Meridian wants people to see.",
        ],
      ],
      ask: [
        [
          2,
          "The signal lamp works if you thump it. Fixed?",
          ["Find out why the thump helps.", "Loose wire! You have the gift."],
          ["Thump it daily.", "A thumping rota. Hm."],
          ["Sure. Fixed.", "Then it'll die at the parade."],
        ],
      ],
    },
    pip: {
      hi: [
        "{first}! The van and I are parade ready. Mostly me.",
        { fri: "Parade day! Capes on! Is mine straight?" },
        { "g-manual": "Did you read my manual? The margins are mine." },
        { "g-polish": "The van shines. I saw my own mask. Future mask." },
      ],
      chat: [
        "Friday I ride up front. I haven't asked yet.",
        "The old technician let me hold the big wrench.",
        { "g-keys": "Keys found. I was not sitting on them. Much." },
      ],
      talk: [
        [
          2,
          "The parade van needs a name by Friday. Meridian wants his.",
          "Paint “Pip” on it tonight.",
          "Put three names to the team.",
          "Ask what Meridian thinks the van does.",
        ],
      ],
      ask: [
        [
          1,
          "If the parade goes well, am I ready to be a hero?",
          ["You've already done a hero's chores.", "I have! I counted bricks!"],
          ["Maybe next parade.", "Next parade. I'll circle it."],
          ["Heroes don't polish vans.", "Oh. I'll just... finish the hubcap."],
        ],
      ],
    },
    nan: {
      hi: [
        "{first}. The technician left. The wall bill stayed.",
        { thu: "Blackout or not, receipts are due." },
        { "g-damage": "Damage log received. Itemized. I'm moved." },
        { "g-receipt": "The receipt. In the fridge, I assume." },
      ],
      chat: [
        "Parade confetti is billed by the kilo.",
        "A shrunk toolbox is still a full-price toolbox.",
        { "g-audit": "Badges audited. One extra Meridian." },
      ],
      talk: [
        [
          2,
          "The sprayer dyed the lobby. Repainting costs a float.",
          "Cut the float.",
          "Price both and let them vote.",
          "Check what Fizz's budget still holds.",
        ],
      ],
      ask: [
        [
          3,
          "Who pays for the wall Meridian flexed through?",
          ["Log how it happened, then decide.", "A fair ledger. Thank you."],
          ["Meridian, out of pocket.", "His pockets are decorative."],
          ["The city.", "The city has stopped answering."],
        ],
      ],
    },
    gust: {
      hi: [
        "{first}. Parade's Friday. Lamp's still slow.",
        { wed: "Planning meeting today. Make it short." },
        { "g-lamp-fix": "Lamp works. Instantly. Almost." },
        { "g-handout": "Radios out. Everyone's late anyway." },
      ],
      chat: [
        "I run the parade route in four seconds.",
        "Gadgets break slower than I move. Barely.",
        { "g-bulb": "New bulb. Bright. Fine. Good." },
      ],
      talk: [
        [
          4,
          "The parade moves at walking pace. Walking!",
          "Run it. Let them catch up.",
          "Run ahead, loop back, wave.",
          "Ask what the route needs from me.",
        ],
      ],
      ask: [
        [
          1,
          "The van's broken. Plan first or go first?",
          ["One minute of plan, then go.", "One. I counted. Fine."],
          ["Go. Fix it on the way.", "That's how the lamp happened."],
          ["Plan it until Friday.", "Friday is the parade!"],
        ],
      ],
    },
    marigold: {
      hi: [
        "{first}! Parade cake or everyday cake?",
        { tue: "Parade colors are drying. Sit on nothing." },
        { "g-fanmail": "Fan mail sorted! Meridian only wrote four of them." },
        { "g-cake": "That cake! The candles are still smoking." },
      ],
      chat: [
        "The school's coming on Friday. Little capes!",
        "The phones keep asking if the parade's on.",
        { "g-chairs": "Chairs laid. Sit before Meridian does." },
      ],
      talk: [
        [
          4,
          "Three hundred parade fans want a reply before Friday.",
          "Send one card to everybody.",
          "Get each hero to sign ten.",
          "Read some first and see what they ask.",
        ],
      ],
      ask: [
        [
          1,
          "A child's crying: the float's Meridian is bigger.",
          ["Ask which hero they came to see.", "It was Mothwing. Oh, lovely."],
          ["Give them confetti.", "They'll cry in color."],
          ["Say it's only a float.", "Tell Meridian that."],
        ],
      ],
    },
    stone: {
      hi: [
        "{first}. Parade route is under review. By me.",
        { thu: "Lights out is not an excuse for no badge." },
        { "g-fuse": "Fuse code. Entered correctly. Once." },
        { "g-sprayer": "Sprayer reset. My boots remain green." },
      ],
      chat: [
        "The technician's badge was returned. Properly.",
        "Five floors. Nine doors. One of me.",
        { "g-badges": "New badges. Visible. Beautiful." },
      ],
      talk: [
        [
          2,
          "A parade float arrived. No paperwork. It is very large.",
          "Send it away.",
          "Hold it outside and call the sender.",
          "Check today's list again first.",
        ],
      ],
      ask: [
        [
          2,
          "Fizz props the lab door open for fumes. You?",
          ["Ask why, then find a safe way.", "A vent. I will request a vent."],
          ["Close it quietly.", "Then Dr. Fizz turns green."],
          ["Leave it.", "A door is a promise."],
        ],
      ],
    },
    mothwing: {
      hi: [
        "Sit, {first}. You're the new fixer. Brave.",
        { mon: "Five floors of broken things. Start with tea." },
        { "g-oldcape": "My old cape! It smells of 1970s parades." },
        { "g-story": "You heard my story. Most leave at the backwards bit." },
      ],
      chat: [
        "Every parade, something shrinks. It's tradition.",
        "The last one left for a circus. Sensible.",
        { "g-wave": "You waved. A proper wave. Elbow and all." },
      ],
      talk: [
        [
          3,
          "The young ones want a parade with no old heroes.",
          "March in anyway.",
          "Offer to wave from the van.",
          "Ask them what the parade is for.",
        ],
      ],
      ask: [
        [
          1,
          "Meridian and Fizz aren't speaking before the parade.",
          ["Give them one float to finish together.", "A shared float. Old magic."],
          ["Let the parade do it.", "It might. It might not."],
          ["Order them to shake hands.", "Fizz would electrify it."],
        ],
      ],
    },
  },
  "secret-identities": {
    meridian: {
      hi: [
        "{first}! A reporter. Do I look ordinary?",
        { wed: "Someone's been printing. Was it flattering?" },
        { "s-warn": "You warned me. I've removed one cape." },
        { "s-album": "The photo album is hidden. Even from me?" },
      ],
      chat: [
        "By day I sell insurance. Heroically.",
        "Dana Quill smiled at me. Dangerous.",
        { "s-rows": "Rows renamed. I'm now “Staff Member B”. B!" },
      ],
      talk: [
        [
          2,
          "Dana Quill asked where I go on weekends.",
          "Tell them a splendid story.",
          "Say golf and change the subject.",
          "Ask why they'd like to know.",
        ],
      ],
      ask: [
        [
          4,
          "I keep posing near the reporter. Do I give us away?",
          ["A little. Stand like you're tired.", "Tired. I'll rehearse tired."],
          ["Just slouch.", "Meridian does not slouch."],
          ["Not at all.", "Good. Watch this."],
        ],
      ],
    },
    fizz: {
      hi: [
        "{first}. If they ask, I teach piano. Badly.",
        { tue: "That reporter touched a lever. A real lever." },
        { "s-glasses": "My glasses! Civilian me can see again." },
        { "s-build": "The decoy smokes convincingly. Proud." },
      ],
      chat: [
        "My neighbor thinks the sparks are baking.",
        "Six inventions to hide, one visitor pass.",
        { "s-voice": "It has a voice now. It won't tell. I asked." },
      ],
      talk: [
        [
          3,
          "Dana wants to see “that humming cupboard”.",
          "Show them. It's only a prototype.",
          "Say it's a boiler and lock it.",
          "Ask what they heard it do.",
        ],
      ],
      ask: [
        [
          1,
          "A decoy gadget to fool Dana. Will it work?",
          ["Test it on Stone first.", "Stone asked for its badge. Pass."],
          ["Probably.", "Probably is not data."],
          ["No need to check.", "Then it'll catch fire on page one."],
        ],
      ],
    },
    pip: {
      hi: [
        "{first}! I'm just a normal kid. Normal pose.",
        { mon: "Don't call me Sidekick today. Call me Tuck." },
        { "s-civvies": "Civvies on. I look so regular it's scary." },
        { "s-secret": "You kept it. Sidekick's honor." },
      ],
      chat: [
        "Dana asked if I know any heroes. I sweated.",
        "Meridian waved at me in civvies. Twice.",
        { "s-ask-pip": "I'm fine. Thanks for asking the gentle way." },
      ],
      talk: [
        [
          5,
          "Dana says interns around here “never say anything”.",
          "Say something amazing to prove it wrong.",
          "Talk about the bus for an hour.",
          "Ask what they're really after.",
        ],
      ],
      ask: [
        [
          2,
          "If my secret gets out, is being a hero over?",
          ["It changes things. We'd still have your back.", "My back. Okay. Okay."],
          ["It won't get out.", "You can't know that!"],
          ["Probably, yes.", "I'm going to sit under the desk."],
        ],
      ],
    },
    nan: {
      hi: [
        "{first}. A reporter asked about our paint budget.",
        { thu: "One day left. Shred nothing I need." },
        { "s-faces": "Names matched to masks. That sheet now burns." },
        { "s-invoices": "Invoices pulled. “Cape repair” was a clue." },
      ],
      chat: [
        "I've retitled “villain damage” as “weather”.",
        "Every secret leaves a receipt.",
        { "s-logs": "Logs checked. Now ask who was up." },
      ],
      talk: [
        [
          1,
          "Dana wants the accounts. “Spandex” is on line four.",
          "Hand them over. Nobody reads.",
          "Show a summary only.",
          "Check what we're obliged to show.",
        ],
      ],
      ask: [
        [
          2,
          "The secret fund is two coins out. With Dana here?",
          ["Chase it quietly, and write it down.", "Quiet and written. Perfect."],
          ["Leave it until Saturday.", "Reporters love two coins."],
          ["Add two coins.", "That is how scandals start."],
        ],
      ],
    },
    gust: {
      hi: [
        "{first}. Deadline's Friday. Walk. Normally.",
        { tue: "I jogged past Dana too fast. Oops." },
        { "s-prep": "Prepped. I'm slow now. It hurts." },
        { "s-courier-wed": "Proof sheet's here. My blur's in frame six." },
      ],
      chat: [
        "By day I deliver parcels. Early.",
        "The pigeons know who I am. They're loyal.",
        { "s-blur": "Footage blurred. It was already a blur." },
      ],
      talk: [
        [
          2,
          "Dana timed me across the lobby. Twice.",
          "Deny it. Faster.",
          "Walk slowly past them all day.",
          "Ask what they wrote down.",
        ],
      ],
      ask: [
        [
          2,
          "The reporter walks so slowly. What do I do?",
          ["Match their pace. It's cover.", "Cover. Fine. Agony, but fine."],
          ["Look busy elsewhere.", "Elsewhere is where I'm fast."],
          ["Carry them.", "That's... the headline."],
        ],
      ],
    },
    marigold: {
      hi: [
        "{first}! Visitor's here. I've brewed a distraction.",
        { fri: "Last day with Dana. Smile like a dentist." },
        { "s-tea": "Dana had three cups. Very chatty. Very slowed." },
        { "s-goodbye": "They left with cake and no scoop. Bravo." },
      ],
      chat: [
        "I know everyone's day job. I send cards.",
        "Mothwing says Dana seems lonely. Is that news?",
        { "s-distract": "I talked about birthdays for forty minutes." },
      ],
      talk: [
        [
          3,
          "Dana eats lunch alone at my desk. Do I invite them?",
          "Yes, at the big table with everyone.",
          "Just the two of us, in reception.",
          "Ask what they're working on first.",
        ],
      ],
      ask: [
        [
          1,
          "A hero is crying: their neighbor saw the cape.",
          ["Ask what the neighbor actually saw.", "A tea towel, maybe! Oh, good."],
          ["Tell them to move.", "Move! Over one tea towel?"],
          ["Say it'll blow over.", "Capes don't blow over. Well, they do."],
        ],
      ],
    },
    stone: {
      hi: [
        "{first}. Visitor badge: issued. Watched.",
        { wed: "Unattended printing has occurred." },
        { "s-badge": "Guest badge is correct. It opens nothing." },
        { "s-lockfix": "Door lock repaired. I tried it forty times." },
      ],
      chat: [
        "By day I am also a guard. Nobody suspects.",
        "Dana asked what is in the vault. I said “air”.",
        { "s-report": "Report received. I read it. Then again." },
      ],
      talk: [
        [
          5,
          "Dana Quill says they are cleared for the fourth floor.",
          "Refuse and escort them out.",
          "Say wait while I call upstairs.",
          "Ask who cleared them, and check.",
        ],
      ],
      ask: [
        [
          1,
          "Is there a good reason to lie to a reporter?",
          ["We can say “I can't discuss that”.", "True and visible. I like it."],
          ["Small ones are fine.", "Small ones wear badges too."],
          ["Lie freely.", "No."],
        ],
      ],
    },
    mothwing: {
      hi: [
        "Sit, {first}. In my day reporters wore hats.",
        { mon: "A pass for one week. Plenty of time to slip." },
        { "s-diary-find": "My diary. You didn't read page forty?" },
        { "s-closed": "Still closed. There's a good soul." },
      ],
      chat: [
        "I was unmasked once. Nobody cared by Tuesday.",
        "Dana's mother covered my first rescue.",
        { "s-trophy": "That trophy said my real name. Good move." },
      ],
      talk: [
        [
          1,
          "Meridian and Stone differ on throwing Dana out.",
          "Side with whoever's louder.",
          "Offer to show Dana the costume room, empty.",
          "Ask each what they fear gets printed.",
        ],
      ],
      ask: [
        [
          3,
          "A young one wants to tell Dana everything.",
          ["Ask them who else it would expose.", "Yes. A secret is rarely only yours."],
          ["Forbid it.", "I was forbidden. I did it."],
          ["Let them.", "And eight others with them."],
        ],
      ],
    },
  },
  "villains-intern": {
    meridian: {
      hi: [
        "{first}! Gloom's filing clerk. In my tower!",
        { thu: "Hearing today. I'll be grave. From the left." },
        { "v-soothe": "I'm soothed. The toaster ray is not invited." },
        { "v-introduce": "You introduced Robin round. Brisk. Heroic, even." },
      ],
      chat: [
        "The toaster ray went off. It singed my poster.",
        "Robin alphabetized my press clippings. Suspicious!",
        { "v-times": "Badge times! I was posing at all of them." },
      ],
      talk: [
        [
          5,
          "Half the team wants Robin out before the vote.",
          "I'll dismiss them today. Decisive.",
          "Hold the vote, with the facts up.",
          "Ask Robin to tell it first.",
        ],
      ],
      ask: [
        [
          1,
          "I suspected Robin first. What if I'm wrong?",
          ["Say so, in front of everyone.", "A humble pose. I'll invent one."],
          ["Quietly move on.", "Robin would notice."],
          ["A leader is never wrong.", "That's on a poster. Hm."],
        ],
      ],
    },
    fizz: {
      hi: [
        "{first}. Someone's touching my wires. Not you?",
        { mon: "The toaster ray fired on its own. Rude." },
        { "v-toaster": "Toaster ray behaves. It makes toast. Sad." },
        { "v-rewire": "Lab rewired. Now any meddling leaves a mark." },
      ],
      chat: [
        "Gloom's labels were very tidy. I'm jealous.",
        "Robin knows a capacitor. Intriguing. Alarming.",
        { "v-count": "The parts count is off by one. One what?" },
      ],
      talk: [
        [
          2,
          "Robin knows Gloom's designs. Use that?",
          "Use it all, today.",
          "Try one idea with me watching.",
          "Ask Robin what they're comfortable sharing.",
        ],
      ],
      ask: [
        [
          3,
          "Who fired the ray: a guess or a test?",
          ["Test it, then name no one till it shows.", "Method! Exactly method."],
          ["Guess: the intern.", "A guess wearing goggles."],
          ["Who cares, it's off.", "It'll be on again."],
        ],
      ],
    },
    pip: {
      hi: [
        "{first}! There's someone newer than me!",
        { wed: "The van's next on the meddler's list. My van!" },
        { "v-welcome-plan": "Your welcome plan had balloons. Robin smiled." },
        { "v-lunch": "Lunch with Robin! They like buses too. Friend." },
      ],
      chat: [
        "Robin carries bags like a pro. Am I replaceable?",
        "I never worked for a villain. Is that a gap?",
        { "v-van": "The van lives. Suspects: fewer by one van." },
      ],
      talk: [
        [
          1,
          "Robin might get the promotion I was after.",
          "Mention their old boss. Loudly.",
          "Ask for mine and say nothing of theirs.",
          "Ask Robin what they're hoping for.",
        ],
      ],
      ask: [
        [
          3,
          "Is it silly that I like the intern now?",
          ["Not at all. You saw how they work.", "They restocked the socks. Hero stuff."],
          ["Wait for the vote.", "The vote can't vote on lunch."],
          ["Yes, very.", "Oh. I'll hide the friendship bracelet."],
        ],
      ],
    },
    nan: {
      hi: [
        "{first}. A villain's payslip is on Robin's file.",
        { tue: "Parts are missing. Parts cost money." },
        { "v-stock": "Shelves stocked. Every part counted. Twice." },
        { "v-own": "Someone owned up. My column is relieved." },
      ],
      chat: [
        "Robin files receipts in date order. Unheard of.",
        "Gloom paid late. That is the true villainy.",
        { "v-spares": "Spares ordered, under “incidents”." },
      ],
      talk: [
        [
          4,
          "The missing parts would cost Robin a month's pay.",
          "Deduct it now.",
          "Hold it until the vote.",
          "Trace each part first.",
        ],
      ],
      ask: [
        [
          1,
          "Robin brought receipts from Gloom's. Why keep them?",
          ["People keep receipts to be believed.", "Yes. So do I."],
          ["To claim expenses.", "Then they're optimistic."],
          ["Evidence of crimes.", "Itemized crimes. Rare."],
        ],
      ],
    },
    gust: {
      hi: [
        "{first}. Intern. Toaster. Connected? Quick.",
        { thu: "Vote's close. Decide fast." },
        { "v-lamp": "Lamp tested. Fired on command only." },
        { "v-binoculars": "Binoculars. Now I can see it happen slowly." },
      ],
      chat: [
        "I suspected Robin in under a second.",
        "Robin kept up with me. Once. Huh.",
        { "v-run": "Ran it. Took forever. Six minutes." },
      ],
      talk: [
        [
          1,
          "The log search takes all night. Robin's guilty, surely?",
          "Call it now. Guilty.",
          "Skim it, then decide at nine.",
          "Read all of it before anyone speaks.",
        ],
      ],
      ask: [
        [
          3,
          "Who decides about Robin, fast or right?",
          ["Everyone, at the hearing, with the times.", "Fine. Read them fast."],
          ["Meridian, on the spot.", "He'll pose for an hour first."],
          ["Me, now.", "You're quick. Too quick."],
        ],
      ],
    },
    marigold: {
      hi: [
        "{first}! Robin takes their tea black. Noted.",
        { fri: "Team breakfast! Is there a chair for Robin?" },
        { "v-findcake": "You found a cake. Morale is restored by sponge." },
        { "v-welcome": "Robin had a proper welcome. I saw them breathe." },
      ],
      chat: [
        "Nobody sits next to the intern. I do.",
        "A villain never once sent Robin a card.",
        { "v-photo": "Group photo! Robin's in it. Blinking." },
      ],
      talk: [
        [
          3,
          "Robin ate lunch in the stairwell today.",
          "March the whole team to the stairs.",
          "Take two plates and sit there.",
          "Ask if they'd like company.",
        ],
      ],
      ask: [
        [
          2,
          "Should I put Robin's birthday in the diary now?",
          ["In ink. They work here today.", "Ink! Eight hundred and one."],
          ["Pencil, until the vote.", "Pencil's so sad."],
          ["Wait and see.", "Birthdays don't wait."],
        ],
      ],
    },
    stone: {
      hi: [
        "{first}. Intern badge. Visible. Correct so far.",
        { tue: "A door log has a gap. I dislike gaps." },
        { "v-badge": "Badge issued. Robin wears it very high." },
        { "v-keys": "Keys returned. Counted. All of them." },
      ],
      chat: [
        "The intern signs in and out. Every time.",
        "Gloom never taught them badges. They learned here.",
        { "v-log": "Log fetched. It is honest. Logs are." },
      ],
      talk: [
        [
          3,
          "Robin was seen with a key after hours.",
          "Take the badge tonight.",
          "Hold the key and ask why.",
          "Check the sign-out book first.",
        ],
      ],
      ask: [
        [
          3,
          "The log says it was not Robin. Do we doubt it?",
          ["Check it once more, then trust it.", "Once more. Then done."],
          ["Trust your gut.", "I do not have rules for guts."],
          ["Lose the log.", "No."],
        ],
      ],
    },
    mothwing: {
      hi: [
        "Sit, {first}. I knew Gloom. Terrible handwriting.",
        { wed: "Read the old files before you judge the new one." },
        { "v-ask-old": "You asked me. People usually just decide." },
        { "v-hat": "My hat. Robin sat on it beautifully." },
      ],
      chat: [
        "We once voted out a good one. Still sorry.",
        "The toaster ray did this in '89 too. Alone.",
        { "v-call": "You rang Gloom? Did he ask about me?" },
      ],
      talk: [
        [
          4,
          "Should an old villain's clerk get a cape one day?",
          "Never. Not in my tower.",
          "A trial month, in plain clothes.",
          "Ask what they'd want it for.",
        ],
      ],
      ask: [
        [
          1,
          "Gloom and I feuded for years. End it now?",
          ["Ask what he's still sore about.", "A lamp. It was always the lamp."],
          ["Let him call first.", "He's stubborn. So am I."],
          ["Villains can't change.", "Robin's downstairs, dear."],
        ],
      ],
    },
  },
};
