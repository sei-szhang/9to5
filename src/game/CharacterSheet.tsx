import { PerkTree } from "./PerkTree";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { colorName, hairName, resolveLook, skinName, type PersonLookInput } from "../core";
import {
  awardTotals,
  signed,
  offeredPerks,
  type OfferedPerk,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  type WorkWeekRun,
} from "../workweek";
import { AppWindow } from "./AppWindow";
import { Character } from "./Character";
import { playerMood } from "./mood";
import { InteractionLog } from "./InteractionLog";
import { CollectiblesTab, InventoryTab, type PlaceOf } from "./InventoryTab";
import { scorecardRows, type RunStats } from "./run-stats";
import { SocialBars } from "./SocialBars";
import { StatBar } from "./StatBar";

/** Who the player is (a scenario's identity). */
export interface PlayerCard {
  readonly name: string;
  readonly title: string;
  readonly person: PersonLookInput | undefined;
}

/** The player when the world names nobody, as in a Blueprint test (SCR-871). */
export const ANONYMOUS_PLAYER: PlayerCard = {
  name: "You",
  title: "World Tester",
  person: undefined,
};

const titleCase = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

/** "Blue long shirt". */
function garment(color: string, piece: string): string {
  const name = piece === "t-shirt" ? "T-shirt" : piece.replace("-", " ");
  return `${colorName(color)} ${name}`;
}

/**
 * Attribute lines of a look in words: "Height: Tall", "Top: Blue long shirt". The face is left
 * out, as the character picture shows it.
 */
export function lookLines(person: PersonLookInput | undefined): [string, string][] {
  const l = resolveLook(person);
  return [
    ["Height", titleCase(l.height)],
    ["Size", titleCase(l.size)],
    ["Skin", skinName(l.skinColor)],
    ["Top", garment(l.clothingColor, l.top)],
    ["Bottom", l.top === "dress" ? "Dress" : garment(l.bottomColor, l.bottom)],
    ["Hair", l.hair ? hairName(l.hairColor) : "None"],
  ];
}

/**
 * The character sheet (round-3 item 22): tabs Identity (attributes, EP, PP, Reputation, social
 * capital), Inventory (SCR-340), Collectibles (SCR-1191, only where the world has some),
 * Encounters and Stats (scorecard so far, AI usage); the Task Help Request cooldown sits top right.
 */
