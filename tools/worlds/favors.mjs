// Everyone's favor (SCR-2250), by world and person: the task's title, what is carried and what is asked.
// The kit picks where it lies: the farthest item from the person behind no lock.

export const FAVORS = {
  "two-names": {
    larkin: [
      "Larkin's Swatch Book",
      "Swatch book",
      "Larkin left the swatch book behind again. Bring it over.",
    ],
    juniper: [
      "Juniper's Soft Pencils",
      "Box of soft pencils",
      "Juniper only draws with these. Fetch the box.",
    ],
    pascal: [
      "Pascal's Site Notes",
      "Site notes",
      "Pascal needs the site notes in hand, not from memory.",
    ],
    odunsi: [
      "Odunsi's Ledger Copy",
      "Ledger copy",
      "Odunsi likes a paper copy of the ledger. Bring one.",
    ],
    ren: [
      "Ren's Load Tables",
      "Load tables",
      "Ren wants the load tables checked. Carry them over.",
    ],
    sade: [
      "Sade's Model Glue",
      "Model glue",
      "The model will not hold itself together. Bring Sade the glue.",
    ],
    ambrose: [
      "Ambrose's Supply List",
      "Supply list",
      "Ambrose is counting supplies and lost the list.",
    ],
    kit: [
      "Wynn's Old Drawings",
      "Roll of old drawings",
      "Wynn wants to see how it was done last time. Fetch the roll.",
    ],
  },
  "bitmap-basement": {
    vic: [
      "Vic's Pitch Folder",
      "Pitch folder",
      "Vic has a call to prepare for. Bring the pitch folder.",
    ],
    nova: [
      "Nova's Tape Reel",
      "Tape reel",
      "Nova's next tune is on a reel somewhere else. Fetch it.",
    ],
    hex: ["Hex's Printout", "Code printout", "Hex debugs on paper. Bring the printout."],
    lumen: ["Lumen's Color Chart", "Color chart", "Lumen cannot pick a blue without the chart."],
    parity: [
      "Parity's Bug Cards",
      "Stack of bug cards",
      "Parity wants every old bug card on the desk.",
    ],
    dot: ["Daisy's Stamp Box", "Stamp box", "Daisy Wheel needs the stamps before the post goes."],
    factory: [
      "A Part for The Factory",
      "Phone part",
      "The voice on the phone wants a part brought to the line.",
    ],
    tape: ["Tape's Snack Run", "Snack tin", "The night intern is running on empty. Bring the tin."],
  },
  capeside: {
    meridian: [
      "Captain's Briefing Folder",
      "Briefing folder",
      "Captain Meridian cannot brief without it.",
    ],
    fizz: [
      "Dr. Fizz's Spare Coil",
      "Spare coil",
      "A gadget is one coil short. Fetch it for Dr. Fizz.",
    ],
    pip: ["Tuck's Utility Belt", "Utility belt", "Tuck left the belt again. Bring it back."],
    nan: ["Nan's Receipts", "Box of receipts", "Nan cannot close the books without these."],
    gust: [
      "The Gust's Spare Boots",
      "Spare boots",
      "The Gust wears out a pair a day. Fetch the spare.",
    ],
    marigold: [
      "Marigold's Visitor Book",
      "Visitor book",
      "Marigold wants the old visitor book at the desk.",
    ],
    stone: ["Stone's Key Log", "Key log", "Stone checks every key. Bring the log."],
    mothwing: ["Mothwing's Scrapbook", "Scrapbook", "A retired hero would like the old clippings."],
  },
  "harbor-gazette": {
    ida: [
      "Ida's Marked Proofs",
      "Marked proofs",
      "The editor wants the marked proofs on her desk.",
    ],
    osei: [
      "Osei's Clipping Box",
      "Clipping box",
      "The archivist needs a box of clippings brought back.",
    ],
    vance: [
      "Vance's Rate Cards",
      "Rate cards",
      "Vance has an advertiser waiting. Fetch the rate cards.",
    ],
    mina: [
      "Mina's Source Notes",
      "Source notes",
      "Mina will not pass a line without the source notes.",
    ],
    joe: ["Joe's Ink Tin", "Ink tin", "The press is running low. Carry Joe the ink."],
    lil: ["Lil's Late Bundle", "Late bundle", "Lil's stand is out of papers. Bring a bundle."],
    harlan: [
      "Harlan's Account Book",
      "Account book",
      "The publisher wants the account book. Do not open it.",
    ],
    widow: [
      "The Widow's Envelope",
      "Sealed envelope",
      "She will talk again once the envelope is with her.",
    ],
  },
  "little-museum": {
    amsel: [
      "The Director's Index Cards",
      "Index cards",
      "Dr. Amsel wants the old index cards brought in.",
    ],
    bruno: [
      "Bruno's Soft Brushes",
      "Soft brushes",
      "Bruno cannot dust a fossil with anything else.",
    ],
    celeste: [
      "Celeste's Donor List",
      "Donor list",
      "Celeste has calls to make. Fetch the donor list.",
    ],
    dov: [
      "Dov's Flashlight Batteries",
      "Batteries",
      "The night rounds need light. Bring Dov batteries.",
    ],
    eira: ["Eira's Loan Forms", "Loan forms", "Nothing moves without a form. Fetch them for Eira."],
    fitch: [
      "Fitch's Wood Clamps",
      "Wood clamps",
      "A case is coming apart. Bring Fitch the clamps.",
    ],
    gilly: ["Gilly's Tour Cards", "Tour cards", "Gilly forgot the tour cards. A group is due."],
  },
  "millwheel-bakery": {
    mabel: [
      "Mabel's Starter Jar",
      "Starter jar",
      "Mabel's sourdough starter needs to come to her.",
    ],
    osric: ["Osric's Grain Sample", "Grain sample", "The miller wants to taste the last delivery."],
    pim: ["Pim's Delivery Satchel", "Delivery satchel", "Pim cannot ride without the satchel."],
    hettie: [
      "Hettie's Paper Bags",
      "Bundle of bags",
      "The counter is out of bags. Bring Hettie more.",
    ],
    barnaby: [
      "Barnaby's Oven Cloths",
      "Oven cloths",
      "No cloths, no bread. Fetch them for Barnaby.",
    ],
    lark: ["Lark's Piping Tips", "Piping tips", "Lark has a cake half done. Bring the tips."],
    fennel: [
      "Fennel's Foraging Basket",
      "Foraging basket",
      "Fennel is off to the hedges. Bring the basket.",
    ],
  },
  "skyport-nine": {
    ora: [
      "Chief Ora's Flight Strips",
      "Flight strips",
      "The tower chief wants the day's strips in hand.",
    ],
    zip: ["Zip's Flight Goggles", "Flight goggles", "Zip will not take off without them."],
    lumi: [
      "Lumi's Lounge Cushions",
      "Cushion bundle",
      "Guests are waiting. Bring Lumi the cushions.",
    ],
    gearhart: ["Gearhart's Torque Wrench", "Torque wrench", "The mechanic needs the good wrench."],
    sable: ["Sable's Parcel", "Plain parcel", "Sable wants a parcel moved. No questions."],
    tally: ["Tally's Stamped Forms", "Stamped forms", "Compliance is incomplete without them."],
    bo: ["Bo's Tag Printer Roll", "Printer roll", "The belt is piling up with untagged bags."],
    yarrow: [
      "Mrs. Yarrow's Reading Glasses",
      "Reading glasses",
      "She left them somewhere in the port. Again.",
    ],
    vesper: ["Vesper's Gate Stamp", "Gate stamp", "No stamp, no boarding. Fetch it for Vesper."],
  },
};

