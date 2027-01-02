// Networking with coworkers (SCR-2670), by story world folder and person: what the person asks of
// each social capital (a positive number is "at least", a negative one "at most") and what they say
// when networked. The kit writes it into each world's people bank. Topple & Co. has no builder, so
// after changing its part run: node tools/add-network.mjs topple-and-co

const who = (line, needs) => ({
  needs: Object.entries(needs).map(([axis, n]) => ({ axis, [n < 0 ? "max" : "min"]: n })),
  line,
});

export const NETWORK = {
  "bitmap-basement": {
    vic: who(
      "You push back and you close. Take my direct line. If Square Dragon ships, your name goes on the loading screen's good side.",
      { power: 26 },
    ),
    nova: who(
      "You're loud in the right key. I keep a channel for people I can hum at: you're on it now.",
      { vibe: 13, power: 11 },
    ),
    hex: who(
      "You count correctly. I have one joke per week and a list of who gets it. You are now number three.",
      { skill: 27 },
    ),
    lumen: who(
      "You see the grid and you don't flinch. Here, my palette file. Nobody gets the palette file.",
      { skill: 14, power: -8 },
    ),
    parity: who(
      "Step one, you're competent. Step two, you follow the steps. Step three: you're in my contacts.",
      { skill: 13, rules: 12 },
    ),
    dot: who(
      "You're easy to feed and easier to like. Your name's on a pink card by the phone now, love.",
      { vibe: 24 },
    ),
    factory: who(
      "Form filled, every box. Including box nine. I have added you to the rolodex, under the correct letter.",
      { rules: 26 },
    ),
    tape: who("Oh. Hi. Nobody asks for my number. It works best after midnight, if that's okay.", {
      vibe: 4,
    }),
  },
  capeside: {
    meridian: who(
      "A fellow professional who knows how a briefing goes! My signal watch, second channel. Flattering angles only.",
      { power: 13, rules: 13 },
    ),
    fizz: who(
      "You actually read the manual! Astonishing. You're on the prototype list. Wear goggles when I call.",
      { skill: 28 },
    ),
    pip: who(
      "You're cool and you like people? Sidekicks have a group chat. You're in. Don't tell Meridian.",
      { vibe: 13, power: 11 },
    ),
    nan: who(
      "Your receipts add up and so do you. Here is my extension. Calls are not billable. Yet.",
      { skill: 13, rules: 12 },
    ),
    gust: who("You keep up. Barely. Saved you as a contact in zero point two seconds. Bye.", {
      power: 27,
    }),
    marigold: who(
      "Oh, I already wrote your birthday down! Now give me your number and I'll bring cake to it.",
      { vibe: 24 },
    ),
    stone: who(
      "Badge visible. Hours kept. Doors closed. You may have the number to the security desk. The real one.",
      { rules: 25 },
    ),
    mothwing: who(
      "You're kind about it when you follow the rules. That's rare. Come for tea; I'll tell you about the old days.",
      { vibe: 12, rules: 13 },
    ),
  },
  "harbor-gazette": {
    ida: who(
      "You hold your ground and you file on time. My home number. Use it if the press catches fire.",
      { power: 13, rules: 12 },
    ),
    osei: who(
      "A good question, well dated. I have started a card on you in the archive. It is a compliment.",
      { skill: 27 },
    ),
    vance: who(
      "Now that's a closer! Lunch, my treat, every second Friday. I'll bring the client, you bring the nerve.",
      { power: 26 },
    ),
    mina: who(
      "Two sources confirm you are careful. I will be your third. Here is how to reach me.",
      { skill: 13, rules: 13 },
    ),
    joe: who(
      "You don't hold my press and you don't argue with my clock. Ring the night bell twice. I'll answer.",
      { rules: 25 },
    ),
    lil: who(
      "You're one of my regulars now, pet. Whatever I hear at the stand, you'll hear second.",
      { vibe: 24 },
    ),
    harlan: who(
      "Capable, and not shy of it. I keep a short list of people I owe a favor. Welcome to it.",
      { skill: 12, power: 13 },
    ),
    widow: who(
      "You passed. No, I will not say what the test was. Write to me; I answer the ones who are clever and kind.",
      { skill: 13, vibe: 12 },
    ),
  },
  "little-museum": {
    amsel: who(
      "You follow procedure as though you enjoy it. I have accessioned your telephone number. Item one.",
      { rules: 25 },
    ),
    bruno: who(
      "You know when to leave the glue alone. Come by the bench on Sundays. There is tea, away from the solvents.",
      { skill: 26 },
    ),
    celeste: who(
      "You sparkle AND you ask for the donation. We're doing galas together. I've already typed you in.",
      { vibe: 13, power: 11 },
    ),
    dov: who(
      "You're good company for a night shift. Here's my number. I tell the ghost stories after ten.",
      { vibe: 24 },
    ),
    eira: who(
      "Competent and compliant. I have filed you under Contacts, Reliable. It is a very thin folder.",
      { skill: 13, rules: 13 },
    ),
    fitch: who("You decide and you don't dither. Got a loud job? Call me. I'll bring the saw.", {
      power: 27,
    }),
    gilly: who(
      "You want my number? Brilliant! I'll send you the fish fact of the week. Every week.",
      { vibe: 4 },
    ),
  },
  "millwheel-bakery": {
    mabel: who(
      "You read the margins and you were polite about my handwriting. Here's where I keep the other recipe book.",
      { skill: 13, vibe: 13 },
    ),
    osric: who(
      "A good question. Several, in fact. When the wind is right, come up and hear the sails. I'll send word.",
      { skill: 26 },
    ),
    pim: who(
      "You don't wait to be told. Whistle twice and I'll swing by. Nine minutes, eight if brave.",
      { power: 25 },
    ),
    hettie: who(
      "Well, you're family now. Your name's on the slate, and nobody on it ever goes hungry.",
      { vibe: 24 },
    ),
    barnaby: who(
      "You logged the temperature. Unasked. Hmph. Knock at the oven door any morning you like.",
      { rules: 25 },
    ),
    lark: who(
      "You think big and you say so. Let's enter the spring fair together. I've saved your number already.",
      { vibe: 13, power: 13 },
    ),
    fennel: who(
      "The goose likes you, so that settles it. Leave a note in the hollow stump. We'll find you.",
      { rules: -4 },
    ),
  },
  "skyport-nine": {
    ora: who(
      "You keep your head and the schedule. Tower frequency two. Use it sparingly. Good work.",
      { power: 13, rules: 13 },
    ),
    zip: who(
      "You call it and you go. Love that. Text me, half sentences fine, I'll get it. Mostly.",
      { power: 27 },
    ),
    lumi: who(
      "You remembered I hadn't eaten. Nobody does. There's always a seat and a small cup for you.",
      { vibe: 25 },
    ),
    gearhart: who(
      "You asked about torque before you touched anything. Good. The hangar phone. Let it ring.",
      { skill: 28 },
    ),
    sable: who(
      "Sharp, and not afraid to use it. You're in the ledger now, darling. On the good page.",
      { skill: 13, power: 12 },
    ),
    tally: who(
      "Section four, subsection two: trusted colleagues may have my direct line. You qualify. It matches.",
      { skill: 12, rules: 13 },
    ),
    bo: who("HEY, you're one of ours! Nickname pending. Crew chat, right now, no take-backs.", {
      vibe: 14,
      power: 13,
    }),
    yarrow: who("You'll do. I give my gate-side number to one person a decade. Don't waste it.", {
      rules: 4,
    }),
    vesper: who(
      "You waited your turn and you kept to the line. I would be delighted to keep in touch. In order.",
      { rules: 25 },
    ),
  },
  "two-names": {
    larkin: who(
      "You walk in like you own half the door. I like it. Dinner with the big-idea people: you're invited.",
      { vibe: 13, power: 13 },
    ),
    juniper: who(
      "You noticed who was eating alone. That's my whole test. Here's my number; bring an appetite.",
      { vibe: 24 },
    ),
    pascal: who("You make decisions. Out loud. Put me in your phone under 'yes or no'.", {
      power: 26,
    }),
    odunsi: who(
      "You write things down and you keep to them. My card. The old one, from before the merger.",
      { rules: 26 },
    ),
    ren: who(
      "I checked your sums twice and your manners once. Both hold. You may message me after hours.",
      { skill: 13, rules: 12 },
    ),
    sade: who("Your measurements are honest. Glue night is Thursday. Bring a steady hand.", {
      skill: 27,
    }),
    ambrose: who(
      "You keep the peace and the stationery order. I have survived two mergers on people like you. Stay close.",
      { vibe: 12, rules: 12 },
    ),
    kit: who(
      "You listened to the whole story, and you understood the building in it. Visit me. I have more.",
      { skill: 13, vibe: 12 },
    ),
  },
  "topple-and-co": {
    nell: who(
      "You've got a kind pair of shoes. Here's my home number, and the door code for when you forget your badge.",
      { vibe: 22 },
    ),
    bea: who(
      "You're easy to have around. Standing invitation: cake, my kitchen table, any Sunday.",
      { vibe: 26 },
    ),
    otto: who(
      "You are gentle with the machine and honest about the deadline. My bench is open to you.",
      { skill: 27 },
    ),
    gus: who(
      "You keep good time. There is one spare hook on my board, and it has your name on it now.",
      { rules: 22 },
    ),
    ines: who(
      "Finally, someone with an OPINION. I'm sending you every beak before anyone else sees it.",
      { power: 27 },
    ),
    marcus: who(
      "You don't back down. Love it. You're coming to the trade show. I already told the papers.",
      { power: 23 },
    ),
    dot: who(
      "I took your picture. It is not blurry. I have written your number on the back of it.",
      { rules: -14 },
    ),
    hana: who("You asked what broke and why, not who. Come and drop things with me on Fridays.", {
      skill: 23,
    }),
    winifred: who(
      "You look at the feet, don't you? I thought so. Call on me, dear. The kettle remembers.",
      { rules: 26 },
    ),
    felix: who("A person who knows what they're doing. Rare as a two cent spring. Do write.", {
      skill: -14,
    }),
    sol: who(
      "You're quick and you let me lead. Hop in the van anytime. I'll save you the seat without boxes.",
      { power: -14 },
    ),
    rosa: who(
      "You'd answer every letter too, wouldn't you? Here, my number. I answer every one of those as well.",
      { vibe: -14 },
    ),
  },
};

/** `people` of a world with their part of {@link NETWORK}; every one of them needs an entry. */
export function withNetwork(folder, people) {
  const table = NETWORK[folder];
  if (!table) return people;
  return people.map((p) => {
    if (!table[p.id]) throw new Error(`${folder}: tools/worlds/network.mjs has no "${p.id}"`);
    return { ...p, network: table[p.id] };
  });
}
