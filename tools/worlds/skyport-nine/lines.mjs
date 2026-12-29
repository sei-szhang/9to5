// What each person says in each week (SCR-2510): greetings, small talk and one work talk and
// social question of their own. See docs/world-designs/best-practices.md, "Lines of this week".
export const LINES = {
  "festival-rush": {
    ora: {
      hi: [
        "{first}. Triple passengers. Four pads. Breathe once.",
        { thu: "Fireworks tonight. All four pads live." },
        { "f-reroute": "Zip flew your route. No complaints. Unheard of." },
        { "f-announcer": "The announcer got a gate right. Your doing?" },
      ],
      chat: [
        "The announcer is wrong hourly. Set your watch.",
        "Gearhart says pad four hums. Note it.",
        { "f-night-report": "Your report. Short. I could weep, briefly." },
      ],
      talk: [
        [
          1,
          "Fireworks in an hour. Two flights want one pad.",
          "Land both, tight.",
          "Full one lands, other circles.",
          "Ask both pilots what they've got.",
        ],
      ],
      ask: [
        [
          3,
          "A new dispatcher mixed up Gate B on peak day. Now?",
          ["Fix it together, then walk through why.", "Good. It won't happen Friday."],
          ["Fix it yourself, quietly.", "Then it happens twice."],
          ["Say it on the loudspeaker.", "Not in my tower."],
        ],
      ],
    },
    zip: {
      hi: [
        "{first}! Festival! Four pads! Say go!",
        { mon: "New route? Who drew it? Say it's good." },
        { "f-quick-turn": "Quick turn! Pickle didn't even cool down." },
        { "f-fly-it": "You saw me fly it. Tell everyone. Slowly." },
      ],
      chat: [
        "Fireworks and flight paths. Don't mix. Probably.",
        "Gate B keeps moving. Or I do.",
        { "f-gate-a": "Bags at Gate A. You're fast for a desk." },
      ],
      talk: [
        [
          1,
          "Board says hold, fireworks start soon. Festival crowd waiting.",
          "Go. Sky's clear.",
          "Hold two minutes and recheck.",
          "Ask Ora what the board sees.",
        ],
      ],
      ask: [
        [
          2,
          "Mrs. Yarrow's late for my last hop. Wait?",
          ["Check what waiting costs, then tell the tower.", "Fine. Sensible. Ugh, fine."],
          ["One minute.", "One. Counting."],
          ["Leave. It's festival night.", "She'll haunt me."],
        ],
      ],
    },
    lumi: {
      hi: [
        "{first}! Three times the people. Have you eaten?",
        { fri: "Fireworks over. Eat cake. That's an order, softly." },
        { "f-snacks": "Snacks arrived. The lounge stopped growling." },
        { "f-cake": "You shared the cake! Even Sable said thanks." },
      ],
      chat: [
        "I've run out of small cups twice.",
        "The announcer just called a soup.",
        { "f-windows": "Clean windows. Best fireworks seats on the roof." },
      ],
      talk: [
        [
          1,
          "The lounge is double full and pads are delayed.",
          "Lock the door till it thins.",
          "Share cups and seat by gate.",
          "Ask who's waiting longest, then plan.",
        ],
      ],
      ask: [
        [
          1,
          "A man's furious his gate moved twice. What now?",
          ["Seat him, then find out what he'll miss.", "His granddaughter's parade. Oh."],
          ["Give him cake.", "Sweet, not an answer."],
          ["Point at the tower.", "Ora would not thank us."],
        ],
      ],
    },
    gearhart: {
      hi: [
        "Hmm. {first}. Pad two first.",
        { thu: "All four pads tonight. I listened to each." },
        { "f-pad-power": "Pad two's got power. Sounds content." },
        { "f-torque": "Torque key. Forty newton meters. Peace." },
      ],
      chat: [
        "Festival loads are heavy. Rotors notice.",
        "The charger's sulking.",
        { "f-rotor": "Rotor's tuned. Hear that? Nothing. Lovely." },
      ],
      talk: [
        [
          1,
          "Pad four hums and fireworks night needs all four.",
          "Run it. It'll hold.",
          "Run light loads only.",
          "Shut it and measure first.",
        ],
      ],
      ask: [
        [
          1,
          "When is pad four fixed enough for tonight?",
          ["When it's tested under load and written down.", "Hmm. Yes."],
          ["When the hum stops.", "Hums hide."],
          ["When Ora needs it.", "Metal doesn't care."],
        ],
      ],
    },
    sable: {
      hi: [
        "Ah, {first}. Festival prices, festival favors.",
        { tue: "Gate B is popular. I wonder why." },
        { "f-owe-sable": "Paid. Now we're merely friends." },
        { "f-call-in": "You called it in. Elegant." },
      ],
      chat: [
        "Three times the passengers, three times the lost hats.",
        "I have a spare umbrella and a spare pad. Sort of.",
        { "f-no-questions": "No questions asked. A rare talent." },
      ],
      talk: [
        [
          1,
          "I can get a fifth landing slot for fireworks night.",
          "Take it, whatever it costs.",
          "Ask the price first.",
          "Ask whose slot it was.",
        ],
      ],
      ask: [
        [
          1,
          "Peak week. Is a favor better than money?",
          ["Only if both sides know what's owed.", "Precisely. Written in my ledger."],
          ["Favors, always.", "Careless. I like you."],
          ["Cash, clean and quick.", "How very brief."],
        ],
      ],
    },
    tally: {
      hi: [
        "{first}. Festival permit. Show it.",
        { wed: "Manifest, seats and passengers. Three numbers." },
        { "f-manifest": "Your count matches. A small festival of my own." },
        { "f-records": "Records pulled. In order. Bliss." },
      ],
      chat: [
        "City hall wants a note after the fireworks.",
        "Triple traffic, triple stamps.",
        { "f-sign": "Audit signed. Section four is pleased." },
      ],
      talk: [
        [
          1,
          "Manifest says 40, Gate A counts 41, engines running.",
          "Let it fly.",
          "Recount the cabin once.",
          "Hold it and reconcile the names.",
        ],
      ],
      ask: [
        [
          2,
          "On the busiest night, is a small error worth reporting?",
          ["Yes, one line, today.", "One line. Exquisite."],
          ["After the festival.", "After is when it's forgotten."],
          ["Not if nobody noticed.", "I noticed."],
        ],
      ],
    },
    bo: {
      hi: [
        "Heyyy {first}! Triple bags! Grab a strap!",
        { tue: "Bags for Gate A. Or B. Board's vague." },
        { "f-fix-belt": "Belt's moving! I could hug you. I will." },
        { "f-cheer": "You cheered my crew. They stood up straighter." },
      ],
      chat: [
        "Six porters short of enough. We've got you.",
        "Festival bags glow. Don't ask.",
        { "f-rebalance": "Hold's balanced. No more sideways Pickle." },
      ],
      talk: [
        [
          2,
          "New porter's lifting wrong, on triple-bag day.",
          "Shout. No time.",
          "Show them once, watch them.",
          "Pair them with me for an hour.",
        ],
      ],
      ask: [
        [
          1,
          "What keeps my crew going till the fireworks?",
          ["Turns at the belt, and somewhere to sit.", "Rota and a bench. Genius."],
          ["Snacks.", "Snacks help. Knees first."],
          ["Tell them to push.", "Push who? Me?"],
        ],
      ],
    },
    yarrow: {
      hi: [
        "{first}. Forty festivals. Now it's your turn.",
        { mon: "My seat. Window. Pads. You'll manage." },
        { "f-seat-yarrow": "Good seat. You listen." },
        { "f-walk-up": "You walked me up. Nobody does, now." },
      ],
      chat: [
        "The first festival had one pad and a brass band.",
        "Three gates. In my day, one, and a rope.",
        { "f-cushion": "My cushion. Smelling of baggage hall." },
      ],
      talk: [
        [
          4,
          "Fireworks start while my flight boards.",
          "Board. You'll see them above.",
          "Take a later flight.",
          "Where would you like to watch from?",
        ],
      ],
      ask: [
        [
          5,
          "Festival crowd. What does an old regular deserve?",
          ["To be asked what she'd like.", "Hm. A chair and quiet."],
          ["Priority boarding.", "Ahead of children? No."],
          ["Same as anyone.", "Fair. Dull."],
        ],
      ],
    },
    vesper: {
      hi: [
        "{first}. The festival queue is long. Lovely.",
        { wed: "Gate B swap today. In order, please." },
        { "f-board-first": "First flight boarded in order. A good omen." },
        { "f-lamps": "Lamps tested. Green means green." },
      ],
      chat: [
        "Gate B has ideas of its own.",
        "I counted three hundred in line. Joyful.",
        { "f-swap": "Gate B swapped. One person sighed. One." },
      ],
      talk: [
        [
          4,
          "Announcer sent the festival crowd to the wrong gate.",
          "Board whoever turns up.",
          "Correct it aloud, calmly.",
          "Check the board, then walk the line.",
        ],
      ],
      ask: [
        [
          2,
          "A child's parade starts soon. Let them jump the line?",
          ["Ask the line. They usually say yes.", "They do. One at a time."],
          ["No exceptions.", "Orderly. Unkind."],
          ["Wave everyone on.", "No."],
        ],
      ],
    },
  },
  "lost-luggage": {
    ora: {
      hi: [
        "{first}. A cello, a dress, a robot. All lost.",
        { fri: "Recital and wedding today. No delays." },
        { "l-explain": "You explained it to the tower. Clearly, too." },
        { "l-cello-out": "Cello's airborne to Pier One. Board it clean." },
      ],
      chat: [
        "Three wrong flights. Someone's board was wrong. Mine?",
        "A child is waiting on a robot. That sets the clock.",
        { "l-trace": "Belt traced. Now we know where it began." },
      ],
      talk: [
        [
          2,
          "The announcer may have sent those bags astray.",
          "Switch it off for the week.",
          "Correct it aloud and log each call.",
          "Check the logs before blaming it.",
        ],
      ],
      ask: [
        [
          1,
          "The cello's late. What do we tell the cellist?",
          ["Where it is, and when we'll know more.", "Numbers calm people."],
          ["It's on its way.", "Is it?"],
          ["Sorry, sorry, sorry.", "Once."],
        ],
      ],
    },
    zip: {
      hi: [
        "{first}! Where's the cello? I'll go!",
        { thu: "Three drops, one day coming. Plan me." },
        { "l-gate-b": "Gate B run done. Found a sock too." },
        { "l-wave": "They waved! People wave at Pickle!" },
      ],
      chat: [
        "I flew a cello once. It hummed.",
        "Dress in a taxi. Don't crease it. I'll try.",
        { "l-reroute": "Rerouted. That was actually clever." },
      ],
      talk: [
        [
          4,
          "Recital's soon. Cello plus a full load?",
          "Strap it all, go.",
          "Cello gets the seat, rest follows.",
          "Weigh it and ask Gearhart.",
        ],
      ],
      ask: [
        [
          2,
          "Robot's kid is waiting. Do you wait for one more bag?",
          ["No, fly the robot, send the bag next.", "Robot first. Obviously."],
          ["One minute.", "One."],
          ["Fill the hold first.", "Kid's WAITING."],
        ],
      ],
    },
    lumi: {
      hi: [
        "{first}! The bride's in my lounge. Crying softly.",
        { wed: "Rehearsal dinner soon. Is that dress pressed?" },
        { "l-tea": "Tea went down well. The cellist stopped pacing." },
        { "l-robot-out": "The robot's home. I heard the child squeal." },
      ],
      chat: [
        "A small robot's parent keeps asking for juice.",
        "I saved cake for the wedding. It's in peril.",
        { "l-rescue-cake": "Cake rescued. One sugar flower short." },
      ],
      talk: [
        [
          2,
          "The child waiting for the robot is crying again.",
          "Say it's definitely coming.",
          "Sit with them and draw robots.",
          "Ask what the robot likes to do.",
        ],
      ],
      ask: [
        [
          1,
          "The bride's shouting about her dress. What helps?",
          ["Listen, then tell her the next step.", "She wanted a name to trust."],
          ["Offer cake.", "On the dress? No."],
          ["Explain the baggage system.", "Oh, please don't."],
        ],
      ],
    },
    gearhart: {
      hi: [
        "Hmm. Belt sends things where it likes.",
        { tue: "A battery for something small. Who?" },
        { "l-charge": "Robot's charged. It thanked me. Polite." },
        { "l-battery": "Right battery. Small ones matter." },
      ],
      chat: [
        "Belt diverter three is two millimeters off.",
        "The cold store motor's kept a secret. And a box.",
        { "l-trace": "You found the belt fault. I heard it first." },
      ],
      talk: [
        [
          4,
          "Someone re-sorted the belt switches. Bags went wrong.",
          "Flip them all back.",
          "Set them by the drawing.",
          "Note each position before touching.",
        ],
      ],
      ask: [
        [
          2,
          "The robot's beeping. Fix or explain?",
          ["Fix it, then show the parent what beeped.", "Good practice."],
          ["Just fix.", "They'll worry at the next beep."],
          ["Explain only.", "Beeping continues."],
        ],
      ],
    },
    sable: {
      hi: [
        "Ah, {first}. Looking for a cello, I hear.",
        { mon: "Lost things have a way of finding me." },
        { "l-ask-sable": "You asked nicely. I answered nicely." },
        { "l-pay": "Paid up. Even I. Mark the date." },
      ],
      chat: [
        "I never saw a wedding dress. Ivory, was it?",
        "The insurer owes me a lunch.",
        { "l-courier-mon": "Customs slip in. No favor charged. Odd." },
      ],
      talk: [
        [
          2,
          "I know a courier who'd take the dress. Unofficially.",
          "Yes. Friday is Friday.",
          "What's the price, exactly?",
          "Is it insured, and recorded?",
        ],
      ],
      ask: [
        [
          2,
          "The bride said no to my help. How to a yes?",
          ["Ask what worries her, and answer that.", "A creased dress. Easily solved."],
          ["Ask again, louder.", "Crude."],
          ["Name a price.", "To a bride in tears? Cold."],
        ],
      ],
    },
    tally: {
      hi: [
        "{first}. Three items. Three wrong manifests.",
        { thu: "The insurer's form is due. Section four." },
        { "l-match": "Manifests matched. The error has a name." },
        { "l-stamp-one": "Stamped. Dated. Closed. Sigh of joy." },
      ],
      chat: [
        "I file the robot under R. Or Child's. Hm.",
        "A lost cello generates nine pages.",
        { "l-stubs": "Stubs pulled. Seat 9C was a cello." },
      ],
      talk: [
        [
          2,
          "Cello's claim form lacks a signature. Recital's Friday.",
          "Sign it for them.",
          "Release with a note, get it signed.",
          "Walk it to the cellist now.",
        ],
      ],
      ask: [
        [
          3,
          "Rules say 48 hours for claims. The wedding can't. Then?",
          ["Ask for a written exception, with reasons.", "Proper. Delightful."],
          ["Ignore the rule.", "Ignore is not a section."],
          ["The bride waits.", "Technically. Grim."],
        ],
      ],
    },
    bo: {
      hi: [
        "Heyyy {first}! My belt lost a CELLO.",
        { tue: "Check tags twice, team. You too." },
        { "l-read-tags": "Tags read! Now we know what's whose." },
        { "l-return-one": "One home! I rang the belt bell." },
      ],
      chat: [
        "Crew's gutted. They don't lose things. Much.",
        "Something beeps in the cold store.",
        { "l-cold": "Cold store checked. Brr. Found it?" },
      ],
      talk: [
        [
          1,
          "My porter mis-tagged the dress. Wedding's Friday.",
          "Tell the tower it was a machine.",
          "Fix it, and say it was my team.",
          "Sit with the porter first.",
        ],
      ],
      ask: [
        [
          3,
          "If we get all three home, who gets the credit?",
          ["Say who did what, by name.", "Names on the board!"],
          ["You do, boss.", "I only shouted."],
          ["Whoever filed it.", "Tally'd love that."],
        ],
      ],
    },
    yarrow: {
      hi: [
        "{first}. I lost a trunk here once. It had shoes.",
        { fri: "Is the girl married yet?" },
        { "l-cellist": "The cellist's calm. You've a way." },
        { "l-deliver-hat": "My hat, home. Dented. Like me." },
      ],
      chat: [
        "In my day a porter remembered your bag's face.",
        "The cellist practises on an armrest.",
        { "l-listen": "You listened. Most nod and leave." },
      ],
      talk: [
        [
          2,
          "They've lost a bride's dress. I'd lend mine. Should I?",
          "Yes, straight to the lounge.",
          "Offer, and let her choose.",
          "Tell me about yours first.",
        ],
      ],
      ask: [
        [
          2,
          "Were lost things found faster when it was all by hand?",
          ["Someone cared whose they were. We can too.", "Hm. Then do."],
          ["Probably.", "Probably."],
          ["No, scanners win.", "The scanner lost a cello."],
        ],
      ],
    },
    vesper: {
      hi: [
        "{first}. Claims queue on the left, please.",
        { wed: "The wedding party boards at my gate. Calmly." },
        { "l-faces": "You recalled the faces. So did I." },
        { "l-dress-out": "The dress went through Gate C. Flat." },
      ],
      chat: [
        "I saw the cello board. It had no pass.",
        "Lost property has forty-one umbrellas.",
        { "l-lock-gates": "Gates locked. Nothing else wanders." },
      ],
      talk: [
        [
          2,
          "Scanner failed the hour the cello left.",
          "Say nothing. It's found soon.",
          "Log the outage now.",
          "List who boarded, by hand.",
        ],
      ],
      ask: [
        [
          1,
          "Everyone with a claim says theirs is first. Order?",
          ["By when it's needed, said out loud.", "They accept reasons. Usually."],
          ["Order of arrival.", "Tidy. The recital objects."],
          ["Loudest first.", "Then everyone shouts."],
        ],
      ],
    },
  },
  "mayors-flight": {
    ora: {
      hi: [
        "{first}. The mayor flies Friday. You heard nothing.",
        { thu: "Plans change today. Stay dull." },
        { "m-brief": "Vesper's briefed. Quietly. Good." },
        { "m-walk": "The mayor's walked. Board stays boring." },
      ],
      chat: [
        "Three reporters, one map, my gates on it.",
        "The sister city was promised. So it will be.",
        { "m-retime": "New time is on the board. In disguise." },
      ],
      talk: [
        [
          2,
          "Reporters ask the tower which pad is closed Friday.",
          "Say none, flatly.",
          "Say we don't discuss schedules.",
          "Ask who told them any was closed.",
        ],
      ],
      ask: [
        [
          1,
          "Secret flight means a delay nobody can explain. Announce?",
          ["Say how long and what to do, not why.", "Exactly. No lies, no leaks."],
          ["Invent a bird strike.", "Then a bird expert calls."],
          ["Stay silent.", "Silence is a headline."],
        ],
      ],
    },
    zip: {
      hi: [
        "{first}. Decoy or real? Which am I?",
        { tue: "I'm fuelling nothing. Totally normal." },
        { "m-gloves": "Gloves! Mayor-proof. Don't ask." },
        { "m-start-up": "Engines on. Mum's the word." },
      ],
      chat: [
        "A reporter asked if I'm flying anyone important. I blushed.",
        "Secret route. I drew it on my hand. Washed it.",
        { "m-retime": "New time. I can do earlier. Always." },
      ],
      talk: [
        [
          5,
          "I nearly told a reporter the gate. Want to hear?",
          "Forget it. No harm.",
          "Change my route just in case.",
          "Tell Vesper and Ora now.",
        ],
      ],
      ask: [
        [
          3,
          "Should the secret flight go in my flight notes?",
          ["In the sealed ones, yes.", "Sealed notes. Spy stuff."],
          ["No notes.", "Tally would faint."],
          ["Post it on the board.", "You're joking. Please."],
        ],
      ],
    },
    lumi: {
      hi: [
        "{first}! Reporters drink so much coffee.",
        { wed: "Someone in my lounge is talking. Not me!" },
        { "m-gossip": "You heard the gossip from me. Only you." },
        { "m-move-lounge": "Lounge moved. The reporters face a wall." },
      ],
      chat: [
        "The mayor takes two sugars. I must not know that.",
        "They ask me things while I pour.",
        { "m-beds": "Beds made for people who aren't here. Hush." },
      ],
      talk: [
        [
          4,
          "A reporter complains the lounge moved. Why?",
          "Tell them it's a secret.",
          "Blame the old kettle.",
          "Ask what they liked about the old spot.",
        ],
      ],
      ask: [
        [
          2,
          "I know the mayor's sugar. Is that dangerous?",
          ["Only if you serve it in front of them.", "Separate pot. Done."],
          ["Forget it.", "I never forget sugar."],
          ["Tell the press.", "You're teasing me."],
        ],
      ],
    },
    gearhart: {
      hi: [
        "Hmm. Mayor's pad. Don't point.",
        { mon: "A quiet route needs a quiet rotor." },
        { "m-fuel": "Decoy's fuelled. It'll go nowhere, well." },
        { "m-power": "Pad's live. Sounds right." },
      ],
      chat: [
        "I'm servicing a taxi that isn't special.",
        "Reporter asked what I was tightening. “A bolt.”",
        { "m-lamp": "New lamp. Green, not ceremonial." },
      ],
      talk: [
        [
          2,
          "Mayor's taxi needs a seal. Ordering it shows which.",
          "Skip the seal.",
          "Order two, for two taxis.",
          "Check the old seal first.",
        ],
      ],
      ask: [
        [
          2,
          "If reporters ask, explain the pad work?",
          ["“Routine check”, and it must be one.", "I only do real ones."],
          ["Make something up.", "Metal doesn't fib."],
          ["Explain it all.", "Then they know the pad."],
        ],
      ],
    },
    sable: {
      hi: [
        "{first}. A secret. My favorite commodity.",
        { thu: "Change of plan? I didn't sell it. Yet." },
        { "m-price": "You met my price. Discretion included." },
        { "m-collect": "Collected. We never met." },
      ],
      chat: [
        "A reporter offered me lunch and a number.",
        "Quiet costs more than noise. Ask anyone.",
        { "m-keep-quiet": "I kept quiet. It hurt. Invoice follows." },
      ],
      talk: [
        [
          3,
          "I can feed reporters a wrong gate. For a favor.",
          "Yes, any wrong gate.",
          "Only if no one is misled into harm.",
          "Ask Ora what's allowed.",
        ],
      ],
      ask: [
        [
          3,
          "Should a fixer keep records of a secret flight?",
          ["Sealed ones, opened after wheels up.", "Posterity, on a timer."],
          ["None.", "Then who remembers I helped?"],
          ["All, in the ledger.", "Ledgers get read."],
        ],
      ],
    },
    tally: {
      hi: [
        "{first}. Sealed orders. Signed? Show me.",
        { wed: "An embargo is a date with teeth." },
        { "m-swap-boards": "Boards swapped, with a form for it." },
        { "m-find-leak": "The leak has been located. Filed under L." },
      ],
      chat: [
        "The mayor's ticket is under “Surplus”. Never ask.",
        "Decoy passes must be voided after. All of them.",
        { "m-courier-wed": "Embargo noted. Timed to the minute." },
      ],
      talk: [
        [
          2,
          "A decoy manifest is technically false. Sign it?",
          "Sign. It's for the mayor.",
          "Mark it “exercise” and seal it.",
          "Ask city hall in writing.",
        ],
      ],
      ask: [
        [
          1,
          "What's the point of records nobody may read yet?",
          ["So Friday can be explained on Saturday.", "Beautiful. Saturday."],
          ["None.", "Get out, politely."],
          ["Insurance.", "Partly. Section nine."],
        ],
      ],
    },
    bo: {
      hi: [
        "Heyyy {first}. Totally normal bags today.",
        { fri: "Loading day. Gifts stay upright!" },
        { "m-unroll": "That carpet's... for a normal person. Very." },
        { "m-bag": "Got the bag before the press did. Team!" },
      ],
      chat: [
        "One porter told their mum. Their mum runs a blog.",
        "We're hiding a crate shaped like a gift.",
        { "m-posts": "Posts lined up. Looks like any Tuesday." },
      ],
      talk: [
        [
          5,
          "My crew guessed about the mayor. Now what?",
          "Order them to forget.",
          "Tell them just enough.",
          "Ask what they've heard and from whom.",
        ],
      ],
      ask: [
        [
          3,
          "Crew can't brag about Friday till after. Credit how?",
          ["Name them in Saturday's note.", "Saturday heroes! Love it."],
          ["Secret medals.", "Ha. Secret biscuits, maybe."],
          ["No credit.", "Ouch."],
        ],
      ],
    },
    yarrow: {
      hi: [
        "{first}. The mayor's flying, isn't it? Never mind.",
        { tue: "A gift for the sister city. I recall the first." },
        { "m-hat": "My best hat, on a decoy. It suits them." },
        { "m-story": "You borrowed my story. Did they swallow it?" },
      ],
      chat: [
        "I knew this mayor at six. Sticky.",
        "Reporters. They never ask the old woman.",
        { "m-family": "Walked as my family. Call more often." },
      ],
      talk: [
        [
          2,
          "A reporter offered me cake for gossip about gates.",
          "Eat it and say nothing.",
          "Tell them about old Gate D.",
          "What did they ask first?",
        ],
      ],
      ask: [
        [
          2,
          "Secrets and cordons. Were the old days better?",
          ["Ask who the secret's kind to.", "The sister city. All right."],
          ["Simpler.", "Simpler."],
          ["No, this is smarter.", "Smarter. Hm."],
        ],
      ],
    },
    vesper: {
      hi: [
        "{first}. Gate C is an ordinary gate. Repeat.",
        { mon: "Sealed orders. I queue them like any other." },
        { "m-sweep": "Gate C swept. Nothing to find." },
        { "m-seal": "Sealed. My lips also." },
      ],
      chat: [
        "A reporter joined my queue twice.",
        "Boarding group for a mayor? Group one, unmarked.",
        { "m-names": "Names checked, one by one. In order." },
      ],
      talk: [
        [
          4,
          "A reporter asks me directly if Gate C is closed Friday.",
          "Say no.",
          "“I announce gates on the day.”",
          "Ask to see their pass first.",
        ],
      ],
      ask: [
        [
          2,
          "Is it ever right to break the order for a mayor?",
          ["If safety needs it, and we say so after.", "After. In order."],
          ["Mayors go first.", "Then everyone knows."],
          ["Never.", "Even for wheels up? Stern."],
        ],
      ],
    },
  },
};
