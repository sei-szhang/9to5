import type { JSX } from "preact";
import { resolveLook, type PersonLookInput } from "../core";
import { Button } from "../ui";
import type { WorkWeekRun } from "../workweek";
import { Avatar } from "./Avatar";
import { InteractionLog } from "./InteractionLog";
import { scorecardRows, type RunStats } from "./run-stats";
import { StatBar } from "./StatBar";

/** Who the player is (a variant's identity). */
export interface PlayerCard {
  readonly name: string;
  readonly title: string;
  readonly person: PersonLookInput | undefined;
}

/** The player when the scenario names nobody. */
export const ANONYMOUS_PLAYER: PlayerCard = { name: "You", title: "", person: undefined };

/** Attribute lines of a look: "Height: tall" and so on. */
export function lookLines(person: PersonLookInput | undefined): [string, string][] {
  const l = resolveLook(person);
  return [
    ["Height", l.height],
    ["Size", l.size],
    ["Skin", l.skinColor],
    ["Clothing", l.clothingColor],
    ["Hair", l.hair ? `yes (${l.hairColor})` : "no"],
    ["Face", l.face],
  ];
}

/**
 * The character sheet (round-3 item 22): identity, person attributes, EP, PP, Reputation, the
 * scorecard stats so far, the AI usage count, help cooldown and the NPC interaction log.
 */
export function CharacterSheet(props: {
  readonly player: PlayerCard;
  readonly run: WorkWeekRun | undefined;
  readonly stats: RunStats;
  readonly onClose: () => void;
}): JSX.Element {
  const { player, run, stats } = props;
  const rep = run?.files.rules.reputation;
  return (
    <div class="play__scrim">
      <div
        class="play__dialog play__dialog--pause charsheet"
        role="dialog"
        aria-modal="true"
        aria-label="Character sheet"
      >
        <header class="charsheet__head">
          <Avatar look={player.person} size={72} label={`Avatar of ${player.name}`} />
          <div>
            <h2 data-testid="sheet-name">{player.name}</h2>
            {player.title ? <p class="play__dialog-sub charsheet__title">{player.title}</p> : null}
          </div>
        </header>
        <dl class="charsheet__attrs" aria-label="Person attributes">
          {lookLines(player.person).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {run && rep ? (
          <section class="charsheet__bars" aria-label="Progress">
            <p class="charsheet__pts">
              <span>
                EP <strong data-testid="sheet-ep">{String(run.ep)}</strong>
              </span>
              <span>
                PP <strong data-testid="sheet-pp">{String(run.pp)}</strong>
              </span>
            </p>
            <StatBar label="Reputation" value={run.reputation} min={rep.min} max={rep.max} />
          </section>
        ) : null}
        <StatsTable stats={stats} run={run} />
        <section aria-label="Help">
          <h3>Help</h3>
          {/* Placeholder until the help cooldown ships (round-3 item 33). */}
          <p class="muted" data-testid="help-status">
            Ready. Cooldown status shows here once help costs time.
          </p>
        </section>
        <InteractionLog log={stats.interactionLog()} />
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onClose} autoFocus>
            Close <kbd>Esc</kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The scorecard rows as one total each, (including the AI messages used). */
function StatsTable(props: {
  readonly stats: RunStats;
  readonly run: WorkWeekRun | undefined;
}): JSX.Element {
  const rows = scorecardRows(props.stats, props.stats.day, props.run);
  return (
    <section aria-label="Stats">
      <h3>Stats so far</h3>
      <table class="scorecard__table charsheet__stats">
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} data-stat={r.id}>
              <th scope="row">{r.label}</th>
              <td>
                {r.total === undefined ? "–" : `${String(r.total)}${r.unit ? ` ${r.unit}` : ""}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
