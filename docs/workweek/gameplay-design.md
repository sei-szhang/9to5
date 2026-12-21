# Work Week gameplay design

## The loop

Start Monday at 09:00 beside the computer in one randomly selected eligible office. Use that office and computer every morning. Inbox offers initial work and receives new messages during the day. Some tasks require travel to coworkers, objects or meeting rooms. At 17:00 show a recap. After Friday show final PP and end the run. Starting in Work Week 1.2, completed tasks also earn Experience Points (EP).

Use the authored layout and named interactions in the selected setup. The starting computer is the first work source. Inbox remains useful throughout the week. The starting workstation offers Chat through the configured local endpoint. Work Week 1.2 adds Chat and Ask for help inside trivia and Sudoku through that same endpoint. Tasks and scoring remain playable offline.

## Clock and daily state

- Ordinary movement and waiting advance the clock. The example rate is six real minutes for a full 480-game-minute day of free roam.
- Menus, Inbox, dialogue, AI Chat, trivia, minigames and meeting activity UI freeze the office clock and normal needs decay. Actions that advance time explicitly, such as finishing a meeting or a Relief incident, are handled by game rules.
- A started activity can resolve from 16:59 while the clock is frozen. Resolve its outcomes before resuming time. A player cannot start an activity or accept an offer at its deadline or at 17:00. Nothing advances the clock past 17:00.
- Clock advances, including jumps, process scheduled mail and task deadlines crossed in chronological order. Events at the same timestamp use stable authored order within each type. Offer acceptance and progression require a deadline strictly after the current time. At 17:00 process due expirations and close the day once. Author no mail at 17:00.
- A Friday 17:00 recap is terminal for the run. Monday–Thursday recap confirms the next day. Advance to 09:00, respawn at the same starting workstation, apply overnight recovery and take the start-of-day checkpoint after morning events are resolved.
- Checkpoint restore resumes at the saved morning and discards actions after that checkpoint. Persist EP, PP, the run’s LLM-use count, active tasks and deadlines, resolved selections and random state, delivered and consumed IDs, needs, Reputation, office ID, and selected calendar. Show the player the checkpoint boundary. Full mid-day resume is deferred.

## Offers, tasks and scoring

An offer is a scheduled Inbox attachment or a coworker's authored daily task offer. It references a task definition and has an explicit weekday and deadline. Show title, objective, difficulty, exact EP, PP range and deadline before acceptance, through either source. An offer stays available until acceptance or expiration. A task can carry over if its authored deadline is on a later day. Reputation is checked when offering or accepting coworker work. An accepted task stays active if Reputation changes or the coworker starts offering other work.

An accepted task can move through active, completed (including a submitted unsuccessful result), abandoned or expired. Closing an activity panel leaves the task active. Reopening it in the same play session restores its selected question or puzzle, prior answers and current entries. Explicitly selecting **Abandon** ends the attempt without a reward. A morning checkpoint restore keeps the state from that checkpoint. Track terminal rewards once per attempt instance. Expiration, abandonment, declining and missing a meeting pay zero EP and PP and incur no penalty. A quiz can be delivered from Inbox, a coworker or a meeting.

| Activity | How it resolves | Base quality |
|---|---|---|
| Talk task | Reach the bound coworker and confirm the active objective. The player's daily social/offer slot is independent of task turn-in. | 1 on completion |
| Fetch task | Interact with the bound pickup, carry its task-owned item and turn it in to the bound coworker. Track pickup by task instance. | 1 on delivery |
| Trivia task | Submit one answer per question, with five choices and exactly one correct answer each. Show explanations after answers; award on completing the task. | Fraction correct |
| Sudoku task | Fill the 4×4 grid (2×2 boxes, 4–6 blanks, solvable in under 30 seconds) and submit; 6×6 boards are still supported. A valid completed grid solves the puzzle. A filled invalid grid is a submitted failure. | Fraction of puzzles solved |

Use the full fixed EP for every submitted task result, including wrong answers or a failed puzzle. Let base PP be the nearest integer to PP min plus quality times the difference between PP max and PP min, with exact half ties rounded toward the higher integer. PP may be negative. Skill purchases, difficulty multipliers and active-play time bonuses are deferred. Set rewards in the task bank. Completed conversation prompts have their own EP in the coworker setup and grant zero PP.

## Local LLM (Work Week 1.2)

