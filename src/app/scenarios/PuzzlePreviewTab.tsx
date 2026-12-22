import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import { PuzzlePreview } from "../../game";
import { gameLabel, isMinigameType, rulesOf, SHARED_BANKS, type PeopleBank } from "../../workweek";
import { validateFile } from "./validate-file";
import { Verdict } from "./Verdict";

interface Puzzle {
  readonly id: string;
  readonly difficulty?: string;
}

/** The coworkers of the scenario's people bank, or none when there is no readable one. */
function peopleOf(texts: ReadonlyMap<string, string>): PeopleBank["people"] {
  for (const text of texts.values()) {
    if (!text.includes('"9to5-people-bank"')) continue;
    try {
      const doc = JSON.parse(text) as { format?: unknown; people?: unknown };
      if (doc.format === "9to5-people-bank" && Array.isArray(doc.people))
        return (doc.people as PeopleBank["people"]).filter((p) => typeof p.person === "object");
    } catch {
      // A bank being typed is not JSON yet: preview without faces.
    }
  }
  return [];
}

/** Why a level cannot be won, for games that can tell. */
function unwinnable(gameType: string, level: Puzzle): string | undefined {
  return isMinigameType(gameType) ? rulesOf(gameType).check(level as never) : undefined;
}

/** Picks a difficulty and a level of one game, and plays it. */
function LevelPlayer(props: {
  readonly gameType: string;
  readonly levels: readonly Puzzle[];
  readonly people: PeopleBank["people"];
}): JSX.Element {
  const [tier, setTier] = useState("");
  const [picked, setPicked] = useState<string | undefined>();
  const inTier = props.levels.filter((p) => tier === "" || p.difficulty === tier);
  const shown = inTier.length > 0 ? inTier : props.levels;
  const level = shown.find((p) => p.id === picked) ?? shown[0];
  if (!level) return <p class="muted">This bank has no puzzles.</p>;
  const problem = unwinnable(props.gameType, level);
  return (
    <>
      <label class="scn-scnr__field mg-preview__pick">
        <span>Difficulty</span>
        <select
          value={tier}
          onChange={(e) => {
            setTier(e.currentTarget.value);
          }}
        >
          <option value="">All</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </label>
      <label class="scn-scnr__field mg-preview__pick">
        <span>Level</span>
        <select
          value={level.id}
          onChange={(e) => {
            setPicked(e.currentTarget.value);
          }}
        >
          {shown.map((p) => (
            <option key={p.id} value={p.id}>
              {p.difficulty ? `${p.id} (${p.difficulty})` : p.id}
            </option>
          ))}
        </select>
      </label>
      {problem !== undefined ? <p class="scn-detail__missing">{problem}</p> : null}
      <PuzzlePreview
        key={`${props.gameType}:${JSON.stringify(level)}`}
        gameType={props.gameType}
        level={level}
        people={props.people}
      />
    </>
  );
}

/**
 * The Preview tab of a puzzle bank (SCR-651): pick a puzzle and play it. It plays the text in the
 * editor, saved or not, and shows what to fix when that text does not match the bank's schema.
 */
export function PuzzlePreviewTab(props: {
  readonly name: string;
  readonly text: string | undefined;
  readonly texts: ReadonlyMap<string, string>;
}): JSX.Element {
  const { name, text } = props;
  const verdict = useMemo(() => validateFile(name, text ?? "", "9to5-puzzle-bank"), [name, text]);
  const people = useMemo(() => peopleOf(props.texts), [props.texts]);
  if (!verdict.ok) return <Verdict verdict={verdict} />;
  const bank = JSON.parse(text ?? "") as { gameType: string; puzzles: readonly Puzzle[] };
  return (
    <div class="scn-pane">
      <LevelPlayer gameType={bank.gameType} levels={bank.puzzles} people={people} />
    </div>
  );
}

/** The levels built into the game (SCR-760): any scenario's tasks can draw from them. */
export function SharedLevelsTab(props: {
  readonly texts: ReadonlyMap<string, string>;
}): JSX.Element {
  const [game, setGame] = useState(SHARED_BANKS[0]?.gameType ?? "");
  const people = useMemo(() => peopleOf(props.texts), [props.texts]);
  const bank = SHARED_BANKS.find((b) => b.gameType === game);
  return (
    <div class="scn-pane">
      <p class="muted">
        Every scenario has 10 easy, 10 medium and 10 hard levels of each game. A minigame task only
        names the game and the difficulty.
      </p>
      <label class="scn-scnr__field mg-preview__pick">
        <span>Game</span>
        <select
          value={game}
          onChange={(e) => {
            setGame(e.currentTarget.value);
          }}
        >
          {SHARED_BANKS.map((b) => (
            <option key={b.gameType} value={b.gameType}>
              {gameLabel(b.gameType)}
            </option>
          ))}
        </select>
      </label>
      <LevelPlayer key={game} gameType={game} levels={bank?.puzzles ?? []} people={people} />
    </div>
  );
}
