import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import { PuzzlePreview } from "../../game";
import { isMinigameType, rulesOf, type PeopleBank } from "../../workweek";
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
  const [picked, setPicked] = useState<string | undefined>();
  const verdict = useMemo(() => validateFile(name, text ?? "", "9to5-puzzle-bank"), [name, text]);
  const people = useMemo(() => peopleOf(props.texts), [props.texts]);
  if (!verdict.ok) return <Verdict verdict={verdict} />;
  const bank = JSON.parse(text ?? "") as { gameType: string; puzzles: readonly Puzzle[] };
  const level = bank.puzzles.find((p) => p.id === picked) ?? bank.puzzles[0];
  if (!level) return <p class="muted">This bank has no puzzles.</p>;
  const problem = unwinnable(bank.gameType, level);
  return (
    <div class="scn-pane">
      <label class="scn-scnr__field mg-preview__pick">
        <span>Puzzle</span>
        <select
          value={level.id}
          onChange={(e) => {
            setPicked(e.currentTarget.value);
          }}
        >
          {bank.puzzles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.difficulty ? `${p.id} (${p.difficulty})` : p.id}
            </option>
          ))}
        </select>
      </label>
      {problem !== undefined ? <p class="scn-detail__missing">{problem}</p> : null}
      <PuzzlePreview
        key={`${bank.gameType}:${JSON.stringify(level)}`}
        gameType={bank.gameType}
        level={level}
        people={people}
      />
    </div>
  );
}
