## D-2360: Performance choices

- The lock-up was not reproduced. The log's "AudioContext is closed" lines are Chrome refusing
  `resume` calls still waiting when a run's sound closed, which means that run's sound never started;
  whether that and the lock-up share a cause is unknown.
- A ceiling is drawn for more than the player's own room, or open doors and glass would look into
  rooms with no roof.
- People are still drawn part by part; in the Challenge halls they are most of the draw calls.
- The notice needs 10 slow seconds and waits 10 minutes before coming again. A limit of 30 frames a
  second does not count as slow. Automated browsers are left out unless a test asks.
