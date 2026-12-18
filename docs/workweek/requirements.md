# MVP requirements and delivery phases

## Goal

Play a Monday–Friday office run in an authored building and maximize Performance Points (PP) before Friday at 17:00. Experience Points (EP) reward task participation. Work comes through Inbox, coworkers, and later scheduled meetings. Walking, deadlines and physical needs compete with task opportunities.

## Work Week subphase 1.1 — Prove the interactions

| ID | Requirement and acceptance |
|---|---|
| WW1.1-01 | From the existing Play entry point, open **Work Week Demo** with the supplied synthetic floorplan, setup and fixed furnishing layout. Start at an eligible authored computer. Verify references and reachability across the fixture, including both starting offices. Exercise only the interactions listed for 1.1. Plan-only Free Play still loads. |
| WW1.1-02 | Open Inbox and AI Chat from the starting computer. Inbox shows Monday's 09:00 message and task offers. The timed 11:30 message arrives once and raises a notification. AI Chat uses the existing configured endpoint when enabled and cannot affect game results. |
| WW1.1-03 | Accept the talk task, walk to Devon and confirm the handoff. Starting a social conversation with Devon is a separate action from turning in a talk task. |
| WW1.1-04 | Answer a five-choice question. Play two Sudoku tasks using different bank entries through the same module. Exercise solved, submitted unsuccessful, and abandoned outcomes across attempts. Score UI and reward accounting arrive in Work Week 1.2. |
| WW1.1-05 | Exercise ambient, conversation and task-offer badges. Read an ambient line, submit a work response with a follow-up, and accept a task from a coworker. Companion text identifies personality independently of color. |
| WW1.1-06 | Use stable instance IDs and plan coordinates for furnishings and people. Apply the example floor and wall finishes through the independent building finishes file. The fixture uses a placed plant as a decorator. |

## Work Week subphase 1.2 — Score and finish a week

| ID | Requirement and acceptance |
|---|---|
| WW1.2-01 | Use one seeded starting office all week. End days at 17:00 and the run on Friday. Show daily and final PP, EP balance and task outcomes. Restore a start-of-day checkpoint with identical resolved content and prior state. |
| WW1.2-02 | Show exact EP, PP range, difficulty and deadline before accepting. Submit success and failure, expire unaccepted and active offers, and abandon an activity without duplicate rewards. Cover negative PP with a scoring test and exercise a carryover task. Add the notebook fetch task. |
| WW1.2-03 | Implement Sustenance and Relief, thresholds, overnight carryover and small recovery, and a zero-Relief incident. Test both a full 120-minute incident and a late-day incident capped at 17:00. |
| WW1.2-04 | Start Reputation at the midpoint, award conversation EP and signed Reputation changes once, and exercise both high and low gates. A coworker has at most one authored nonambient offer per day. Answered prompts stay retired for the rest of the run. |
| WW1.2-05 | Draw bank entries by category, personality or game type. Preserve choices across reopening/reload and keep the layout fixed. Same inputs and seed produce the same authored set. Different seeds can vary eligible draws. |
| WW1.2-06 | In trivia and Sudoku, open **Chat** or **Ask for help** through the configured local LLM. Chat sends the player message. Ask for help automatically attaches hidden current-item context. Count each displayed reply once across the workstation and task modes. Keep the clock paused, preserve grading, and allow offline play. |

## Work Week subphase 1.3 — Calendar and scheduled meetings

| ID | Requirement and acceptance |
|---|---|
| WW1.3-01 | Resolve a week's meetings from authored candidates, respecting daily counts, overlap and the 16:30 latest ending time. Show the chosen meetings in Calendar. An invitation appears only for the chosen occurrence it references. |
| WW1.3-02 | Join in person from the start until strictly before the earlier of start + 15 minutes or end. Test on-time, late, missed and exact-cutoff arrivals. A miss has no penalty. |
| WW1.3-03 | Reuse task activities and score an ordered series of related tasks. Freeze the clock while the player completes them. Apply the late PP ceiling and fast-forward to the scheduled end, decay needs and leave the player at the room entrance, subject to a resulting Relief incident. |
| WW1.3-04 | Verify that fast-forward delivers due email, expires offers, triggers at most one Relief incident per depletion episode, and never advances past 17:00. |

## Work Week subphase 1.4 — Optional renderer follow-up

Implement opt-in procedural exterior windows as a separately scoped renderer increment. Follow [Procedural exterior windows](../07-world-rendering-camera.md#procedural-exterior-windows-work-week-14) for placement and visual behavior. Use only the supplied synthetic fixture for developer verification. This is independent of gameplay 1.2 and 1.3.

## Deferred

Skill purchases, advanced quest chains, NPC movement and relationships, automated furnishing, a visual furnishing editor, puzzle implementations beyond Work Week 1.1 Sudoku, LLM grading, coding challenges, legacy presentations and training, metaprogression and mid-day save/resume. Exact authored window positions and customized window colors are deferred.