- The starting workstation has **Chat**. In trivia and minigames, **Chat** sends the player’s message without automatically attaching task context. **Ask for help** sends a game-generated prompt with hidden current-item context. The reply is visible in either mode.
- For trivia help, attach the current question and visible choices and ask for a recommendation with a short rationale. For Sudoku help, attach the rules, fixed givens and current player entries and ask for one suggested next move with a reason. Keep answer keys, solved boards, floor-plan data and unrelated save data local.
- Keep the task panel, office clock and ordinary needs paused while awaiting a reply. Only replies displayed in the active activity or workstation count. Error, timeout, cancellation, invalid response or an ignored reply after leaving or changing items leaves the task playable and adds zero uses.
- Maintain one count per run, incremented once per displayed model reply across workstation Chat, in-task Chat and Ask for help. Include workstation replies from the current run and save the count with the morning checkpoint. Show the total in the Friday recap. Prompting does not spend points or change task grading. The player still makes the move or submits the answer.

Meeting trivia and Sudoku use the same help modes when introduced in Work Week 1.3. Meeting awards still commit at the end of the series.

## Needs and Reputation

- Sustenance and Relief are bounded 0–100. Start both full on Monday. Decay both per elapsed game hour. Carry both across days with a small authored increase, capped at 100. Ordinary paused UI does not decay them.
- Use water or food objects to raise Sustenance and lower Relief by configured amounts. Slow movement at or below the configured Sustenance thresholds. When multiple thresholds apply, use the lowest matching threshold. Restroom interaction refills Relief. MVP refills are immediate.
- At zero Relief trigger one incident per depletion episode. Charge configured time, nominally 120 game minutes, capped at 17:00. Teleport to the closest reachable restroom approach by path distance from the incident position. Effectively using the restroom restores Relief. Latch the incident at zero until Relief rises above zero, including overnight recovery. This prevents a loop while the player is at the fixture. If an incident reaches 17:00, settle the incident and end the day without further input. Late incidents cost fewer minutes and are a known balancing item.
- Reputation is one player-wide meter on 0–100, initialized to 50 Monday and carried across days. It changes on a work response, clamped to bounds. Both directions can unlock meaningful opportunities. Reputation does not decay like a physical need, and meetings do not change it.

## Coworkers and work dialogue

Build coworkers from a person definition plus an authored placement. Each placement has an ambient pool and one optional nonambient entry per weekday, either a work conversation or one task offer. Gate entries with an inclusive minimum, maximum or both. Missing, gated or consumed entries fall back to ambient. Use one icon and text label for the available interaction: speech bubble, work conversation or task offer. Keep personality color distinct from the availability badge and pair it with an accessible personality label. An active task objective can add its own prompt without using that day's slot.

For a conversation, draw an unanswered work prompt from the coworker's personality pool. Freeze the chosen prompt for that coworker/day once offered. Each answer is a plausible stance with a signed Reputation delta. Award EP, apply the delta, and select a line from the matching follow-up pool. Retire the prompt ID for the rest of the run once answered, even across coworkers of that personality. An abandoned prompt may be reopened that day. If another coworker consumed a previously resolved prompt, re-resolve that unused slot against the remaining pool once when next approached, or fall back to ambient when empty. Completing trivia offered by a coworker follows task rules.

## Meetings

Resolve the week's actual meetings at run start from per-day authored candidates and counts. Calendar and email invitations reference resolved occurrence IDs. A valid meeting ends by 16:30. Join in person from the authored start through the earlier of start plus 15 minutes or meeting end, exclusive. A missed meeting expires with no award or penalty.

A meeting opens a frozen activity screen and presents the template's tasks in order. These tasks are internal to the meeting and use its join rule. Show the meeting's aggregate EP and PP range and the ceiling at the current arrival. Record provisional results and commit meeting awards once after the series is submitted. Explicitly leaving an unsubmitted meeting abandons that attendance with no rewards. The clock position stays at arrival and that occurrence cannot be rejoined. Cooldowns and real-time puzzle limits are deferred.

Let **low** and **high** be the sums of the task PP minima and maxima. The on-time ceiling is **high**. For a late arrival, let **fraction** be scheduled minutes remaining divided by full scheduled duration. Set ceiling to **low + floor((high − low) × fraction)**. This caps the earned total at the ceiling, leaving scores at or below it untouched and leaving the minimum unchanged. EP is the sum of each submitted task's fixed EP and is unaffected by lateness.

Example: a 14:00–14:45 meeting has a total range of −5 to 20. Joining at 14:10 gives a ceiling of 14. An earned 8 stays 8, 17 becomes 14, and −5 stays −5. At 14:15 the meeting can no longer be joined.

After committing rewards, move to the authored room entrance and advance from arrival to the scheduled end, decaying needs. Process due email and deadlines during this advance. If Relief reaches zero during that advance, defer the incident until the scheduled meeting ends, then charge the clamped cleanup time and teleport to the restroom. Use the meeting entrance as the source point for nearest-restroom routing.
