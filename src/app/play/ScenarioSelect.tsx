import type { JSX } from "preact";
import { useEffect, useLayoutEffect, useState } from "preact/hooks";
import { Character, ObjectiveBar, PerkIcon, SocialBars, StatBar } from "../../game";
import { PERK_TIERS, type OfferedPerk } from "../../workweek";
import { isUnlocked, randomScenario, type BestScore, type WorldProgress } from "../worlds";
import {
  namedCard,
  type CharacterCard,
  type StartValues,
  type ScenarioCard,
} from "./scenario-cards";
import "./scenario-select.css";
import { CloseButton, holdPopover, InfoTip, off } from "../../ui";
import { scenarioCompletion } from "./completion";

/** The picker's choice for "Random scenario". */
export const RANDOM = "$random";

/**
 * The start popup (SCR-540, SCR-620): a small character picker above the scenario picker. Any character
 * goes with any scenario, and each can be left to chance. Below, the chosen scenario's details,
 * with the values the two start with together.
 */
export function ScenarioSelect(props: {
  readonly cards: readonly ScenarioCard[];
  readonly characters: readonly CharacterCard[];
  readonly progress: WorldProgress;
  /** The max PP of each scenario, for its Completion. */
  readonly maxPp?: ReadonlyMap<string, number>;
  /** The choice the popup opens with: a scenario id or {@link RANDOM}. */
  readonly initial: string;
  readonly onStart: (scenarioId: string, characterId: string) => void;
  /** The perks a scenario sells (SCR-1291); empty when it has none. */
  readonly perksOf?: (scenarioId: string) => readonly OfferedPerk[];
  /** A character was picked: their greeting is heard (SCR-1211). */
  readonly onHear?: (characterId: string) => void;
}): JSX.Element {
  const { cards, characters, progress } = props;
  const open = (c: ScenarioCard): boolean => isUnlocked(progress, c.requires);
  // Chance is offered only where there is more than one to pick from (SCR-1611).
  const openIds = cards.filter(open).map((c) => c.id);
  const anyScenario = openIds.length > 1;
  const anyCharacter = characters.length > 1;
  const { choice, setChoice, who, setWho } = usePick(props, openIds, anyScenario, anyCharacter);
  // The character already picked greets as the popup opens (SCR-1240).
  useEffect(() => {
    if (who !== RANDOM) props.onHear?.(who);
  }, []);
  const card = cards.find((c) => c.id === choice);
  const offered = props.perksOf?.(card?.id ?? cards[0]?.id ?? "") ?? [];
  const character = characters.find((a) => a.id === who);
  const locked = card !== undefined && !open(card);
  const start = (): void => {
    if (locked) return;
    const id = card?.id ?? randomScenario(openIds);
    const as = character?.id ?? randomScenario(characters.map((a) => a.id));
    if (id !== undefined && as !== undefined) props.onStart(id, as);
  };
  return (
    <div class="scenarios">
      <div class="scenarios__top">
        <Characters
          characters={characters}
          chosen={who}
          random={anyCharacter}
          onChoose={(id) => {
            setWho(id);
            props.onHear?.(id);
          }}
        />
        <Equipped offered={offered} progress={progress} />
      </div>
      <hr class="scenarios__divider" />
      <Scenarios
        cards={cards}
        choice={choice}
        open={open}
        random={anyScenario}
        onChoose={setChoice}
      />
      <section class="scenarios__detail" aria-live="polite" data-testid="scenario-detail">
        {card ? (
          <Detail
            card={namedCard(
              card,
              character ?? { name: "your character", firstName: "your character" },
            )}
            start={startFor(card, character, characters)}
            character={character}
            {...recordOf(props, card.id)}
            needs={locked ? cards.find((c) => c.id === card.requires)?.title : undefined}
          />
        ) : (
          <Unknown character={character} />
        )}
      </section>
      <div class="scenarios__actions">
        <button
          type="button"
          class="ui-button ui-button--go"
          {...off(locked && "Finish the scenario before it to unlock this one.")}
          onClick={start}
        >
          {locked ? "Locked" : startText(character)}
        </button>
      </div>
    </div>
  );
}

