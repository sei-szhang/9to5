import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Avatar, SocialBars, StatBar } from "../../game";
import { randomVariant, type BestScore, type ScenarioProgress } from "../scenarios";
import { namedCard, type AvatarCard, type StartValues, type VariantCard } from "./variant-cards";
import "./variant-select.css";

/** The picker's choice for "Random variant". */
export const RANDOM = "$random";

/**
 * The start popup (SCR-540, SCR-620): a small avatar picker above the variant picker. Any avatar
 * goes with any variant, and each can be left to chance. Below, the chosen variant's details,
 * with the values the two start with together.
 */
export function VariantSelect(props: {
  readonly cards: readonly VariantCard[];
  readonly avatars: readonly AvatarCard[];
  readonly progress: ScenarioProgress;
  /** The choice the popup opens with: a variant id or {@link RANDOM}. */
  readonly initial: string;
  readonly onStart: (variantId: string, avatarId: string) => void;
}): JSX.Element {
  const { cards, avatars, progress } = props;
  const [choice, setChoice] = useState(props.initial);
  // Just Play opens with both left to chance.
  const [who, setWho] = useState(
    () => cards.find((c) => c.id === props.initial)?.avatarId ?? RANDOM,
  );
  const card = cards.find((c) => c.id === choice);
  const avatar = avatars.find((a) => a.id === who);
  const start = (): void => {
    const id = card?.id ?? randomVariant(cards.map((c) => c.id));
    const as = avatar?.id ?? randomVariant(avatars.map((a) => a.id));
    if (id !== undefined && as !== undefined) props.onStart(id, as);
  };
  const option = (id: string, name: string, sub: string): JSX.Element => (
    <label class="variants__option" key={id}>
      <input
        type="radio"
        name="variant"
        value={id}
        checked={choice === id}
        onChange={() => {
          setChoice(id);
        }}
      />
      <span class="variants__name">{name}</span>
      {sub ? <span class="variants__sub">{sub}</span> : null}
    </label>
  );
  return (
    <div class="variants">
      <Avatars avatars={avatars} chosen={who} onChoose={setWho} />
      <hr class="variants__divider" />
      <fieldset class="variants__list">
        <legend class="visually-hidden">Variant</legend>
        {cards.map((c) => option(c.id, c.title, c.difficulty ?? ""))}
        {option(RANDOM, "Random variant", "Surprise me")}
      </fieldset>
      <section class="variants__detail" aria-live="polite" data-testid="variant-detail">
        {card ? (
          <Detail
            card={namedCard(card, avatar ?? { name: "your avatar", firstName: "your avatar" })}
            start={startFor(card, avatar, avatars)}
            best={progress.best[card.id]}
          />
        ) : (
          <Unknown />
        )}
      </section>
      <div class="variants__actions">
        <button type="button" class="ui-button ui-button--primary" onClick={start}>
          {avatar ? `Start as ${avatar.name}` : "Start as a random avatar"}
        </button>
      </div>
    </div>
  );
}

/** The small avatar picker. */
function Avatars(props: {
  readonly avatars: readonly AvatarCard[];
  readonly chosen: string;
  readonly onChoose: (id: string) => void;
}): JSX.Element {
  const option = (id: string, name: string, picture: JSX.Element): JSX.Element => (
    <label class="variants__avatar" key={id}>
      <input
        type="radio"
        name="avatar"
        class="visually-hidden"
        value={id}
        checked={props.chosen === id}
        onChange={() => {
          props.onChoose(id);
        }}
      />
      {picture}
      <span>{name}</span>
    </label>
  );
  return (
    <div class="variants__avatars">
      <fieldset>
        <legend class="visually-hidden">Avatar</legend>
        {props.avatars.map((a) =>
          option(a.id, a.name, <Avatar look={a.look} size={44} label={`Avatar of ${a.name}`} />),
        )}
        {option(
          RANDOM,
          "Random",
          <span class="variants__mystery variants__mystery--small" aria-hidden="true">
            ?
          </span>,
        )}
      </fieldset>
    </div>
  );
}

