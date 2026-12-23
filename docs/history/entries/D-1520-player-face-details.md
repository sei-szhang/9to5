## D-1520: Details of the player's face

- Date: 2026-12-23
- Question: Details of SCR-1470 (the player's face).
- Decision: (1) Coworkers share the `person` object, so the avatar schema is that object without `face` rather than removing it for everyone. (2) A buffer of 2 points in a hundred at each border. (3) The very sad and very happy faces add drops or sparkles beside the head, since the face itself is small from the default camera.
- Reason: The smallest change that reads at the portrait's size and keeps coworkers as authored.