/** A scenario's best so far and its max PP. */
const recordOf = (props: Parameters<typeof ScenarioSelect>[0], id: string) => ({
  best: props.progress.best[id],
  max: props.maxPp?.get(id),
});

/** What is picked: as the popup opens, chance where there is a choice, else the only one. */
function usePick(
  props: Pick<Parameters<typeof ScenarioSelect>[0], "cards" | "characters" | "initial">,
  openIds: readonly string[],
  anyScenario: boolean,
  anyCharacter: boolean,
) {
  const [choice, setChoice] = useState(() =>
    props.initial === RANDOM && !anyScenario ? (openIds[0] ?? RANDOM) : props.initial,
  );
  // Random play opens with both left to chance.
  const [who, setWho] = useState(
    () =>
      props.cards.find((c) => c.id === props.initial)?.characterId ??
      (anyCharacter ? RANDOM : (props.characters[0]?.id ?? RANDOM)),
  );
  return { choice, setChoice, who, setWho };
}

/** The scenarios, and "Random scenario" if there is a choice; a locked one carries a lock (SCR-1511). */
function Scenarios(props: {
  readonly cards: readonly ScenarioCard[];
  readonly choice: string;
  readonly open: (card: ScenarioCard) => boolean;
  readonly random: boolean;
  readonly onChoose: (id: string) => void;
}): JSX.Element {
  const option = (id: string, name: string, sub: string): JSX.Element => (
    <label class="scenarios__option" key={id}>
      <input
        type="radio"
        name="scenario"
        value={id}
        checked={props.choice === id}
        onChange={() => {
          props.onChoose(id);
        }}
      />
      <span class="scenarios__name">{name}</span>
      {sub ? <span class="scenarios__sub">{sub}</span> : null}
    </label>
  );
  return (
    <fieldset class="scenarios__list">
      <legend class="visually-hidden">Scenario</legend>
      {props.cards.map((c) =>
        option(c.id, props.open(c) ? c.title : `🔒 ${c.title}`, c.difficulty ?? ""),
      )}
      {props.random ? option(RANDOM, "Random scenario", "Surprise me") : null}
    </fieldset>
  );
}

function startText(character: CharacterCard | undefined): string {
  return character ? `Start as ${character.name}` : "Start as a random character";
}

/**
 * The three equipped perks, one per tier, beside the characters (SCR-1400); a perk tells what it does
 * on pointing at it or pressing it. Equipping is in Customize. Nothing for a world without perks.
 */
function Equipped(props: {
  readonly offered: readonly OfferedPerk[];
  readonly progress: WorldProgress;
}): JSX.Element | null {
  const [open, setOpen] = useState<string>();
  if (props.offered.length === 0) return null;
  const on = new Set(props.progress.perks?.equipped);
  const worn = PERK_TIERS.map((tier) => ({
    tier,
    perk: props.offered.find((p) => p.tier === tier && on.has(p.id)),
  }));
  const shown = worn.find((w) => w.perk?.id === open)?.perk;
  return (
    <section class="scenarios__equipped" aria-label="Equipped perks">
      {worn.map(({ tier, perk }) =>
        perk ? (
          <button
            key={tier}
            type="button"
            class="scenarios__perk"
            data-perk={perk.id}
            aria-label={`${perk.name}: ${perk.text}`}
            aria-expanded={shown === perk}
            title={`${perk.name}: ${perk.text}`}
            onClick={() => {
              setOpen(shown === perk ? undefined : perk.id);
            }}
          >
            <PerkIcon icon={perk.icon} />
          </button>
        ) : (
          <span
            key={tier}
            class="scenarios__perk scenarios__perk--none"
            title={`No tier ${String(tier)} perk equipped. Use Customize.`}
          />
        ),
      )}
      {shown ? (
        <p class="scenarios__tip" role="status">
          <strong>{shown.name}</strong> {shown.text}
        </p>
      ) : null}
    </section>
  );
}

