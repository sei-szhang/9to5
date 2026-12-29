// What each person says in each week (SCR-2510): greetings, small talk and one work talk and
// social question of their own. See docs/world-designs/best-practices.md, "Lines of this week".
export const LINES = {
  "stop-the-press": {
    ida: {
      hi: [
        "{first}. A hundred years on Friday. Is the lead true?",
        { tue: "Lil's stand has another date. Explain that." },
        { "a-draft": "You read the draft. Smell anything? I do." },
        { "a-facts": "Facts are in. Now I can breathe. Once." },
      ],
      chat: [
        "Our benefactor is on the front page. Maybe.",
        "Osei knows. Osei always knows too late.",
        { "a-headline": "Your headline fits. Even Mina nodded." },
      ],
      talk: [
        [
          4,
          "Should the Centennial lead on a benefactor we can't prove?",
          "Run him big. A hundred years!",
          "Run the rumor, labeled as one.",
          "Ask what we can prove by Friday.",
        ],
      ],
      ask: [
        [
          4,
          "Someone says T.S. saved this paper. What do you do?",
          ["Find who said it first, and when.", "Good. Start with Osei."],
          ["Print it with “it is said”.", "Said by whom?"],
          ["It's a lovely story. Run it.", "So was the slip on my wall."],
        ],
      ],
    },
    osei: {
      hi: [
        "{first}. The benefactor has no file. Curious.",
        { thu: "She will need trust before she needs questions." },
        { "a-clipping": "That clipping. Note the date. Gently." },
        { "a-folder": "The folder is home. In order. Thank you." },
      ],
      chat: [
        "T.S. appears in one ledger. Once is not often.",
        "Everyone tells the rescue story. Nobody files it.",
        { "a-ledger": "You pulled the ledger. It speaks in shillings." },
      ],
      talk: [
        [
          1,
          "Ida wants the 1920s file on T.S. There's none. Make one?",
          "Write what everyone says.",
          "File the clippings, marked unproven.",
          "Search the ledgers before naming it.",
        ],
      ],
      ask: [
        [
          3,
          "Lil's mother remembered the benefactor. A source?",
          ["A lead. We check it against paper.", "Exactly so. A good lead."],
          ["Yes, she sold this paper.", "Selling is not witnessing."],
          ["No, memory is useless.", "Then Joe is useless. Don't tell him."],
        ],
      ],
    },
    vance: {
      hi: [
        "{first}! Centennial! Every corner's for sale!",
        { wed: "Budget day. My ads are the budget." },
        { "a-sell": "Space sold! Right beside the mystery man." },
        { "a-deliver": "Proof delivered. Nobody bit me. Much." },
      ],
      chat: [
        "“T.S. Tea, brewer of heroes.” No? Too soon?",
        "No benefactor, no big ad. Just saying.",
        { "a-adcopy": "You fixed my ad copy. “Centenial”. Oh dear." },
      ],
      talk: [
        [
          1,
          "A sponsor will pay double if T.S. is on page one.",
          "Sold. Lead with him.",
          "Sell them the back page instead.",
          "Ask Ida what's proven first.",
        ],
      ],
      ask: [
        [
          1,
          "What sells the hundredth edition?",
          ["A true story, told well.", "True! Can I sponsor true?"],
          ["A big anniversary wrapper.", "Wrappers! Gold ones."],
          ["A scandal about T.S.", "Sells once. Then Harlan buries me."],
        ],
      ],
    },
    mina: {
      hi: [
        "{first}. T.S. — who says so?",
        { tue: "Two dates for one rescue. Pick neither yet." },
        { "a-dates": "Your date comparison. Page numbers and all." },
        { "a-test": "You tested her story. It held. Note that." },
      ],
      chat: [
        "The draft says “famously”. By whom?",
        "One photo, no caption. That's not a source.",
        { "a-discrepancy": "The discrepancy's noted. Now it can't hide." },
      ],
      talk: [
        [
          1,
          "Lil's story of the rescue is perfect. Too perfect.",
          "Print it as she tells it.",
          "Print it with her name on it.",
          "Find one paper record first.",
        ],
      ],
      ask: [
        [
          1,
          "The draft needs a second source on T.S. Why?",
          ["One voice can be wrong alone.", "Yes. Two rarely err alike."],
          ["The lawyer likes it.", "A reason. Not the reason."],
          ["It doesn't. It's old news.", "Old and unchecked."],
        ],
      ],
    },
    joe: {
      hi: [
        "{first}. Hundred years Friday. Run's still ten.",
        { wed: "Plates wait on whether it's true. So do I." },
        { "a-printer": "My old man's tale. You wrote it down proper." },
        { "a-plate": "Plate carried level. You'll do." },
      ],
      chat: [
        "This press printed the rescue. If there was one.",
        "They can argue till nine. I run at ten.",
        { "a-load": "Paper's loaded. No going soft now." },
      ],
      talk: [
        [
          2,
          "Front page might change after the plates are cut.",
          "Cut them anyway.",
          "Hold one plate back till nine.",
          "Ask Ida when she'll truly know.",
        ],
      ],
      ask: [
        [
          1,
          "What matters on the hundredth night run?",
          ["It's on time and it's right.", "Both. Good."],
          ["On time.", "Half."],
          ["The party after.", "After. Not during."],
        ],
      ],
    },
    lil: {
      hi: [
        "{first}! My stand's date says the story's wrong.",
        { thu: "The widow likes her tea strong. So I hear." },
        { "a-stand": "You came to the stand! The kettle noticed." },
        { "a-regulars": "You asked my regulars. Tongues are wagging!" },
      ],
      chat: [
        "Regulars are asking who saved the Gazette.",
        "Mum said a lady did it. Mum said lots.",
        { "a-papers": "Papers came on time. Mark that day." },
      ],
      talk: [
        [
          3,
          "Folk at the stand say the benefactor's made up.",
          "Tell them they're wrong.",
          "Say read Friday's and judge.",
          "Ask who they heard it from.",
        ],
      ],
      ask: [
        [
          2,
          "I heard something about T.S. at the stand. Well?",
          ["Who told you, and how would they know?", "Her gran was the cook! Oh."],
          ["Tell me everything.", "Where do I start..."],
          ["Gossip's not news.", "Some of it is, love."],
        ],
      ],
    },
    harlan: {
      hi: [
        "{first}. Close the door. Someone paid our debts.",
        { mon: "Friday we owe the town a true account." },
        { "a-answer": "Your answer was measured. I owe you." },
        { "a-report": "Report received. Now I know what is owed." },
      ],
      chat: [
        "If the rescue is a tale, who do we thank?",
        "The family of T.S. may read Friday's page.",
        { "a-letters": "The letters are sorted. One was never opened." },
      ],
      talk: [
        [
          2,
          "A family offers to pay if we call their man T.S.",
          "Take it. A century costs money.",
          "Thank them and ask for proof.",
          "Say money waits until we know.",
        ],
      ],
      ask: [
        [
          4,
          "What do we owe whoever saved this paper?",
          ["Their real name, if we can prove it.", "A fair deal. Yes."],
          ["A nice paragraph.", "Cheap, for a hundred years."],
          ["Nothing now.", "Debts don't lapse here."],
        ],
      ],
    },
    widow: {
      hi: [
        "{first}. You've come about T.S. They all do.",
        { fri: "A hundred years. My husband's gran saw day one." },
        { "a-trust": "I trust you. Don't make me regret the tea." },
        { "a-celebrate": "Cake. She would have liked cake." },
      ],
      chat: [
        "The town gave a man the credit. Towns do.",
        "I have a letter. I have not decided.",
        { "a-letter": "Your editor has my letter. Is she kind?" },
      ],
      talk: [
        [
          1,
          "If the benefactor was family of mine, would you print it?",
          "Yes, on the front page.",
          "Only as much as you allow.",
          "What would you want said?",
        ],
      ],
      ask: [
        [
          2,
          "My family kept this quiet. Should it stay so?",
          ["It's yours. I'd like to understand why.", "You listen. Sit."],
          ["Secrets always come out.", "This one took its time."],
          ["The town deserves it.", "The town never asked."],
        ],
      ],
    },
  },
  "extra-extra": {
    ida: {
      hi: [
        "{first}. The Tidewire says we made it up.",
        { thu: "Legal's done. Stand or retract, soon." },
        { "b-claims": "Three claims, listed. Now kill them or keep them." },
        { "b-reply": "The reply's proofed. I'd sign that." },
      ],
      chat: [
        "Deed. Photo. Man. Two sources each.",
        "A spare room is calling us liars. Rude room.",
        { "b-warn": "You warned me first. Before the phone did." },
      ],
      talk: [
        [
          1,
          "Vance wants to call the Tidewire cranks on page one.",
          "Run it. Hit back hard.",
          "Answer the claims, skip the names.",
          "Check whether they're right about anything.",
        ],
      ],
      ask: [
        [
          4,
          "The blog says our photo is doctored. Your move?",
          ["Get the original and look.", "Obvious. Nobody else said it."],
          ["Ignore a blog.", "Three hundred readers didn't."],
          ["Deny it today.", "And eat it Friday?"],
        ],
      ],
    },
    osei: {
      hi: [
        "{first}. A deed exists. Somewhere dry, I hope.",
        { tue: "Read a deed twice. The second time, slowly." },
        { "b-deed": "You found the deed. I could weep, carefully." },
        { "b-date": "All dated. The blog has no dates at all." },
      ],
      chat: [
        "The Tidewire quotes a file I never lent.",
        "Paper outlasts blogs. Usually.",
        { "b-crate": "That crate hadn't moved since a flood." },
      ],
      talk: [
        [
          2,
          "The blogger asks to see the deed. Lend it?",
          "Never. Turn them away.",
          "Show a copy, at this desk.",
          "Ask what they'd accept as proof.",
        ],
      ],
      ask: [
        [
          2,
          "The photo's “doctored”. What do you check?",
          ["The negative, then the back of the print.", "Yes. Backs talk."],
          ["The faces.", "Faces are what get doctored."],
          ["The frame.", "The frame is from 1981."],
        ],
      ],
    },
    vance: {
      hi: [
        "{first}! Advertisers read the Tidewire. Who knew?",
        { wed: "Widow's table again. Bring biscuits, maybe." },
        { "b-threat": "You heard the threat. Two clients wobbling." },
        { "b-account": "Account kept! I kissed the fishmonger. Sorry." },
      ],
      chat: [
        "One sponsor wants “allegedly” beside their ad.",
        "If we retract, I sell apologies.",
        { "b-calm": "Calm now. Mostly. Is it warm in here?" },
      ],
      talk: [
        [
          5,
          "A client wants an ad that answers the blog for us.",
          "Run it as our reply.",
          "Run it, clearly marked as an ad.",
          "Say the paper answers for itself.",
        ],
      ],
      ask: [
        [
          4,
          "Should lost ads decide whether we retract?",
          ["The proof decides. Ads can wait.", "Ouch. Right. Ouch."],
          ["Weigh both.", "I brought scales!"],
          ["Yes, keep the money.", "Even I wouldn't say that aloud."],
        ],
      ],
    },
    mina: {
      hi: [
        "{first}. Three claims. Six sources. Count with me.",
        { mon: "Read the blog before you hate it." },
        { "b-cross": "Cross-checked. Now the next claim." },
        { "b-again": "Every source, again. Now I'm satisfied." },
      ],
      chat: [
        "The Tidewire got one detail right. Annoying.",
        "Our own story had one source in places. Hm.",
        { "b-verify": "Her dates agree with the deed. Lovely." },
      ],
      talk: [
        [
          5,
          "The blog is right about one of our captions.",
          "Say nothing. Fix it quietly.",
          "Correct it in the reply.",
          "Check every caption before replying.",
        ],
      ],
      ask: [
        [
          2,
          "The blogger and I disagree. How should we?",
          ["Claim by claim, with the page shown.", "That's the only way that ends."],
          ["Politely.", "Politely and wrong is still wrong."],
          ["Loudly.", "Volume is not a source."],
        ],
      ],
    },
    joe: {
      hi: [
        "{first}. Somebody says we print fairy tales.",
        { fri: "Edition night. Reply's on the press or it ain't." },
        { "b-memory-joe": "You got my memory down. It's better than me." },
        { "b-press": "It's on the rollers. No taking it back." },
      ],
      chat: [
        "My father ran the page that photo sat on.",
        "Blogs don't smudge. Don't trust that.",
        { "b-ink": "Ink's mixed. Blacker than usual. Suits it." },
      ],
      talk: [
        [
          5,
          "The Tidewire wants us short of time. Reply or wait?",
          "Run today, sourced or not.",
          "Leave a space and fill it at nine.",
          "Ask what Mina still needs.",
        ],
      ],
      ask: [
        [
          3,
          "Rule says two sources. Editor's tired. Keep it?",
          ["Keep it. Tired is when it counts.", "Aye."],
          ["Bend it once.", "Once is how presses jam."],
          ["Rules can wait.", "Not under my roof."],
        ],
      ],
    },
    lil: {
      hi: [
        "{first}! The man at seven asked if we lie.",
        { tue: "I remember more if the kettle's on." },
        { "b-buys": "You found my Tidewire reader! Sly, weren't we?" },
        { "b-invite": "They came in! Even the one who buys two." },
      ],
      chat: [
        "I've a notion who runs that blog.",
        "Sales are up. Everyone wants to see us sweat.",
        { "b-lil": "You asked again. It's all coming back." },
      ],
      talk: [
        [
          3,
          "The blog's handle sounds like one of my regulars.",
          "Name them to Ida now.",
          "Watch the stand for a day.",
          "Ask them what upset them.",
        ],
      ],
      ask: [
        [
          2,
          "I've heard who writes the Tidewire. Want it?",
          ["Only if it helps check the claims.", "It might. They had an uncle..."],
          ["Yes, all of it!", "Oh, lovely. Sit."],
          ["No gossip, Lil.", "Please yourself. It's good."],
        ],
      ],
    },
    harlan: {
      hi: [
        "{first}. The bank reads blogs too, it turns out.",
        { wed: "A retraction is a debt paid in public." },
        { "b-settle": "Settled. Courteously. My favorite way." },
        { "b-note": "That note was my grandfather's hand." },
      ],
      chat: [
        "If we're wrong about the man, we say so.",
        "The blogger may be owed something. Find out.",
        { "b-total": "The cost of standing firm is now a number." },
      ],
      talk: [
        [
          1,
          "The bank wants a retraction by noon to stay calm.",
          "Refuse and hang up.",
          "Offer them the proof as it stands.",
          "Ask what would truly calm them.",
        ],
      ],
      ask: [
        [
          2,
          "We promised readers a true centennial. Now?",
          ["Keep it, even if it means correcting it.", "That is keeping it."],
          ["Stand by every word.", "Every word? Brave."],
          ["Let it fade.", "Promises don't."],
        ],
      ],
    },
    widow: {
      hi: [
        "{first}. They call my family's story invented.",
        { thu: "Do you still believe me, young one?" },
        { "b-flowers": "Flowers. After all that fuss. Sit." },
        { "b-memory": "You remembered it right. Few do." },
      ],
      chat: [
        "I don't have the internet. I have the deed's copy.",
        "People love a fraud. Better than a kindness.",
        { "b-listen": "You listened the whole way. My tea was cold." },
      ],
      talk: [
        [
          1,
          "The blog calls my grandmother a liar. Print her name?",
          "Yes, and dare them.",
          "Ask me again with the deed in hand.",
          "Tell me what you want protected.",
        ],
      ],
      ask: [
        [
          1,
          "Why should I open my drawer for you a second time?",
          ["Because I'll show you what I print first.", "Hm. That's new."],
          ["To clear your name.", "My name is fine."],
          ["You did it once.", "Once was the mistake."],
        ],
      ],
    },
  },
  "final-edition": {
    ida: {
      hi: [
        "{first}. A buyer. Small print. Read it.",
        { thu: "The vote's today. Say your piece briefly." },
        { "c-memos": "You sifted the copy. The buyer's memo stank." },
        { "c-trust": "A trust. That could actually hold. Huh." },
      ],
      chat: [
        "They want the masthead. Do they want the morgue?",
        "A hundred years, sold by the kilo.",
        { "c-fit": "The page fits. Our case, one column." },
      ],
      talk: [
        [
          1,
          "Do we run the story of our own sale on page one?",
          "Run it, names and all.",
          "Run the facts, hold the opinion.",
          "Ask Harlan what he's agreed to.",
        ],
      ],
      ask: [
        [
          5,
          "Why stay late for a paper that may be sold?",
          ["It's ours until the pen touches.", "Good. Pass the cold coffee."],
          ["Habit.", "A respectable reason."],
          ["For the severance.", "Honest. Go home."],
        ],
      ],
    },
    osei: {
      hi: [
        "{first}. The morgue is in clause nine.",
        { tue: "The founder wrote something. I'm nearly sure." },
        { "c-charter": "The charter. Unfold it along the old creases." },
        { "c-founder": "You know what the founder wrote. Guard it." },
      ],
      chat: [
        "A buyer who says “digitize” means “bin”.",
        "Forty years of my handwriting are in those boxes.",
        { "c-box": "Boxed, by year. In case. I hate “in case”." },
      ],
      talk: [
        [
          4,
          "The buyer takes the archive, or pays less without it.",
          "Sell it. Money saves jobs.",
          "Sell copies, keep the originals.",
          "Find what the founder's words allow.",
        ],
      ],
      ask: [
        [
          5,
          "If only one box is saved from the sale, which?",
          ["The first year. It has the promise.", "The promise. Yes."],
          ["Whatever sells.", "Then take the adverts."],
          ["Let them choose.", "They'd choose shelf space."],
        ],
      ],
    },
    vance: {
      hi: [
        "{first}! The buyer says ads go national. Gulp.",
        { wed: "Signatures! I can get a fishmonger to sign." },
        { "c-vance": "You asked what I think. Nobody had. I'm staying." },
        { "c-price": "The plan has a price. I can sell that!" },
      ],
      chat: [
        "A new owner won't know the fishmonger's name.",
        "Harlan owes me lunch. Now he may owe me a job.",
        { "c-present": "That pitch! I'd have bought it twice." },
      ],
      talk: [
        [
          3,
          "The buyer offers ad staff a bonus to back the sale.",
          "Take it. A bird in the hand.",
          "Decline until the vote's over.",
          "Ask the desks what they'd lose.",
        ],
      ],
      ask: [
        [
          2,
          "What's the best part of this job, if it's sold?",
          ["The people you sell to by name.", "Don't. I'll cry on the rate card."],
          ["The bonus.", "It's a nice bonus. Hm."],
          ["It was fun while it lasted.", "Was? Was!"],
        ],
      ],
    },
    mina: {
      hi: [
        "{first}. The buyer “preserves heritage”. Where?",
        { mon: "Somebody should total the accounts. Twice." },
        { "c-clause": "You read the clause. So we know." },
        { "c-claims": "Their claims tested. Two of five stand." },
      ],
      chat: [
        "The offer letter has three undefined words.",
        "A petition needs names that are real.",
        { "c-offer": "The offer letter. Page four is the trick." },
      ],
      talk: [
        [
          2,
          "Our leaflet says they'll burn the archive. Will they?",
          "Print it. It moves people.",
          "Say the letter doesn't protect it.",
          "Get it in writing either way.",
        ],
      ],
      ask: [
        [
          3,
          "I have a bad feeling about this buyer. Use it?",
          ["As a reason to read clause by clause.", "Then it's earning its keep."],
          ["Put it in the leaflet.", "Feelings don't have page numbers."],
          ["Ignore it.", "It's been right before."],
        ],
      ],
    },
    joe: {
      hi: [
        "{first}. Buyer prints in another town. So they say.",
        { fri: "Signing day. I've oiled her anyway." },
        { "c-rulebook": "Rulebook. Page two: staff get a say. Ha." },
        { "c-printer": "All right. You've got the night desk's vote." },
      ],
      chat: [
        "If they sell the press, they sell my nights.",
        "They came to measure her. I stood in the way.",
        { "c-stamp": "Stamped. Heavy stamp. Felt good." },
      ],
      talk: [
        [
          3,
          "The buyer wants the press run stopped during the visit.",
          "Run it loud in their faces.",
          "Run a short one and show them.",
          "Check what the rulebook allows.",
        ],
      ],
      ask: [
        [
          5,
          "If the paper's sold, would you retire?",
          ["Not till I see she's looked after.", "Aye. Same."],
          ["Take the money and rest.", "Rest. What's that."],
          ["Depends on the pay.", "Hm. Young people."],
        ],
      ],
    },
    lil: {
      hi: [
        "{first}! Is it sold? Everyone's asking me.",
        { tue: "Regulars want to sign something. Anything!" },
        { "c-cheer": "You cheered me. I put your name on a bun." },
        { "c-hand": "Leaflets gone by nine. The town's awake." },
      ],
      chat: [
        "No Gazette, no stand. I did the sum.",
        "The man at seven signed. Twice. I crossed one.",
        { "c-collect": "Pledges in a biscuit tin. It's heavy!" },
      ],
      talk: [
        [
          2,
          "Folk want to chip in to save the paper. Small coins.",
          "Take every coin now.",
          "Take names, not money, yet.",
          "Ask Harlan what's needed first.",
        ],
      ],
      ask: [
        [
          4,
          "If someone new owns it, what would you change?",
          ["Ask the regulars before changing a thing.", "Ask at my stand. I'll pour."],
          ["The masthead.", "A hundred years and you'd fiddle?"],
          ["Everything.", "Then I'll sell comics."],
        ],
      ],
    },
    harlan: {
      hi: [
        "{first}. Close the door. I've had an offer.",
        { thu: "They vote today. I owe them a straight answer." },
        { "c-publisher": "You asked me to my face. Rare. Thank you." },
        { "c-accounts": "The accounts add up. Unkindly." },
      ],
      chat: [
        "The debts are real. So is the founder's wish.",
        "Selling is easy to start and hard to unsay.",
        { "c-lunch": "Sandwiches. My grandfather paid this way." },
      ],
      talk: [
        [
          4,
          "The buyer wants my yes before the staff vote.",
          "Sign early and be done.",
          "Ask them for one week.",
          "Put every term to the staff first.",
        ],
      ],
      ask: [
        [
          3,
          "Who should own the Gazette after Friday?",
          ["Whoever will keep its promises.", "Then write them down for me."],
          ["Whoever pays best.", "That's the offer on my desk."],
          ["You, forever.", "Forever is overdrawn."],
        ],
      ],
    },
    widow: {
      hi: [
        "{first}. Selling her paper, are they?",
        { wed: "My family saved it once. Quietly." },
        { "c-tell": "Thank you for telling me first." },
        { "c-pledge": "You heard my pledge. Don't print the sum." },
      ],
      chat: [
        "A rescue once a century is plenty. Nearly.",
        "Who reads the small print? Old women.",
        { "c-car": "That car! I waved like royalty." },
      ],
      talk: [
        [
          1,
          "Should my name head the petition against the sale?",
          "Yes, at the very top.",
          "Among the others, if you like.",
          "What do you want it to cost you?",
        ],
      ],
      ask: [
        [
          3,
          "What makes a good ending for an old paper?",
          ["One where it doesn't end.", "Sit. Let's see about that."],
          ["A grand last edition.", "Grand and gone."],
          ["A fair price.", "Prices. Harlan talks like that."],
        ],
      ],
    },
  },
};