function Detail(props: {
  readonly card: VariantCard;
  /** The starting values of the chosen combination; undefined while they are not known. */
  readonly start: StartValues | undefined;
  readonly best: BestScore | undefined;
}): JSX.Element {
  const { card, best } = props;
  return (
    <>
      <header>
        <h3>{card.title}</h3>
        {card.difficulty ? (
          <p>
            Difficulty: <strong>{card.difficulty}</strong>
          </p>
        ) : null}
        {card.startsIn ? <p class="muted">Starts in {card.startsIn}</p> : null}
        <p class="muted">
          {best ? `Best ${String(best.pp)} PP, furthest day ${String(best.day)}` : "Not played yet"}
        </p>
      </header>
      <Block heading="Who you are" text={card.role} />
      <Start values={props.start} />
      <Objectives key={card.id} days={card.days} carryOver={card.carryOver} />
      <Block heading="Your goal" text={card.goal} />
      <Block heading="Background" text={card.background} />
      <h4>This level</h4>
      {card.level ? <p>{card.level}</p> : null}
      <p>
        Help requests are ready again after {String(card.helpHours)} game{" "}
        {card.helpHours === 1 ? "hour" : "hours"}.
      </p>
    </>
  );
}

/**
 * What a run starts with, avatar included (only the totals are shown, SCR-620). A random avatar
 * has no known totals unless every avatar gives the same ones.
 */
function startFor(
  card: VariantCard,
  chosen: AvatarCard | undefined,
  avatars: readonly AvatarCard[],
): StartValues | undefined {
  if (chosen) return card.start(chosen.adjust);
  const all = avatars.map((a) => card.start(a.adjust));
  return new Set(all.map((v) => JSON.stringify(v))).size === 1 ? all[0] : undefined;
}

function Start(props: { readonly values: StartValues | undefined }) {
  if (!props.values)
    return (
      <>
        <h4>You start with</h4>
        <p>Depends on the avatar picked.</p>
      </>
    );
  const { reputation, social } = props.values;
  return (
    <div class="variants__start" data-testid="variant-start">
      <h4>You start with</h4>
      {reputation ? <StatBar label="Reputation" {...reputation} /> : null}
      <SocialBars values={social} variant="full" />
    </div>
  );
}

/**
 * Each day's goals, limits and bonus goals, one tab per day with the first day open (SCR-790);
 * nothing for a variant without objectives.
 */
function Objectives(props: {
  readonly days: VariantCard["days"];
  readonly carryOver: string | undefined;
}): JSX.Element | null {
  const [index, setIndex] = useState(0);
  const d = props.days[index] ?? props.days[0];
  if (!d) return null;
  return (
    <>
      <h4>Daily objectives</h4>
      <p class="muted">Meet a day's objectives to reach the next day.</p>
      <div class="variants__tabs" role="tablist" aria-label="Days">
        {props.days.map((day, i) => (
          <button
            key={day.day}
            type="button"
            role="tab"
            class="variants__tab"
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
        <dl class="variants__days">
          <dt>
            {d.day}
            {d.pick ? <span class="muted"> · {d.pick}</span> : null}
          </dt>
          {[...d.goals, ...d.limits].map((line) => (
            <dd key={line}>{line}</dd>
          ))}
          {d.bonus.map((line) => (
            <dd key={line} class="muted">
              Bonus: {line}
            </dd>
          ))}
        </dl>
      </div>
      {props.carryOver ? <p class="muted">{props.carryOver}</p> : null}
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

/** The right side while Random is chosen: nothing is given away. */
function Unknown(): JSX.Element {
  return (
    <header class="variants__who">
      <span class="variants__mystery" aria-hidden="true">
        ?
      </span>
      <div>
        <h3>Random variant</h3>
        <p>One of the variants is picked when you start.</p>
      </div>
    </header>
  );
}