export function CharacterSheet(props: {
  readonly player: PlayerCard;
  readonly run: WorkWeekRun | undefined;
  readonly stats: RunStats;
  /** The image bank's pictures by id. */
  readonly images: ReadonlyMap<string, string> | undefined;
  /** Names a floor and room, for the inventory log. */
  readonly placeOf: PlaceOf;
  readonly onClose: () => void;
}): JSX.Element {
  const { player, run, stats } = props;
  const [tab, setTab] = useState<SheetTab>("identity");
  const collects = (run?.collections().length ?? 0) > 0;
  const perks = treePerks(run);
  const tabs = SHEET_TABS.filter(
    (t) => (t.id !== "collectibles" || collects) && (t.id !== "perks" || perks.length > 0),
  );
  return (
    <AppWindow title="Me" label="Character sheet" class="charsheet" onClose={props.onClose}>
      <div class="ww-panel__body charsheet__body">
        <header class="charsheet__head">
          <Character
            look={player.person}
            mood={playerMood(run)}
            size={72}
            label={`Character of ${player.name}`}
          />
          <div class="charsheet__who">
            <h2 data-testid="sheet-name">{player.name}</h2>
            {player.title ? <p class="play__dialog-sub charsheet__title">{player.title}</p> : null}
          </div>
          <RunHelp run={run} />
        </header>
        <div class="charsheet__tabs" role="tablist" aria-label="Character sheet sections">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              class="charsheet__tab"
              aria-selected={tab === t.id}
              data-tab={t.id}
              onClick={() => {
                setTab(t.id);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab === "identity" ? <IdentityTab player={player} run={run} /> : null}
        {tab === "stats" ? <StatsTable stats={stats} run={run} /> : null}
        {tab === "inventory" ? (
          <InventoryTab run={run} images={props.images} placeOf={props.placeOf} />
        ) : null}
        {tab === "collectibles" ? <CollectiblesTab run={run} images={props.images} /> : null}
        {tab === "npc" ? <InteractionLog log={stats.interactionLog()} /> : null}
        {tab === "perks" ? (
          <PerkTree perks={perks} owned={new Set(run?.scenarioRules.perks)} />
        ) : null}
      </div>
    </AppWindow>
  );
}

/** The run's help charges, or one ready one without a run. */
function RunHelp({ run }: { readonly run: WorkWeekRun | undefined }): JSX.Element | null {
  if (run?.challenge) return null;
  return (
    <HelpCooldown
      charges={run?.helpCharges ?? 1}
      recharge={run?.help.recharge ?? []}
      totalMin={run?.helpCooldownMinutes ?? HELP_BAR_MINUTES}
    />
  );
}

/** The perks of the world's tree; none without a run or with perks off (SCR-1291). */
function treePerks(run: WorkWeekRun | undefined): readonly OfferedPerk[] {
  const config = run?.files.perks;
  // A world may also give everyone every perk without selling any: they show as enabled.
  return config && (config.enabled || config.all === "enabled") ? offeredPerks(config) : [];
}

/** The Identity tab: person attributes, EP, PP, the Reputation bar and social capital. */
function IdentityTab(props: {
  readonly player: PlayerCard;
  readonly run: WorkWeekRun | undefined;
}): JSX.Element {
  const { player, run } = props;
  const rep = run?.files.rules.reputation;
  return (
    <>
      <dl class="charsheet__attrs" aria-label="Person attributes">
        {lookLines(player.person).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {run && rep ? (
        <section class="charsheet__bars" aria-label="Reputation">
          <p class="charsheet__pts">
            <span>
              EP <strong data-testid="sheet-ep">{String(run.ep)}</strong>
            </span>
            <span>
              PP <strong data-testid="sheet-pp">{String(run.pp)}</strong>
            </span>
          </p>
          <StatBar
            label="Reputation"
            value={run.reputation}
            min={rep.min}
            max={rep.max}
            minimum={run.minReputation}
          />
          <p class="muted">The run fails below {String(run.minReputation)}.</p>
          <div class="charsheet__social" data-testid="sheet-social">
            <h3>Social capital</h3>
            <SocialBars values={run.social} variant="full" />
            <SocialAwards run={run} />
          </div>
        </section>
      ) : null}
    </>
  );
}

/**
 * Social capital gained from each NPC (SCR-791): one row each, every award of the run added
 * up, the most recently talked to first, with each row's total (SCR-1560). Nothing before the first.
 */
export function SocialAwards(props: { readonly run: WorkWeekRun }): JSX.Element | null {
  const { run } = props;
  const rows = awardTotals(run.socialAwards);
  if (rows.length === 0) return null;
  return (
    <table class="social-awards" data-testid="social-awards">
      <thead>
        <tr>
          <th scope="col">Who</th>
          {SOCIAL_AXES.map((a) => (
            <th
              key={a}
              scope="col"
              class="num"
              style={{ borderBottomColor: SOCIAL_AXIS_INFO[a].color }}
            >
              {SOCIAL_AXIS_INFO[a].label}
            </th>
          ))}
          <th scope="col" class="num">
            Total
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((w) => (
          <tr key={w.npcId}>
            <td>{run.view(w.npcId)?.name ?? w.npcId}</td>
            {SOCIAL_AXES.map((a) => (
              <td key={a} class="num">
                {signed(w.scores[a])}
              </td>
            ))}
            <td class="num">
              <strong>{signed(SOCIAL_AXES.reduce((sum, a) => sum + w.scores[a], 0))}</strong>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type SheetTab = "identity" | "stats" | "inventory" | "collectibles" | "npc" | "perks";
const SHEET_TABS: readonly { id: SheetTab; label: string }[] = [
  { id: "identity", label: "Identity" },
  { id: "perks", label: "Perks" },
  { id: "inventory", label: "Inventory" },
  { id: "collectibles", label: "Collectibles" },
  { id: "npc", label: "Encounters" },
  { id: "stats", label: "Stats" },
];

/** Bar length, in game minutes, when there is no run (the 2-hour default). */
const HELP_BAR_MINUTES = 120;

/**
 * Task Help Request cooldown, top right: one bar for each help the player can hold, shaded by the
 * share of its cooldown still left (empty = ready). A bar spans the scenario's cooldown (1 to 8 h).
 */
export function HelpCooldown(props: {
  readonly charges: number;
  /** Minutes until each used charge is back, the next one first. */
  readonly recharge: readonly number[];
  readonly totalMin: number;
}): JSX.Element {
  const ready = props.charges - props.recharge.length;
  const waits = [...Array.from({ length: ready }, () => 0), ...props.recharge];
  return (
    <div
      class="helpcd"
      data-testid="help-status"
      data-remaining={String(ready > 0 ? 0 : (props.recharge[0] ?? 0))}
    >
      <span class="helpcd__label">Task Help Request</span>
      {waits.map((wait, i) => (
        <div key={i} class="helpcd__charge">
          <div
            class="helpcd__bar"
            role="meter"
            aria-label="Task Help Request cooldown"
            aria-valuemin={0}
            aria-valuemax={props.totalMin}
            aria-valuenow={Math.min(wait, props.totalMin)}
          >
            <div
              class="helpcd__shade"
              style={{ width: `${String(Math.round(Math.min(1, wait / props.totalMin) * 100))}%` }}
            />
          </div>
          <span class="helpcd__text">
            {wait <= 0 ? "Ready" : `${String(Math.ceil(wait))} min left`}
          </span>
        </div>
      ))}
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