// The second favor of those who stand for a color a scenario asks to be low (SCR-2340): the same
// errand, done in a way that costs that color.
export const FAVORS_LOW = {
  "bitmap-basement": {
    vic: [
      "Hand Vic an Empty Folder",
      "Empty folder",
      "No pitch from you. Bring Vic the folder and let Vic fill it.",
    ],
    nova: [
      "Return Nova's Headphones",
      "Headphones",
      "Set them down, say the tune is Nova's call and go.",
    ],
    lumen: [
      "Lend Lumen the Deciding Vote",
      "Voting token",
      "Carry the token to Lumen. You will take whatever Lumen picks.",
    ],
  },
  "little-museum": {
    celeste: [
      "Carry Celeste's Clipboard",
      "Clipboard",
      "Celeste runs the floor today. You hold what you are handed.",
    ],
    fitch: [
      "Take Fitch the Spare Apron",
      "Spare apron",
      "Put it on the hook and ask Fitch how it is done here.",
    ],
  },
  "millwheel-bakery": {
    pim: [
      "Fetch Pim's Spoon",
      "Wooden spoon",
      "Pim is in charge of the bowl. You are in charge of fetching.",
    ],
    lark: [
      "Take Lark the Order Slip",
      "Order slip",
      "Let Lark choose which cake goes first. Just deliver the slip.",
    ],
  },
  capeside: {
    fizz: [
      "Fetch the Wrong Coil",
      "Wrong coil",
      "Play the new hand: bring Dr. Fizz the coil nobody would pick, and ask what it is for.",
    ],
    nan: [
      "Lose Count for Nan",
      "Uncounted receipts",
      "Carry Nan's receipts over unsorted and admit you have no idea what they add up to.",
    ],
  },
  "two-names": {
    larkin: [
      "Fetch Larkin's Coffee",
      "Cup of coffee",
      "No ideas of your own today. Larkin talks, you fetch the coffee.",
    ],
    pascal: [
      "Carry Pascal's Bag",
      "Pascal's bag",
      "Pascal leads and you follow. Pick up the bag and bring it along.",
    ],
  },
  "skyport-nine": {
    lumi: [
      "Drop Off and Walk Away",
      "Unsigned note",
      "Leave the note with Lumi. No hello, no chat, nothing to overhear.",
    ],
    bo: [
      "Return Bo's Nickname Badge",
      "Nickname badge",
      "Hand back the badge Bo made you, and say you would rather not.",
    ],
  },
  "harbor-gazette": {
    ida: [
      "Slip Ida the Spiked Story",
      "Spiked story",
      "It was marked not to run. Ida should see it anyway.",
    ],
    mina: [
      "Borrow the Sealed File",
      "Sealed file",
      "Mina needs the file, and the sign-out sheet can wait.",
    ],
    joe: [
      "Sneak Joe the Unpassed Plate",
      "Unpassed plate",
      "Nobody has signed it off. Joe will set it if it reaches him.",
    ],
  },
};
