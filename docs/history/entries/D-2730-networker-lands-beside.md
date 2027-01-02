## D-2730: Networker's teleport lands beside the person, not on them

The teleport aimed at the person's approach point, which for a walker, and for anyone without a
stored one, is where they stand: the player landed inside them and did not turn to them. It now
picks the spot a walk up to them would end at, on their floor (SCR-1750 already says "beside").
Found by the session tests added for the refactoring's R9.
