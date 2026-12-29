## SCR-2510: A line can wait for finished tasks

Human feedback, 2026-12-29: stories should be more engaging without more text, with greetings, chat
and questions that refer to the world, its people and what the player has done. A dialogue bank line
gains an optional `after`: task ids that must all be finished before the line is said. Such lines,
with the day's `days` lines, come before the pool's plain ones. A line with both needs both. Every
pool keeps a line with neither, and an NPC greeting another NPC says only those. The content check
reports an `after` task that is not in the task bank. The dialogue bank stays version 1.
