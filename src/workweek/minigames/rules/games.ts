/** Each game's rules: how a solution is made and scored. */
import type { MinigameType, Levels, Answers, Placement } from "../types";
import {
  INBOX_HELPED,
  sumChoices,
  tilesSolved,
  solveSlide,
  slide,
  typoIndices,
  TYPO_MISSES,
} from "./puzzles";
import { key, same, MISS_COST } from "./shared";
import { cableSize, solveCables, goodCables } from "./cables";
import { staplerTargets, solveStapler, staplerPresses } from "./stapler";
import { memoryPairs } from "./memory";
import { solveCoffee, coffeeSpill, SPILL_MOST } from "./coffee";
import { solveCalendar, blockFits } from "./calendar";

// --- The registry --------------------------------------------------------------------------

/** What the rest of the game needs to know about one minigame. */
export interface GameRules<T extends MinigameType> {
  readonly label: string;
  /** What the player does, shown above the game. */
  readonly instruction: string;
  /** What Help does, for its confirm dialog. */
  readonly helpEffect: string;
  /** Why a level cannot be played, or undefined when it can. */
  readonly check: (level: Levels[T]) => string | undefined;
  /** A winning answer (without help). */
  readonly solve: (level: Levels[T]) => Answers[T];
  /** How well an answer did, 0 to 1. */
  readonly score: (level: Levels[T], answer: Answers[T], helped: boolean) => number;
  /** For a game with tries to waste: the share of the score its misses leave. */
  readonly care?: (level: Levels[T], answer: Answers[T], helped: boolean) => number;
}

/** The rules of every minigame besides Sudoku. */
export const GAMES: { readonly [T in MinigameType]: GameRules<T> } = {
  "inbox-sort": {
    label: "Inbox Sort",
    instruction: "File each email as Urgent or Later.",
    helpEffect: `Files the next ${String(INBOX_HELPED)} emails for you.`,
    check: () => undefined,
    solve: (l) => l.emails.map((e) => e.urgent),
    score: (l, a) => l.emails.filter((e, i) => a[i] === e.urgent).length / l.emails.length,
  },
  "cable-connect": {
    label: "Cable Connect",
    instruction: "Join matching ports. No crossing.",
    helpEffect: "Lays all the cables but one.",
    check: (l) => {
      const ends = l.pairs.flat();
      if (new Set(ends.map(key)).size !== ends.length) return "Two ports share a cell.";
      const cells = [...ends, ...(l.walls ?? [])];
      if (cells.some((c) => c.some((v) => v >= cableSize(l))))
        return "A port or wall is off the grid.";
      if (l.walls?.some((w) => ends.some((e) => same(e, w)))) return "A wall covers a port.";
      return solveCables(l) ? undefined : "The cables cannot be laid without crossing.";
    },
    solve: (l) => solveCables(l) ?? [],
    score: (l, a) => goodCables(l, a) / l.pairs.length,
  },
  "stapler-timing": {
    label: "Stapler Timing",
    instruction: "Staple when the marker is in the green.",
    helpEffect: "Makes the green zone much wider.",
    check: (l) => {
      const { hits, presses } = staplerTargets(l);
      if (hits > presses) return "More hits are needed than there are presses.";
      if (l.zoneWidth / 2 + (l.zoneSwing ?? 0) > 0.5) return "The zone leaves the bar.";
      return solveStapler(l).length === hits ? undefined : "There is not enough time to hit.";
    },
    solve: (l) => solveStapler(l),
    score: (l, a, helped) => {
      const { hits } = staplerTargets(l);
      const good = staplerPresses(l, helped, a).filter((p) => p.hit).length;
      return Math.min(hits, good) / hits;
    },
    care: (l, a, helped) => {
      const misses = staplerPresses(l, helped, a).filter((p) => !p.hit).length;
      return Math.max(0, 1 - misses * MISS_COST);
    },
  },
  "spreadsheet-sum": {
    label: "Spreadsheet Sum",
    instruction: "Pick the cells that add up to the target.",
    helpEffect: "Greys out the wrong cells.",
    check: (l) =>
      l.rounds.every((r) => sumChoices(r, l.pick).length === 1)
        ? undefined
        : "Each round needs exactly one choice of cells that adds up to its target.",
    solve: (l) => l.rounds.map((r) => sumChoices(r, l.pick)[0] ?? []),
    score: (l, a) =>
      l.rounds.filter((r, i) => {
        const chosen = [...(a[i] ?? [])].sort((x, y) => x - y).join();
        return sumChoices(r, l.pick).some((c) => c.join() === chosen);
      }).length / l.rounds.length,
  },
  "meeting-memory": {
    label: "Meeting Memory",
    instruction: "Match the pairs of faces.",
    helpEffect: "Shows every card for 2 seconds.",
    check: () => undefined,
    solve: (l) => memoryPairs(l),
    score: (l, a) => Math.max(0, Math.min(memoryPairs(l), a)) / memoryPairs(l),
  },
  "copier-jam": {
    label: "Copier Jam",
    instruction: "Slide the sheets into order, 1 to 8.",
    helpEffect: "Makes all but the last two moves.",
    check: (l) => {
      if ([...l.tiles].sort().join("") !== "012345678")
        return "The tiles must be 0 to 8, once each.";
      if (tilesSolved(l.tiles)) return "The puzzle is already solved.";
      return solveSlide(l.tiles) ? undefined : "This arrangement cannot be solved.";
    },
    solve: (l) => solveSlide(l.tiles) ?? [],
    score: (l, a) => (tilesSolved(a.reduce((t, at) => slide(t, at), [...l.tiles])) ? 1 : 0),
  },
  "coffee-run": {
    label: "Coffee Run",
    instruction: "Dodge the boxes. One spill ends it.",
    helpEffect: "Clears all but one obstacle.",
    check: (l) => {
      const wide = l.obstacles.some((o) => typeof o !== "number" && new Set(o).size !== 2);
      if (wide) return "A wide obstacle blocks two different lanes.";
      return solveCoffee(l) ? undefined : "The obstacles come too fast to be dodged.";
    },
    solve: (l) => solveCoffee(l) ?? [],
    // The first spill ends the walk: the score is the share of it survived.
    score: (l, a, helped) => {
      const spill = coffeeSpill(l, a, helped);
      return spill ? Math.min(SPILL_MOST, spill.at / l.seconds) : 1;
    },
  },
  "spot-the-typo": {
    label: "Spot the Typo",
    instruction: "Mark every typo, then Submit.",
    helpEffect: "Highlights all the typos but one.",
    check: (l) =>
      typoIndices(l).length === l.typos.length && new Set(l.typos).size === l.typos.length
        ? undefined
        : "Each typo must be one word that appears exactly once in the memo.",
    solve: (l) => typoIndices(l),
    score: (l, a) => {
      const typos = typoIndices(l);
      let misses = 0;
      let found = 0;
      for (const i of new Set(a)) {
        if (misses >= TYPO_MISSES) break;
        if (typos.includes(i)) found += 1;
        else misses += 1;
      }
      return found / typos.length;
    },
  },
  "calendar-tetris": {
    label: "Calendar Tetris",
    instruction: "Fit every meeting into the day.",
    helpEffect: "Places all but one meeting.",
    check: (l) => (solveCalendar(l) ? undefined : "The meetings cannot all fit."),
    solve: (l) => solveCalendar(l) ?? [],
    score: (l, a) => {
      const placed: Placement[] = [];
      for (const p of a)
        if (!placed.some((q) => q.block === p.block) && blockFits(l, placed, p)) placed.push(p);
      return placed.length === l.blocks.length ? 1 : 0;
    },
  },
};
