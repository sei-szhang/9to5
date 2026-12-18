# 14 — Content Authoring Guide

> **Work Week MVP:** This guide covers the legacy content-pack format. Use the [current Work Week guide](workweek/authoring-guide.md) for the MVP.

How to write or generate a content pack (doc 13) that teaches something real and plays well.

## 1. Principles

1. **Facts come from sources.** Every challenge, training, rubric, talking point and fact-bearing dialogue cites `sourceRefs`. If a fact isn't in a source, it doesn't go in the pack. The in-game LLM never adds facts; it only grades and adds flavor (ADR-012).
2. **Teach through decisions.** Prefer "what would you do?" choices with consequences and an explanation over reading walls of text.
3. **Every learning moment ends with an explanation:** challenge `explanation`, quiz `explanation`, rubric feedback plus a `referenceAnswer`.
4. **Tradeoffs everywhere.** Each chain should contain at least one meaningful choice (EP vs PP, fast vs thorough, help a colleague vs your own task).
5. **Office-safe.** Fictional names, no real people or real incidents, no crude humor, neutral wording for needs. No confidential details: don't copy internal system names, hostnames, or anything marked sensitive into a pack.
6. **Building-agnostic.** Use room selectors (`roomType`, `bookable`, `marker`), never real room numbers.

## 2. Sizing a pack (for a 30-minute run)

| Content | Sample pack | Guidance |
|---|---|---|
| NPCs | 8 | 1 manager, 2 peers (quest givers), 1 trainer, 1 delayer, 1 mentor vendor, 1 vending machine, 1–2 lore (e.g., a director for the panel) |
| Quest chains | 15 (41 quests) | 1–4 steps each; more than a single run can complete (validator ratio 1.2–2.5) |
| Emails | 27 | 5 briefings, scheduled chain starters, consequence emails (`onArrive`), 10+ random quest emails |
| Challenges | 15 | 5 write, 5 predict, 5 bug (easy) |
| Rubrics | 6 | One per open-answer situation; each with strong, weak and injection calibration answers |
| Trainings | 4 | Deadlines spread Tue–Fri |
| Skills | 12 | 4 branches, 2 exclusive pairs |
| Talking points | 21 | Cover every agenda topic at least twice; mix choice and open questions |

## 3. Writing tips by element

- **Dialogue lines:** ≤ 280 characters; one idea per line; NPCs have a recognizable voice (manager = concise, mentor = Socratic, delayer = chatty).
- **Choices:** 2–3 options, each plausible; avoid one obviously "good" option unless teaching a rule. Put consequences in `effects`.
- **Open answers:** ask for something short and specific ("Write one clarifying question you'd ask"). The rubric must be gradable from 1–3 sentences.
- **Rubrics:** 2–4 criteria with concrete descriptions ("Names a specific missing requirement" rather than "Good question"). Add calibration answers: one strong (expected 4–5), one weak (1–2), and one injection attempt (expected 0–1).
- **Challenges:** easy, solvable in 2–4 real minutes; visible tests show the format; hidden tests cover edge cases (empty input, duplicates). The explanation states the concept, not just the answer.
- **Trainings:** the summary states the rule; quiz questions test application ("Which of these emails is phishing?"), not recall of trivia.
- **Talking points:** titles read like slide titles ("Why we fix flaky tests at the root"); strength 3 for hard-won items (end of a chain), 1 for easy ones.

## 4. Generating a pack from work documents

Use `prompts/content-generation-prompt.md` with an approved LLM, in the approved environment, when the documents are internal.

1. Collect the source documents (policies, handbooks, onboarding guides, engineering standards).
2. Give the LLM the generation prompt, the schema (doc 13), this guide, and the generic sample pack as an example.
3. Generate in parts if needed (NPCs + chains first, then challenges, then trainings) and merge.
4. Run the validator: `node tools/validate-content-pack.mjs my-pack.9to5pack.json`. Fix every error; review warnings.
5. Human review: check facts against the sources (the `sourceRefs` make this quick), tone, and difficulty.
6. Playtest one run with Presenter tools; adjust `balance` and rewards.
7. Keep internal packs out of the public repository if they contain internal information. The game loads packs from files (Settings → Content → Import).

## 5. Versioning

- Bump `version` for any change. Saves are bound to the pack ID + version.
- Keep IDs stable across versions where meaning is unchanged.
