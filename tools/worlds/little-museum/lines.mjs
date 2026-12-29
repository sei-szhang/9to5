// What each person says in each week (SCR-2510): greetings, small talk and one work talk and
// social question of their own. See docs/world-designs/best-practices.md, "Lines of this week".
export const LINES = {
  "dinosaur-room": {
    amsel: {
      hi: [
        "{first}. Eleven crates, no instructions. Item 1 of many.",
        { tue: "Somebody should count those bones. Somebody." },
        { "d-whose": "So that bone has a number at last. Thank you." },
        { "d-story": "You told its story. I've catalogued the telling." },
      ],
      chat: [
        "The dinosaur is item 212 (a) through (kk).",
        "Friday's room is painted. The floor is crates.",
        { "d-nameplaque": "A plaque with room for a name. Very hopeful." },
      ],
      talk: [
        [
          1,
          "Coffee on the dinosaur's floor plan. Bones are out. Now what?",
          "Build from the picture in your head.",
          "Dry it and trace what still shows.",
          "Lay the bones out and check with Bruno.",
        ],
      ],
      ask: [
        [
          3,
          "A child asked why the dinosaur has no name. Answer?",
          ["It's waiting for the town to choose.", "Lovely. I'll put that on a card."],
          ["It has a number.", "I tried that. Tears."],
          ["Names aren't science.", "Neither was the tears."],
        ],
      ],
    },
    bruno: {
      hi: [
        "Careful, {first}. That's a rib you're near.",
        { wed: "Almost whole. Don't rush the almost." },
        { "d-left-leg": "Left leg arrived left side up. Good hands." },
        { "d-fern": "You mended the fern. It barely shows. Perfect." },
      ],
      chat: [
        "Sixty million years, and they want it by Friday.",
        "That dig diary's writer couldn't count to forty.",
        { "d-crest": "The crest is on. Don't look at it hard." },
      ],
      talk: [
        [
          1,
          "The dinosaur's crest is cracked and doors open Friday.",
          "Fast glue. It'll hold the day.",
          "Slow glue, and hang it last.",
          "Test both on a scrap first.",
        ],
      ],
      ask: [
        [
          4,
          "Is a dinosaur with a plaster rib still the dinosaur?",
          ["Yes, if the label says which rib.", "Honest bone. Good."],
          ["Near enough.", "Near enough is how ribs fall."],
          ["No one will know.", "I'll know."],
        ],
      ],
    },
    celeste: {
      hi: [
        "{first}! Friday: donors, bunting, dinosaur!",
        { mon: "Eleven crates! Imagine the photographs!" },
        { "d-pledge": "The old pledge! That family owes us a tail." },
        { "d-open": "You opened the doors! I wept into a scone." },
      ],
      chat: [
        "Donors want to meet the skull first.",
        "A nameless dinosaur is a fundraising opportunity.",
        { "d-thanks": "Thank-you sent. They'll give a second rib." },
      ],
      talk: [
        [
          1,
          "Our biggest donor wants to name the dinosaur himself.",
          "Let him. He paid for crates.",
          "Give him a say, not the say.",
          "Ask why the name matters to him.",
        ],
      ],
      ask: [
        [
          2,
          "Rival collectors, one dinosaur. Seat them together?",
          ["At opposite ends, meeting at the skull.", "Diplomacy by bones!"],
          ["Side by side. It's one day.", "One very long day."],
          ["Don't invite one.", "He buys the bunting, darling."],
        ],
      ],
    },
    dov: {
      hi: [
        "{first}. Those crates creaked all night.",
        { thu: "Lights go on in the hall today. Stand back." },
        { "d-torch": "My torch is back. It's seen things now." },
        { "d-clock": "Clock's wound. It'll count us down to Friday." },
      ],
      chat: [
        "I guard a skull now. It doesn't chat.",
        "Fitch swears at noon. You can set clocks by it.",
        { "d-diary": "Old digger's diary, eh? Read page nine?" },
      ],
      talk: [
        [
          4,
          "Kids ask if the dinosaur's real. Some of it's plaster.",
          "Say every bit is real.",
          "Say most, and point to the plaster.",
          "Ask them what they think first.",
        ],
      ],
      ask: [
        [
          2,
          "If the hall caught fire, which bit do you save?",
          ["The people, then the skull.", "Right order. I'll bring the torch."],
          ["The whole skeleton.", "It's two crates of skull alone."],
          ["The donor plaques.", "Don't let Celeste hear. She'd agree."],
        ],
      ],
    },
    eira: {
      hi: [
        "{first}. Eleven crates. I count eleven. Sign.",
        { tue: "The tail is in crates seven and eight. Allegedly." },
        { "d-envelopes": "Envelopes received. Every one. Ticked." },
        { "d-guests": "Guest list complete. No smudges." },
      ],
      chat: [
        "No instructions also means no packing list.",
        "Crate four says “rocks?”. I object to the mark.",
        { "d-cups": "Cups signed into the dock. Forty." },
      ],
      talk: [
        [
          1,
          "A twelfth crate arrived. The dinosaur paperwork says eleven.",
          "Open it now.",
          "Note it and set it aside.",
          "Call the sender before touching it.",
        ],
      ],
      ask: [
        [
          3,
          "A late tail or a wrong tail: which is worse?",
          ["Wrong. Nobody checks a tail that's arrived.", "Exactly. Tick."],
          ["Late. Friday's Friday.", "Friday is noted."],
          ["Neither matters.", "I'll write that down as concerning."],
        ],
      ],
    },
    fitch: {
      hi: [
        "{first}. Skull's heavy. Frame isn't done.",
        { wed: "Almost a dinosaur. Almost a stand." },
        { "d-coffee": "Coffee. Good. Now I can lift a rib." },
        { "d-rib": "Last rib's up. Nobody sneeze." },
      ],
      chat: [
        "Eleven crates, one saw.",
        "Bruno says slow. Friday says no.",
        { "d-skull": "Skull's mounted crooked? No. That's his face." },
      ],
      talk: [
        [
          2,
          "Hang the ribs before or after the frame's tested?",
          "Now. Test with ribs on.",
          "Hang two and give it a shake.",
          "Load the frame with sandbags first.",
        ],
      ],
      ask: [
        [
          3,
          "Who cuts the ribbon for the dinosaur?",
          ["Someone from town who'll name it.", "Good. Not a suit."],
          ["The director.", "Amsel will number the ribbon."],
          ["You.", "I'll be holding the tail."],
        ],
      ],
    },
    gilly: {
      hi: [
        "{first}! The dinosaur may have eaten fish!",
        { mon: "New neighbors in eleven boxes! Fish-jealous." },
        { "d-fish": "Your fish facts! The gurnard is thrilled." },
        { "d-dust": "The whale's dusted. She looks ten years younger." },
      ],
      chat: [
        "The whale was our biggest thing till Monday.",
        "I'm adding a dinosaur bit to my tour. Short.",
        { "d-choir": "That choir sang to the herring. Herring loved it." },
      ],
      talk: [
        [
          1,
          "A school's coming for the dinosaur and I only know fish.",
          "Do an hour of fish anyway.",
          "Say what I know and ask them the rest.",
          "Borrow facts from Bruno first.",
        ],
      ],
      ask: [
        [
          2,
          "The dinosaur needs a name. What's your way?",
          ["Let the town suggest and vote.", "I'm voting “Gurnard”."],
          ["Ask Dr. Amsel.", "We'd get a number."],
          ["It's extinct. Leave it.", "Poor thing."],
        ],
      ],
    },
  },
  "borrowed-collection": {
    amsel: {
      hi: [
        "{first}. Five lenders. Five forms. None alike.",
        { wed: "A form lacks a signature. Item of concern." },
        { "b-times": "Your van times fit. I've numbered them." },
        { "b-proof": "The catalogue proof is clean. I'm moved." },
      ],
      chat: [
        "Borrowed things get new numbers and old manners.",
        "One case is still empty. Choose well.",
        { "b-calm": "The lender is calm. What did you say?" },
      ],
      talk: [
        [
          2,
          "A lender wants their piece central, bigger than all.",
          "Give them the middle of the hall.",
          "Offer a fine case near the door.",
          "Ask which object visitors should meet first.",
        ],
      ],
      ask: [
        [
          1,
          "Should a lender's label carry their family joke?",
          ["Only if the lender enjoys reading it aloud.", "A sensible test."],
          ["Jokes draw crowds.", "They draw complaints."],
          ["Never a joke.", "Visitors will miss it, but fine."],
        ],
      ],
    },
    bruno: {
      hi: [
        "{first}. Borrowed things: touch them twice as gently.",
        { thu: "That frame cracked in somebody's van." },
        { "b-check": "Condition checked. Every scratch written. Good." },
        { "b-mount": "Mount's polished. It won't mark their silver." },
      ],
      chat: [
        "If we chip a loan, we chip a friendship.",
        "Every lender swears it arrived perfect.",
        { "b-frame": "The frame's with the director. I warned it." },
      ],
      talk: [
        [
          2,
          "A lent painting has old overpaint flaking.",
          "Scrape it and surprise them.",
          "Fix only the loose flakes.",
          "Write to the owner before touching it.",
        ],
      ],
      ask: [
        [
          4,
          "A loaned cup came chipped. Still the same cup?",
          ["Yes, with a history we write down.", "Written. That's the thing."],
          ["Mostly.", "Mostly is a chip."],
          ["Send it back.", "Back in that van? No."],
        ],
      ],
    },
    celeste: {
      hi: [
        "{first}! Five museums! Five sets of donors!",
        { fri: "Case room opens today. Teeth! Smile!" },
        { "b-calm": "The lender's purring. You're wasted on labels." },
        { "b-drivers": "Drivers thanked. They've asked for the scones." },
      ],
      chat: [
        "A lender fed is a lender who lends again.",
        "What hangs in the middle? Something rich.",
        { "b-walk": "The walk-round went well. They laughed twice." },
      ],
      talk: [
        [
          2,
          "Lenders' evening before Friday: chairs or standing?",
          "All standing, more guests.",
          "Chairs for the lenders only.",
          "Ask each how long they can stay.",
        ],
      ],
      ask: [
        [
          1,
          "A lender wants to be thanked first. Ask nicely?",
          ["Thank all five together, by name.", "Harmony! And one big card."],
          ["Thank that one first.", "Four sulks for one smile."],
          ["Skip thanks.", "I felt that physically."],
        ],
      ],
    },
    dov: {
      hi: [
        "{first}. Five vans, five hours. I'm on all of them.",
        { tue: "A clock's coming. Another one to wind." },
        { "b-clock": "The new clock's two minutes off mine. Rivalry." },
        { "b-windows": "Windows latched. The silver can sleep." },
      ],
      chat: [
        "Borrowed silver glints at night. Distracting.",
        "Lender's clock ticks louder. Show-off.",
        { "b-sun": "You kept the sun off them. They don't tan well." },
      ],
      talk: [
        [
          3,
          "Window by the borrowed cases won't quite latch.",
          "Wedge it and carry on.",
          "Sit by it tonight.",
          "Log it and get it fixed before the next van.",
        ],
      ],
      ask: [
        [
          4,
          "My torch dies near the loans. What would you do?",
          ["Carry a spare, and report it.", "A spare. Genius. Novel."],
          ["Use the big lights.", "Borrowed things hate big lights."],
          ["Know the way in the dark.", "And the urn's way of falling?"],
        ],
      ],
    },
    eira: {
      hi: [
        "{first}. Lender one of five. Sign there.",
        { mon: "First van today. Forms in threes." },
        { "b-slips": "Slips collected. Every one signed. Every one." },
        { "b-form": "You traced the form. I slept." },
      ],
      chat: [
        "Five lenders spell “received” four ways.",
        "The empty case is on my list as “empty”.",
        { "b-file": "Filed by lender, then date. Beautiful." },
      ],
      talk: [
        [
          1,
          "The third lender's crate has no form. Van's waiting.",
          "Take it and sort it later.",
          "Take it, log it, lock it unopened.",
          "Hold the van and ring the lender.",
        ],
      ],
      ask: [
        [
          2,
          "Is checking all five forms twice boring?",
          ["It's how borrowed things go home.", "Home. Yes. Well put."],
          ["A bit.", "A bit is allowed."],
          ["Once is plenty.", "Once is how urns vanish."],
        ],
      ],
    },
    fitch: {
      hi: [
        "{first}. Five loans, one case short.",
        { wed: "Lenders' call today. Keep it short." },
        { "b-rehang": "Case four's level. Don't let anyone lean." },
        { "b-lastcase": "Last case is in. I may sit. Briefly." },
      ],
      chat: [
        "Every lender wants a different height.",
        "That urn needs a wider plinth. Or luck.",
        { "b-silver": "Silver's in. Fingerprints not mine." },
      ],
      talk: [
        [
          5,
          "Two lenders' stands to build, wood for one and a half.",
          "Build two thin ones.",
          "Build one well, then see.",
          "Ask which piece weighs more.",
        ],
      ],
      ask: [
        [
          2,
          "Lender says their case is crooked. It isn't. Now?",
          ["Show them the level, together.", "Bubble doesn't lie."],
          ["Nudge it for show.", "Then it IS crooked."],
          ["Tell them to squint.", "Ha. No."],
        ],
      ],
    },
    gilly: {
      hi: [
        "{first}! One of the loans is a FISH print!",
        { thu: "Lender walk today. I've rehearsed quietly." },
        { "b-who": "You asked who signed. I saw them, you know!" },
        { "b-walk": "The lender asked about herring. Best day." },
      ],
      chat: [
        "Five museums and nobody lent a whale.",
        "I want the print in the middle. Obviously.",
        { "b-list": "My list! You read all nine pages?" },
      ],
      talk: [
        [
          4,
          "The lender's walk is at noon and I run long.",
          "Talk faster, all of it.",
          "Pick their three pieces.",
          "Ask what they most want to see.",
        ],
      ],
      ask: [
        [
          3,
          "For the middle of the hall: guide or curator picks?",
          ["Both, after watching where visitors stop.", "They stop at fish. Sometimes."],
          ["The curator.", "Fair. Sigh."],
          ["Biggest one wins.", "Then we need a whale loan."],
        ],
      ],
    },
  },
  "shuffled-labels": {
    amsel: {
      hi: [
        "{first}. The kettle is labeled “walrus tusk”.",
        { thu: "The vase question. We answer it honestly." },
        { "s-box": "The family box. I've waited years to open it." },
        { "s-place": "The vase is placed, truthfully labeled." },
      ],
      chat: [
        "If the vase is not 1700s, item 1 is a fib.",
        "Numbers were on the objects. Were.",
        { "s-reprint": "A fresh list. Each number finds its thing." },
      ],
      talk: [
        [
          5,
          "The founder's vase may be newer than our label says.",
          "Leave the label until sure.",
          "Add “date being checked” today.",
          "Gather every paper before deciding.",
        ],
      ],
      ask: [
        [
          3,
          "A visitor asks, “Is the vase fake?” Your reply?",
          ["We're finding out; here's what we know.", "That, exactly, goes on the card."],
          ["Certainly not.", "Certainly is a large word."],
          ["Ask me Friday.", "They're here today."],
        ],
      ],
    },
    bruno: {
      hi: [
        "{first}. Look at the glaze before the label.",
        { wed: "Old photo's got a vase in it. Look close." },
        { "s-date": "The date that fits isn't the one we liked." },
        { "s-marks": "You compared the marks. Now we know something." },
      ],
      chat: [
        "I glued that vase's lip once. Thought nothing.",
        "Somebody shuffled labels. Not with clean hands.",
        { "s-lens": "Lens went to the director. Handle gently." },
      ],
      talk: [
        [
          4,
          "A test would tell the vase's age but marks its base.",
          "Do it. Truth first.",
          "Test a spot already chipped.",
          "Try every way that leaves no mark.",
        ],
      ],
      ask: [
        [
          4,
          "If the vase is a copy, is it still worth mending?",
          ["Yes. People have loved it for a century.", "Aye. It earned it."],
          ["Depends on the value.", "Glue doesn't ask price."],
          ["No, bin it.", "Out of my workshop."],
        ],
      ],
    },
    celeste: {
      hi: [
        "{first}! Donors love that vase. Oh dear.",
        { tue: "School tour today. Sticky fingers, loose labels!" },
        { "s-tour": "The school adored you. One child wants your job." },
        { "s-donors": "Donors fed before the news. Masterful." },
      ],
      chat: [
        "Half our pledges mention the founder's vase.",
        "A label mix-up is a lovely story. After Friday.",
        { "s-give": "Your tour! I heard applause and one gasp." },
      ],
      talk: [
        [
          4,
          "A donor gave money “for the founder's vase”.",
          "Say nothing and bank it.",
          "Tell them after the tour.",
          "Tell them now, with what we know.",
        ],
      ],
      ask: [
        [
          1,
          "How do we ask for money if the vase is a copy?",
          ["Tell the true story. It's a better one.", "Honesty, with scones!"],
          ["Don't mention it.", "They'll read it on the wall."],
          ["Ask before they hear.", "Darling. No."],
        ],
      ],
    },
    dov: {
      hi: [
        "{first}. I swear the labels moved on my shift.",
        { mon: "Whale label's on the umbrella stand." },
        { "s-clocklabel": "Clock label's home. It was on a kettle." },
        { "s-bell": "Heard you ring the bell. Lovely wrist." },
      ],
      chat: [
        "I didn't see who did it. I saw a biscuit crumb.",
        "My gran sold the founder a vase. Or a pot.",
        { "s-story": "You liked my story? There's a sequel." },
      ],
      talk: [
        [
          3,
          "I left the gallery unlocked the night labels moved.",
          "Say nothing. Labels aren't gold.",
          "Mention it if asked.",
          "Tell the director today.",
        ],
      ],
      ask: [
        [
          1,
          "Want to know what I saw the night of the shuffle?",
          ["Yes, and then tell it again for Eira.", "For the record! Fancy."],
          ["Is it true?", "Mostly the true bits."],
          ["No time.", "And it had a torch in it."],
        ],
      ],
    },
    eira: {
      hi: [
        "{first}. Zero labels match the list.",
        { fri: "Tour day. Every label checked. Twice." },
        { "s-three": "Three more labels logged. Twelve wrong, total." },
        { "s-show": "Director's seen it. Signed. Dated." },
      ],
      chat: [
        "Whoever did this didn't sign for it.",
        "The 1911 receipt is missing its second page.",
        { "s-checkstory": "Story checked. It has fewer holes now." },
      ],
      talk: [
        [
          2,
          "The catalogue and the receipt disagree about the vase.",
          "Trust the catalogue. It's ours.",
          "Record both and mark it open.",
          "Trace which was written first.",
        ],
      ],
      ask: [
        [
          4,
          "My files didn't stop the shuffle. New system?",
          ["Numbers on the objects, not just the cards.", "Show me yours. I'm listening."],
          ["More ticks.", "I do love a tick."],
          ["Stop filing.", "Leave."],
        ],
      ],
    },
    fitch: {
      hi: [
        "{first}. Labels on wrong cases. Screw them down.",
        { thu: "Vase meeting. It's a pot. Sit it somewhere." },
        { "s-eye": "Glass eye's back in. Stop it looking at me." },
        { "s-carry": "Vase carried. In one piece. You breathed wrong." },
      ],
      chat: [
        "If it's a copy, it still needs a good plinth.",
        "Somebody used tape on my cases. Tape!",
        { "s-plinth": "That plinth of yours is quiet. Nice." },
      ],
      talk: [
        [
          1,
          "New vase case is one finger small. Tour's Friday.",
          "Force it. It's only a copy.",
          "Pad the old case instead.",
          "Measure the vase again first.",
        ],
      ],
      ask: [
        [
          2,
          "Tour's Friday, the labels are a mess. Now what?",
          ["Fix the ones on the tour route first.", "Sense. Hand me a screw."],
          ["All at once.", "With what hands?"],
          ["Cancel.", "I built a stand for that."],
        ],
      ],
    },
    gilly: {
      hi: [
        "{first}! My gurnard is labeled “tea cosy”.",
        { wed: "Ask me about 1911. I've heard things." },
        { "s-name": "You named the fish! I've made a little sign." },
        { "s-whaleback": "Whale label back. She was so upset." },
      ],
      chat: [
        "One herring is wearing the founder's card.",
        "My great-aunt polished that vase. With jam?",
        { "s-visitor": "You answered them straight. Better than I would." },
      ],
      talk: [
        [
          3,
          "A visitor says our famous vase is just a jug.",
          "Tell them they're wrong.",
          "Say experts differ, move on.",
          "Ask what makes them think so.",
        ],
      ],
      ask: [
        [
          2,
          "If the tour has a doubtful vase, what do I say?",
          ["The true bits, and what we're checking.", "Like a fish mystery. I love it."],
          ["Skip the vase.", "Everyone asks."],
          ["The old story.", "Even if it's soup?"],
        ],
      ],
    },
  },
};