/** The small character picker. */
function Characters(props: {
  readonly characters: readonly CharacterCard[];
  readonly chosen: string;
  readonly random: boolean;
  readonly onChoose: (id: string) => void;
}): JSX.Element {
  const option = (id: string, name: string, picture: JSX.Element): JSX.Element => (
    <label class="scenarios__character" key={id}>
      <input
        type="radio"
        name="character"
        class="visually-hidden"
        value={id}
        checked={props.chosen === id}
        onClick={() => {
          props.onChoose(id);
        }}
      />
      {picture}
      <span>{name}</span>
    </label>
  );
  return (
    <div class="scenarios__characters">
      <fieldset>
        <legend class="visually-hidden">Character</legend>
        {props.characters.map((a) =>
          option(
            a.id,
            a.name,
            <Character look={a.look} size={44} label={`Character of ${a.name}`} />,
          ),
        )}
        {props.random
          ? option(
              RANDOM,
              "Random",
              <span class="scenarios__mystery scenarios__mystery--small" aria-hidden="true">
                ?
              </span>,
            )
          : null}
      </fieldset>
    </div>
  );
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

/** An ISO time as the date it was where the player is; undefined when it is not a time. */
function dateOf(iso: string): string | undefined {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? undefined : at.toLocaleDateString("en-CA");
}

/** The best PP and the scenario's Completion, with how it was reached behind an info button. */
function Best(props: {
  readonly best: BestScore | undefined;
  readonly max: number | undefined;
}): JSX.Element {
  const { best } = props;
  const done = scenarioCompletion(best, props.max);
  const share = done === undefined ? "" : ` · ${String(done)}%`;
  if (!best) return <p class="muted">Not played yet{share}</p>;
  // What an older save did not keep is left out.
  const lines = [
    ["Furthest day", WEEKDAYS[Math.min(best.day, WEEKDAYS.length) - 1]],
    ["Achieved", dateOf(best.at)],
    ["Character", best.character],
    ["Perks", best.perks?.join(", ")],
  ].flatMap(([label, value]) => (value ? [`${String(label)}: ${value}`] : []));
  return (
    <p class="scenarios__best" data-testid="scenario-best">
      <strong>
        {best.pp} PP{share}
      </strong>
      <InfoTip label="About your best PP" lines={lines} />
    </p>
  );
}

function Detail(props: {
  readonly card: ScenarioCard;
  /** The starting values of the chosen combination; undefined while they are not known. */
  readonly start: StartValues | undefined;
  readonly character: CharacterCard | undefined;
  readonly best: BestScore | undefined;
  readonly max: number | undefined;
  /** The title of the scenario still to be beaten, when this one is locked (SCR-1511). */
  readonly needs: string | undefined;
}): JSX.Element {
  const { card, best, needs } = props;
  return (
    <>
      <header>
        <div class="scenarios__title">
          <h3>{card.title}</h3>
          <About key={card.id} card={card} />
        </div>
        {needs === undefined ? null : (
          <p class="scenarios__locked">
            <strong>🔒 Locked.</strong> First finish {needs}, without auto play.
          </p>
        )}
        {card.difficulty ? (
          <p>
            Difficulty: <strong>{card.difficulty}</strong>
          </p>
        ) : null}
        {card.startsIn ? <p class="muted">Starts in {card.startsIn}</p> : null}
        <Best best={best} max={props.max} />
      </header>
      <Start values={props.start} />
      <Objectives
        key={card.id}
        days={card.days(props.character?.adjust)}
        unknownStart={props.start === undefined}
        carryOver={card.carryOver}
      />
    </>
  );
}

/**
 * What a run starts with, character included (only the totals are shown, SCR-620). A random character
 * has no known totals unless every character gives the same ones.
 */
function startFor(
  card: ScenarioCard,
  chosen: CharacterCard | undefined,
  characters: readonly CharacterCard[],
): StartValues | undefined {
  if (chosen) return card.start(chosen.adjust);
  const all = characters.map((a) => card.start(a.adjust));
  return new Set(all.map((v) => JSON.stringify(v))).size === 1 ? all[0] : undefined;
}

function Start(props: { readonly values: StartValues | undefined }) {
  if (!props.values)
    return (
      <>
        <h4>You start with</h4>
        <p>Depends on the character picked.</p>
      </>
    );
  const { reputation, social } = props.values;
  return (
    <div class="scenarios__start" data-testid="scenario-start">
      <h4>You start with</h4>
      {reputation ? <StatBar label="Reputation" {...reputation} /> : null}
      {reputation ? <p class="muted">The run fails below {String(reputation.minimum)}.</p> : null}
      <SocialBars values={social} variant="full" />
    </div>
  );
}

/**
 * Each day's goals, limits and bonus goals, one tab per day with the first day open (SCR-790);
 * nothing for a scenario without objectives.
 */
function Objectives(props: {
  readonly days: ReturnType<ScenarioCard["days"]>;
  /** The character is left to chance and the characters start differently. */
  readonly unknownStart: boolean;
  readonly carryOver: string | undefined;
}): JSX.Element | null {
  const [index, setIndex] = useState(0);
  const d = props.days[index] ?? props.days[0];
  if (!d) return null;
  return (
    <>
      <h4>Daily objectives</h4>
      <div class="scenarios__tabs" role="tablist" aria-label="Days">
        {props.days.map((day, i) => (
          <button
            key={day.day}
            type="button"
            role="tab"
            class="scenarios__tab"
            aria-label={day.day}
            aria-selected={day === d}
            onClick={() => {
              setIndex(i);
            }}
          >
            {day.day.slice(0, 3)}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={d.day}>
        <div class="scenarios__days">
          {d.pick ? <p class="muted">{d.pick}</p> : null}
          {[...d.goals, ...d.limits, ...d.bonus].map((g, i) => (
            <ObjectiveBar
              key={`${String(i)} ${g.text}`}
              meter={g.meter}
              ep={g.ep}
              unknown={props.unknownStart && g.meter.standing}
              beforeRun
            />
          ))}
        </div>
      </div>
      {props.carryOver ? <p class="muted">{props.carryOver}</p> : null}
    </>
  );
}

/**
 * The About button beside the scenario's name: its Background, Your goal and Who you are, in a
 * popup over the picker, which keeps what was picked (SCR-1955). Nothing when it says none of them.
 */
function About({ card }: { readonly card: ScenarioCard }): JSX.Element | null {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (!open) return undefined;
    return holdPopover(() => {
      setOpen(false);
    });
  }, [open]);
  if (!card.background && !card.goal && !card.role) return null;
  const close = (): void => {
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        class="ui-button"
        onClick={() => {
          setOpen(true);
        }}
      >
        About
      </button>
      {open ? (
        <div
          class="scenarios__scrim"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div class="scenarios__about" role="dialog" aria-label={`About ${card.title}`}>
            <div class="dialog-head">
              <h3>About</h3>
              <CloseButton onClose={close} autoFocus />
            </div>
            <Block heading="Background" text={card.background} />
            <Block heading="Your goal" text={card.goal} />
            <Block heading="Who you are" text={card.role} />
          </div>
        </div>
      ) : null}
    </>
  );
}

function Block(props: { readonly heading: string; readonly text: string | undefined }) {
  return props.text ? (
    <>
      <h4>{props.heading}</h4>
      <p>{props.text}</p>
    </>
  ) : null;
}

/**
 * The right side while Random scenario is chosen: nothing is given away. A chosen character is still
 * shown; "?" stands only for both left to chance.
 */
function Unknown(props: { readonly character: CharacterCard | undefined }): JSX.Element {
  const { character } = props;
  return (
    <header class="scenarios__who">
      {character ? (
        <Character look={character.look} size={112} label={`${character.name}, chosen character`} />
      ) : (
        <span class="scenarios__mystery" aria-hidden="true">
          ?
        </span>
      )}
      <div>
        <h3>Random scenario</h3>
        <p>One of the scenarios is picked when you start.</p>
      </div>
    </header>
  );
}
