// What each person says in each week (SCR-2510): greetings, small talk and one work talk and
// social question of their own. See docs/world-designs/best-practices.md, "Lines of this week".
export const LINES = {
  "going-gold": {
    vic: {
      hi: [
        "{first}! Level eight. Does it end yet?",
        { wed: "The factory wants a form. We want an ending." },
        { "g-level-one": "You played level one. Fun, right? Say fun." },
        { "g-form": "Form's filled. Factory can't say a thing." },
      ],
      chat: [
        "Square Dragon ships Thursday. With or without sleep.",
        "Parity says it loops. I say it lingers.",
        { "g-trace": "Hex traced the loop. Somebody kiss Hex." },
      ],
      talk: [
        [
          2,
          "Somebody wants a two player mode before the factory gets it.",
          "Ship Square Dragon as it is.",
          "Note it for the sequel, out loud.",
          "Ask Hex what it costs first.",
        ],
      ],
      ask: [
        [
          3,
          "My first game sold nine. Will Square Dragon do better?",
          ["If level eight ends, yes.", "If. I love a small if."],
          ["Ten at least.", "Ten! Don't get wild."],
          ["Hard to say.", "Say something easier."],
        ],
      ],
    },
    nova: {
      hi: [
        "{first}, the dragon's theme. Hum it back.",
        { tue: "The loop on level eight hums in F. Rude." },
        { "g-sound": "You heard the channels. The noise one's mine." },
        { "g-cue": "The fanfare's in. The dragon enters properly." },
      ],
      chat: [
        "An endless level needs a very patient tune.",
        "Lumen painted the dragon green. It sounds purple.",
        { "g-takes": "Take three. I knew you had ears." },
      ],
      talk: [
        [
          1,
          "The dragon theme is eight bars too long for the cartridge.",
          "Cut the eight bars tonight.",
          "Keep four and loop them cleanly.",
          "Ask Hex where eight bars would fit.",
        ],
      ],
      ask: [
        [
          2,
          "Will anyone hear the music while stuck on level eight?",
          ["They'll hum it while they swear.", "The highest praise there is."],
          ["Some will.", "Some. I'll write for some."],
          ["They'll turn it off.", "Get out of my booth."],
        ],
      ],
    },
    hex: {
      hi: [
        "{first}. Level eight reads one byte too far. Maybe.",
        { thu: "Gold day. Do not breathe on the burner." },
        { "g-tapes": "Tape's tapes. Correct ones. Unusual." },
        { "g-report": "Your report was exact. I kept it." },
      ],
      chat: [
        "The dragon respawns because something tells it to.",
        "Pizza at one. Loop at two. Priorities.",
        { "g-trace": "The loop was a counter. Of course it was." },
      ],
      talk: [
        [
          2,
          "Level eight loops and the menu has a typo. One hour.",
          "The loop. Ignore the typo.",
          "Loop first, typo if time allows.",
          "Ask Parity which players see first.",
        ],
      ],
      ask: [
        [
          3,
          "I have stared at level eight since Monday. Advice?",
          ["Sleep, then read it aloud.", "Reading aloud found the letter e. Fine."],
          ["Coffee.", "Temporary. But accepted."],
          ["Keep staring.", "It stares back."],
        ],
      ],
    },
    lumen: {
      hi: [
        "{first}, the dragon is nine squares. Count them.",
        { mon: "Level one looks right. After that, who knows." },
        { "g-sprites": "The dragon's packed. Every square behaves." },
        { "g-deliver-art": "The factory has my art? Flat, I hope." },
      ],
      chat: [
        "Level eight's walls are my best blue. Wasted.",
        "A looping dragon is at least well drawn.",
        { "g-art": "Art's signed. No more dragons tonight." },
      ],
      talk: [
        [
          2,
          "Vic wants the dragon twice as big on the Square Dragon box.",
          "Draw it huge and crop the title.",
          "Show two sizes side by side.",
          "Ask what Vic wants people to feel.",
        ],
      ],
      ask: [
        [
          3,
          "My squares for the dragon: should it have teeth?",
          ["Two white pixels. Friendly ones.", "Friendly teeth. Yes, exactly."],
          ["Whatever fits.", "Everything fits, if you're cruel."],
          ["Dragons don't need teeth.", "Then it's a long green sofa."],
        ],
      ],
    },
    parity: {
      hi: [
        "{first}. Level eight: does not end. Step one, play.",
        { tue: "The dragon came back forty-one times. I logged it." },
        { "g-crash": "Your crash report had steps. I framed it." },
        { "g-last": "Last pass done. Level eight ends. I checked." },
      ],
      chat: [
        "The dragon dies, then it doesn't. That's the list.",
        "Vic asks hourly if it's fixed. I log that too.",
        { "g-build": "The new build. I will try to hurt it." },
      ],
      talk: [
        [
          2,
          "Vic wants me to sign “no known bugs” with level eight looping.",
          "Refuse in front of everyone.",
          "Sign with the loop listed under it.",
          "Ask what the factory needs signed.",
        ],
      ],
      ask: [
        [
          2,
          "“The dragon loops on purpose.” Your view?",
          ["Then it should say so on the box.", "Documented behavior. I'd accept."],
          ["Maybe it does.", "Maybe is not a step."],
          ["Sounds fine to me.", "Level eight and I disagree."],
        ],
      ],
    },
    dot: {
      hi: [
        "{first}, love! Eight of us and one dragon. Eat.",
        { mon: "Sign the book. First visitor of 1987's worst week." },
        { "g-pizza": "Pizza's ordered. You may stay forever." },
        { "g-coffee-hex": "Hex drank it! Hex said a whole word after." },
      ],
      chat: [
        "Nobody leaves till the dragon stops coming back.",
        "I keep the factory's number on a pink card.",
        { "g-snack": "Snacks are up. Morale follows, love." },
      ],
      talk: [
        [
          2,
          "Tape has slept in the nap room since the bug mail came.",
          "Send Tape home, factory or no.",
          "Take a blanket and ask what's left.",
          "Ask Vic to set a rota.",
        ],
      ],
      ask: [
        [
          1,
          "Soup for Thursday's ship. Will they eat at desks?",
          ["Put it on one table and ring a bell.", "A bell! I have a bicycle bell."],
          ["Desk bowls. They're busy.", "Keyboards will suffer."],
          ["Skip soup this week.", "This week? Of all weeks?"],
        ],
      ],
    },
    factory: {
      hi: [
        "Factory speaking. Square Dragon, I presume?",
        { wed: "Factory speaking. Your form has not arrived." },
        { "g-phone": "Ah, {first}. You telephoned. I wrote it down." },
        { "g-samples": "Samples received. One is slightly crooked." },
      ],
      chat: [
        "Thursday is Thursday. The presses agree.",
        "Box nine. Always box nine.",
        { "g-thanks": "Somebody thanked us. I have noted the date." },
      ],
      talk: [
        [
          4,
          "Studios have sent us games that never end. Does yours?",
          "Certainly not. Press it.",
          "It ends now. I'll send proof.",
          "May I ring back after one last test?",
        ],
      ],
      ask: [
        [
          2,
          "Is blue ink too much to ask for Square Dragon?",
          ["Not at all. I'll check every box's ink.", "You are a rare studio."],
          ["We'll try.", "Trying is not blue."],
          ["Black is clearer.", "Black goes in the bin."],
        ],
      ],
    },
    tape: {
      hi: [
        "{first}. Level eight's on tape twelve. And thirteen.",
        { thu: "Gold day. I burned a spare. Don't tell." },
        { "g-old-disk": "You found the old disk. It remembers things." },
        { "g-kit": "Dev kit's rewired. Only one spark." },
      ],
      chat: [
        "At night the dragon beeps on the test screen.",
        "Daylight people argue about level eight a lot.",
        { "g-burn": "First cartridge. It's still warm." },
      ],
      talk: [
        [
          1,
          "Vic wants new tapes for the factory master. I have old ones.",
          "Reuse one. It's fine.",
          "Reuse a checked one and label it.",
          "Ask Hex which tapes matter.",
        ],
      ],
      ask: [
        [
          3,
          "The disk with level eight needs a name. Ideas?",
          ["Its date, and what's on it.", "I'll write it in a language I know."],
          ["“Final”.", "We have six finals."],
          ["No name. You'll remember.", "I won't. I'm nocturnal."],
        ],
      ],
    },
  },
  "box-art-war": {
    vic: {
      hi: [
        "{first}. Four free kilobytes. No fighting. Fighting.",
        { wed: "Box goes to print. Whose name's on it?" },
        { "b-chart": "Your chart. So small, four kilobytes." },
        { "b-fit": "It fits! Art, song and code. Who knew?" },
      ],
      chat: [
        "The sequel has to beat Square Dragon.",
        "Lumen, Nova, Hex. One sandwich, three mouths.",
        { "b-savings": "You found bytes. I'd marry a byte today." },
      ],
      talk: [
        [
          5,
          "Three of them want the same four kilobytes. Referee me.",
          "I decide now, by gut.",
          "Each gets a week to show savings.",
          "Hear all three before anything.",
        ],
      ],
      ask: [
        [
          4,
          "Who rules on the four free kilobytes, me or them?",
          ["You, after they've all been heard.", "Heard. Then me. I like it."],
          ["Let them vote.", "Three people. Three votes. Splendid."],
          ["Flip a coin.", "I've done that. Don't ask."],
        ],
      ],
    },
    nova: {
      hi: [
        "{first}! The sequel deserves a second voice.",
        { tue: "They want to squash my theme. Listen first." },
        { "b-hear-nova": "You heard me out. You're the only one." },
        { "b-compress": "Half the bytes, same tune. I'm furious." },
      ],
      chat: [
        "Lumen wants art. Art doesn't get stuck in heads.",
        "Hex says music is data. Hex is data.",
        { "b-record": "That take's going in the sequel. Or else." },
      ],
      talk: [
        [
          1,
          "My theme needs a kilobyte and a half of the four.",
          "Take it and dare them.",
          "Offer to squash it to one.",
          "Ask Lumen what art can't shrink.",
        ],
      ],
      ask: [
        [
          4,
          "My name on the sequel's box, under the dragon?",
          ["All three names, if all three gave ground.", "Ugh. Fair. Put mine first."],
          ["Ask Vic after the ruling.", "Vic will forget."],
          ["Boxes are for art.", "Spoken like a box."],
        ],
      ],
    },
    hex: {
      hi: [
        "{first}. 4096 bytes. Three claims of 4096.",
        { mon: "Measure before anyone speaks. Please." },
        { "b-hear-hex": "You listened. 1100 bytes well spent." },
        { "b-loader": "Loader patched. 310 bytes returned." },
      ],
      chat: [
        "Lumen's clouds cost more than my physics.",
        "A ruling without numbers is a mood.",
        { "b-read-code": "You read my code. Nobody does that." },
      ],
      talk: [
        [
          1,
          "I can free 900 bytes, but only I could read the sequel after.",
          "Do it. Bytes decide the war.",
          "Free 400 and keep it readable.",
          "Ask who maintains it after the ruling.",
        ],
      ],
      ask: [
        [
          2,
          "Lumen called my loader “clever”. Praise?",
          ["Ask which part Lumen liked.", "The part that saves pixels. Huh."],
          ["Sure.", "Sure is not a measurement."],
          ["It's an insult.", "Then the war continues."],
        ],
      ],
    },
    lumen: {
      hi: [
        "{first}. The sequel's sky deserves a third blue.",
        { thu: "The ruling's today. I brought both palettes." },
        { "b-repack": "Same dragon, 600 bytes thinner. It's sulking." },
        { "b-box": "The box proof is lovely. No fingerprints, please." },
      ],
      chat: [
        "Nova's song is big. My dragon is quiet and right.",
        "I could give up the clouds. One cloud.",
        { "b-mockup": "The mockup. See how much room a sky needs?" },
      ],
      talk: [
        [
          1,
          "The sequel's dragon needs more bytes than Nova's whole theme.",
          "Take the bytes. Eyes first.",
          "Draw a smaller one too and compare.",
          "Ask Nova and Hex to watch it move.",
        ],
      ],
      ask: [
        [
          1,
          "Nova wants my clouds' bytes. Do I give them up?",
          ["Offer one cloud for one bar.", "A trade. In clouds. Yes."],
          ["Wait for Vic's ruling.", "Vic rules loudly."],
          ["Never give an inch.", "Then nobody gets a sequel."],
        ],
      ],
    },
    parity: {
      hi: [
        "{first}. The new war: 6 memos, 0 numbers.",
        { tue: "Someone should offer a swap. I'm neutral." },
        { "b-swap": "A swap was offered. Nobody left the room." },
        { "b-demo-build": "Demo built. All three sides can break it." },
      ],
      chat: [
        "I tested the sequel. It has one level and three owners.",
        "Lumen and Nova agreed at 3:14. Briefly.",
        { "b-rules": "You read the rules. Rule six helps a lot." },
      ],
      talk: [
        [
          4,
          "Hex says a slower sequel is “behavior”, not a bug.",
          "Log it as a bug, loudly.",
          "Log it with frame counts.",
          "Ask Hex what players will notice.",
        ],
      ],
      ask: [
        [
          2,
          "“The bytes are fine on my terminal.” Your view?",
          ["Then try them on the demo machine.", "Step one. Good."],
          ["I believe them.", "Belief is not a step."],
          ["Ship it, then.", "I will not sign."],
        ],
      ],
    },
    dot: {
      hi: [
        "{first}, love. Three camps, one kettle.",
        { wed: "Demo day! Biscuits for all sides, equally." },
        { "b-lunch": "They ate together. Frosty, but together." },
        { "b-chairs": "My chairs are back in the war room. Ta." },
      ],
      chat: [
        "Nova's lot took the sofa. Lumen's took offence.",
        "I count biscuits like Hex counts bytes.",
        { "b-tea": "Tea round done. Nobody shouted for a minute." },
      ],
      talk: [
        [
          3,
          "Lumen and Nova both claim the last slice, and the bytes.",
          "Eat it myself. Settled.",
          "Halve it and say nothing about bytes.",
          "Sit them down with one plate.",
        ],
      ],
      ask: [
        [
          3,
          "What makes a good office, with a war on?",
          ["Lunch where nobody may say “byte”.", "A byte jar! A coin per byte."],
          ["Good chairs.", "You borrowed mine."],
          ["A strong boss.", "Vic is certainly loud."],
        ],
      ],
    },
    factory: {
      hi: [
        "Factory speaking. Is this the sequel?",
        { thu: "Factory speaking. Files are due today." },
        { "b-call": "Ah, {first}. Your call is in the log." },
        { "b-confirm": "Confirmed. In triplicate." },
      ],
      chat: [
        "Your box lists three artists and one title.",
        "Cartridges are one size. Disputes are not.",
        { "b-ship": "The files arrived. They fit, to the byte." },
      ],
      talk: [
        [
          2,
          "Your new box art overlaps the legal line by one millimeter.",
          "Print it. Art is art.",
          "I'll move it and send a proof.",
          "What does the line require, exactly?",
        ],
      ],
      ask: [
        [
          4,
          "Your studio is arguing. Rules are rules, though?",
          ["Yes, and ours will say who decides.", "Write it in blue."],
          ["Usually.", "Usually goes in box nine."],
          ["Rules bend.", "Cartridges do not."],
        ],
      ],
    },
    tape: {
      hi: [
        "{first}. I backed up all three versions of the war.",
        { mon: "The old box. Lumen's first dragon. Look." },
        { "b-backup": "Two backups. Nobody can lose the argument now." },
        { "b-shelve": "Tapes shelved. Camps labeled." },
      ],
      chat: [
        "Nova cries at night. About compression.",
        "There's room on the old disk. No one asked.",
        { "b-check-tapes": "Tapes check out. One is just Vic shouting." },
      ],
      talk: [
        [
          5,
          "I know a way to save 200 bytes. Nobody asks interns.",
          "Stay quiet. Not my war.",
          "Tell Hex quietly and test it.",
          "Say it at the meeting, with a disk.",
        ],
      ],
      ask: [
        [
          2,
          "The ruling meeting. Should an intern go?",
          ["Come. You've seen every version.", "All thirty. All right."],
          ["If you're awake.", "That's the trouble."],
          ["It's for leads.", "Back to the tunnels."],
        ],
      ],
    },
  },
  "cursed-cartridge": {
    vic: {
      hi: [
        "{first}. It passed every test. Then it froze.",
        { wed: "Ship it or drawer it? Risk review's today." },
        { "c-freeze": "You froze it yourself. So it's real. Great." },
        { "c-play-end": "You reached the end. I might actually weep." },
      ],
      chat: [
        "Three fixes, each fine. Together, a brick.",
        "Factory presses Thursday. I press my temples.",
        { "c-order": "Hex has an order for the patches. Praise be." },
      ],
      talk: [
        [
          1,
          "Factory presses in days and the game freezes. Delay?",
          "Ship it. Few will see.",
          "Fix it tonight, decide at nine.",
          "Ring the factory and ask for a day.",
        ],
      ],
      ask: [
        [
          4,
          "Who decides if the frozen game ships, me or the team?",
          ["You, with everyone's risks on the table.", "On the table. Fine. Mine too."],
          ["Parity.", "Parity would never ship anything."],
          ["Whoever's loudest.", "Then I win, sadly."],
        ],
      ],
    },
    nova: {
      hi: [
        "{first}. The song stutters before it freezes. Listen.",
        { tue: "Three fixes. My tune hates one of them." },
        { "c-glitch": "You noted the glitch. Bar nine, yes?" },
        { "c-credit": "My name's in the credits. Frozen forever. Good." },
      ],
      chat: [
        "A freeze is a note held too long.",
        "Under the freeze there's a melody. Not mine.",
        { "c-calm": "I'm calm. That's you. Don't gloat." },
      ],
      talk: [
        [
          4,
          "The booth recorded something odd when the cartridge froze.",
          "Delete it. Creepy.",
          "Save a copy, label it, move on.",
          "Play it for Hex and ask.",
        ],
      ],
      ask: [
        [
          1,
          "I think the freeze is my song's fault. Thoughts?",
          ["Test it muted, then we'll know.", "Science. On my song. Cruel, fair."],
          ["Probably not.", "Probably keeps me up."],
          ["Yes, probably.", "I'll go lie down."],
        ],
      ],
    },
    hex: {
      hi: [
        "{first}. All three fixes write to one address.",
        { mon: "Only cartridges with all three freeze. Think." },
        { "c-map": "Your memory map. There is the collision." },
        { "c-recover": "The tape. You recovered what we forgot." },
      ],
      chat: [
        "Order matters. Patch B before A eats the stack.",
        "Something older runs under our code.",
        { "c-rebuild": "It builds. It runs. I distrust it." },
      ],
      talk: [
        [
          3,
          "Only I understand the three patches that fix the freeze.",
          "Good. Ship before anyone asks.",
          "Comment the dangerous part.",
          "Teach Tape and Parity all of it first.",
        ],
      ],
      ask: [
        [
          3,
          "I dreamed about the freeze address. Advice?",
          ["Write it down, then sleep properly.", "Written. In hex."],
          ["Coffee.", "Coffee caused patch two."],
          ["Ignore it.", "It does not ignore me."],
        ],
      ],
    },
    lumen: {
      hi: [
        "{first}. The screen freezes mid-dragon. Awful pose.",
        { wed: "If it goes in the drawer, so does the dragon." },
        { "c-initials": "Those initials in the art. I never drew them." },
        { "c-palette": "Palette's fixed. One fix down." },
      ],
      chat: [
        "One of the three fixes is mine. I feel sick.",
        "A frozen frame shows every mistake.",
        { "c-sign": "All signed. My dragon's on it." },
      ],
      talk: [
        [
          1,
          "My palette fix is one of three that freeze the game.",
          "Pull it. Ugly but safe.",
          "Keep it and test the order.",
          "Ask Hex to show me the clash.",
        ],
      ],
      ask: [
        [
          4,
          "Should art get a say in shipping a freezing game?",
          ["Everyone who fixed it gets a say.", "Then I'd like to speak softly."],
          ["Follow the code.", "The code is frozen."],
          ["Art decides covers only.", "I see. Covers."],
        ],
      ],
    },
    parity: {
      hi: [
        "{first}. Freeze: level eight, all three fixes. Steps?",
        { thu: "Ship or scrap. I brought the list." },
        { "c-pattern": "Your pattern matches mine. Seven of seven." },
        { "c-checksum": "Checksum signed. My name. My risk." },
      ],
      chat: [
        "It passed forty-one tests. Forty-two found it.",
        "I test each fix alone. Alone, they behave.",
        { "c-retest": "Retest done. All green. I'm suspicious." },
      ],
      talk: [
        [
          5,
          "The freeze happens once in thirty plays. Ship or not?",
          "Refuse to sign, full stop.",
          "Sign with the odds written down.",
          "Run thirty more, then advise.",
        ],
      ],
      ask: [
        [
          1,
          "I now number my freezes. Questions?",
          ["Which number taught you the most?", "Seventeen. Thank you for asking."],
          ["How many so far?", "Forty-one. Next."],
          ["That's a lot of numbers.", "Yes. They're numbered."],
        ],
      ],
    },
    dot: {
      hi: [
        "{first}, love, you look frozen too. Sit.",
        { tue: "Three fixes, one freeze, nine pizzas." },
        { "c-coffee": "Coffee delivered. Hex said “ta”. Alarming." },
        { "c-breathe": "We breathed. I'm putting it on the rota." },
      ],
      chat: [
        "The nap room's full of people who “only rest”.",
        "The vault key lives in my biscuit tin. Lived.",
        { "c-dust": "Kit's dusted. Maybe that was the ghost." },
      ],
      talk: [
        [
          5,
          "They're all blaming each other's fix for the freeze.",
          "Hide the coffee till they stop.",
          "Feed them at one table.",
          "Ask each what they're afraid of.",
        ],
      ],
      ask: [
        [
          2,
          "Do you think Tape should be alone with that freeze?",
          ["Take the night shift in pairs.", "Pairs, with sandwiches."],
          ["Tape likes it.", "Likes. Hm."],
          ["It's just software.", "Say that at 3 a.m., love."],
        ],
      ],
    },
    factory: {
      hi: [
        "Factory speaking. Does it freeze? Asking formally.",
        { thu: "Factory speaking. We press today." },
        { "c-call": "You rang about a fault. Few do. Noted." },
        { "c-phone-them": "Thank you for telephoning, {first}. Filed." },
      ],
      chat: [
        "Ten thousand frozen cartridges stack badly.",
        "Box nine now asks: known faults?",
        { "c-burn": "A new master. Label it clearly." },
      ],
      talk: [
        [
          5,
          "Your master may freeze. When will you know?",
          "It's fine. Press.",
          "By noon tomorrow, in writing.",
          "What's your very latest hour?",
        ],
      ],
      ask: [
        [
          3,
          "Studios hang up when asked about faults. You?",
          ["I stay on and read you the list.", "Read slowly. I'm writing."],
          ["I'd call back.", "They all say that."],
          ["What faults?", "Box nine. Unticked."],
        ],
      ],
    },
    tape: {
      hi: [
        "{first}. It froze at night first. I saw.",
        { mon: "Test cartridge is here. It hums." },
        { "c-key": "That key opens the vault. You didn't get it from me." },
        { "c-teach": "You taught me the order. I wrote it on my arm." },
      ],
      chat: [
        "Something in the vault was compiled before we were.",
        "B flat again. Just before the freeze.",
        { "c-bus": "Bus patched. The server sighed." },
      ],
      talk: [
        [
          2,
          "The old disk in the vault says “do not run”. It's related.",
          "Run it anyway.",
          "Copy it and run the copy.",
          "Ask Vic what it is first.",
        ],
      ],
      ask: [
        [
          1,
          "Do you believe the cartridge is cursed?",
          ["I believe in a bug nobody has found.", "That's a curse with paperwork."],
          ["Maybe a little.", "A little is how it starts."],
          ["Obviously.", "Then I'm not staying late. I am."],
        ],
      ],
    },
  },
};
