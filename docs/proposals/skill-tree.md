# Proposal: a skill tree bought with EP

Status: **proposed, backlog**. Design only; nothing here is implemented.

## Goal

EP is banked per scenario and has nothing to buy. Skills give it a use and give a reason to play a
scenario again: you cannot take everything into one run, and different skills open different routes.

This replaces the daily skill offer and four branches in [doc 09 §12](../09-phase2-gameplay-design.md)
and the `Skill` shape in [doc 13 §12](../13-content-packs.md) for Work Week scenarios.

## Rules

1. **Buy** with EP from the scenario's bank, in the scenario's ⚙ → **Skills** tab. A bought skill
   stays owned for that scenario, for all its variants.
2. **Equip** before a run. A scenario gives a number of **skill slots** (default 3). Owning more
   skills than slots is the point: each run picks a loadout. It cannot change during the run.
3. **Dependencies.** A skill may need other skills bought first. They need not be equipped, so a
   deep skill never costs two slots.
4. **Mastery gates** (optional, per scenario). A skill can also need a feat in this scenario, such as
   finishing Friday, a best PP, or opening every lock. This rewards good replays, not only repeated
   ones.
5. **Refunds** are free between runs, so trying a skill is never a mistake that sticks.
6. **Scores stay honest.** Best PP records the loadout it was set with, and the lobby shows it.
7. **Reset EP** also removes the scenario's bought skills.

The bank already counts a day of a variant only when you beat your earlier best for it. Spending
does not reopen that: earning more means playing better, or playing another variant.

## The tree

Four themes, three tiers. Default costs: tier 1 = 10 EP, tier 2 = 20, tier 3 = 35. A scenario can
override them. For scale, the tasks in Full Scenario Test add up to about 50 EP.

Source: **H** = the human's idea, **N** = new.

### Movement

| Skill           | Tier | Needs      | Effect                                                                       | Source |
| --------------- | ---- | ---------- | ---------------------------------------------------------------------------- | ------ |
| Brisk walk      | 1    |            | Move 20% faster                                                              | H      |
| Hold the door   | 1    |            | Doors you open stay open for the rest of the day                             | H      |
| Go there        | 2    | Brisk walk | The People directory gets a **Go there** button that walks you to a coworker | H      |
| Second teleport | 2    | Brisk walk | A meeting's **Teleport** works twice                                         | N      |
| Elevator pro    | 3    | Go there   | Jump from the map to any floor you have visited and may enter                | N      |

### Knowledge

| Skill            | Tier | Needs        | Effect                                                   | Source |
| ---------------- | ---- | ------------ | -------------------------------------------------------- | ------ |
| Floor memory     | 1    |              | Every floor's map is drawn from the start                | N      |
| Glass walls      | 1    |              | See what is inside rooms you have not opened             | H      |
| Office radar     | 2    | Floor memory | Coworkers show live on the full map                      | N      |
| Early word       | 2    | Floor memory | People shows from 9:00 what each coworker offers today   | N      |
| Keyholder gossip | 3    | Office radar | A locked door's popup says which task or answer opens it | N      |

### Focus (tasks)

| Skill           | Tier | Needs          | Effect                                                       | Source |
| --------------- | ---- | -------------- | ------------------------------------------------------------ | ------ |
| Quick recharge  | 1    |                | Task Help Request is ready again in half the time            | H      |
| Grace period    | 1    |                | Task deadlines move 2 game hours later, within the same day  | N      |
| Better hints    | 2    | Quick recharge | Help removes more wrong answers and fills more Sudoku cells  | N      |
| Redo            | 2    | Grace period   | Once a day, retry a submitted task; the better result counts | N      |
| Two in the tank | 3    | Better hints   | Hold two Help charges                                        | N      |

### People

| Skill            | Tier | Needs            | Effect                                                              | Source |
| ---------------- | ---- | ---------------- | ------------------------------------------------------------------- | ------ |
| Projecting voice | 1    |                  | Chat reaches farther, including through an open door                | H      |
| First impression | 1    |                  | Start each run with Reputation 60                                   | N      |
| Direct message   | 2    | Projecting voice | Chat with any coworker from the People directory                    | H      |
| Thick skin       | 2    | First impression | Reputation losses are halved                                        | N      |
| Fashionably late | 2    | First impression | Join a meeting up to 25 minutes after it starts (normally 15)       | N      |
| Wave over        | 3    | Direct message   | Once a day, ask a coworker to walk to you                           | N      |
| Networker        | 3    | Thick skin       | Each coworker counts four times for social capital instead of three | N      |

### Ideas held back

- **Longer day** (the clock runs slower in real time). It overlaps the Work week length setting.
- **Remote desktop** (Inbox from anywhere). It may remove too much of the walking.
- **Snack drawer** and **iron bladder** (slower needs). Needs are not in the game yet.
- **EP boosters.** A skill that earns more of its own currency unbalances costs.

## Data, at proposal level

Effects are a fixed list the engine knows. A bank can rename, price and arrange them, and cannot
define new behavior. That keeps skill files safe for an AI to write.

The game ships a **built-in skill bank** with the skills above. A scenario picks from it, and may add
its own entries in `lib/skill-bank.json` (format `9to5-skill-bank` v1):

```json
{
  "format": "9to5-skill-bank",
  "version": 1,
  "skills": [
    {
      "id": "sk-brisk-walk",
      "name": "Brisk walk",
      "description": "Move 20% faster.",
      "theme": "movement",
      "tier": 1,
      "costEp": 10,
      "requires": [],
      "effect": { "type": "moveSpeed", "multiplier": 1.2 }
    }
  ]
}
```

The scenario's own tree is `cfg/skills.json` (format `9to5-skills` v1):

```json
{
  "format": "9to5-skills",
  "version": 1,
  "slots": 3,
  "skills": [
    { "id": "sk-brisk-walk" },
    { "id": "sk-go-there", "costEp": 15 },
    { "id": "sk-glass-walls", "gate": { "type": "weekFinished" } }
  ]
}
```

A scenario without `cfg/skills.json` offers no skills. Validation: ids exist, `requires` has no
cycles, every required skill is in the scenario's list, and costs are positive. A scenario must be
finishable with no skills, so the softlock check ignores them.

Scenario progress (`.progress.json`) gains the owned skill ids and the last loadout. `ep` becomes a
balance that buying lowers; the per-day record behind it does not change.

## Building it, in slices

1. Bank, scenario config, buying and equipping, with Brisk walk, Quick recharge and First
   impression. These only change a number.
2. Knowledge skills and Go there (map, People directory and room visibility).
3. The rest, one effect at a time. Direct message and Wave over need the most new behavior.

Each slice gets an end-to-end test per effect, an SCR entry, and manual and Help updates.

## Open questions for the human

Each has the answer this proposal assumes.

1. Should skills be owned per scenario (assumed), or once for all scenarios? Per scenario matches the
   EP bank.
2. Loadout slots (assumed), or permanent choices that exclude each other? Slots allow experiments.
3. Should runs with skills have their own best-PP board? Assumed not; the loadout is shown instead.
