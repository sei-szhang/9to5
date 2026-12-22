import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Avatar } from "../../game";
import { randomVariant, type BestScore, type ScenarioProgress } from "../scenarios";
import type { VariantCard } from "./variant-cards";
import "./variant-select.css";

/** The picker's choice for "Random variant". */
export const RANDOM = "$random";

/**
 * The variant popup (SCR-540): the list of variants on the left; on the right who the chosen one
 * is, what they aim for and how hard it is, so the player knows what they are getting into.
 */
export function VariantSelect(props: {
  readonly cards: readonly VariantCard[];
  readonly progress: ScenarioProgress;
  /** The choice the popup opens with: a variant id or {@link RANDOM}. */
  readonly initial: string;
  readonly onStart: (variantId: string) => void;
}): JSX.Element {
  const { cards, progress } = props;
  const [choice, setChoice] = useState(props.initial);
  const card = cards.find((c) => c.id === choice);
  const start = (): void => {
    const id = card?.id ?? randomVariant(cards.map((c) => c.id));
    if (id !== undefined) props.onStart(id);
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
      <fieldset class="variants__list">
        <legend class="visually-hidden">Variant</legend>
        {cards.map((c) => option(c.id, c.name, c.title))}
        {option(RANDOM, "Random variant", "Surprise me")}
      </fieldset>
      <section class="variants__detail" aria-live="polite" data-testid="variant-detail">
        {card ? <Detail card={card} best={progress.best[card.id]} /> : <Unknown />}
      </section>
      <div class="variants__actions">
        <button type="button" class="ui-button ui-button--primary" onClick={start}>
          {card ? `Start as ${card.name}` : "Start as a random variant"}
        </button>
      </div>
    </div>
  );
}

function Detail(props: {
  readonly card: VariantCard;
  readonly best: BestScore | undefined;
}): JSX.Element {
  const { card, best } = props;
  return (
    <>
      <header class="variants__who">
        <Avatar look={card.look} size={112} label={`Avatar of ${card.name}`} />
        <div>
          <h3>{card.name}</h3>
          {card.title ? <p>{card.title}</p> : null}
          {card.difficulty ? (
            <p>
              Difficulty: <strong>{card.difficulty}</strong>
            </p>
          ) : null}
          {card.startsIn ? <p class="muted">Starts in {card.startsIn}</p> : null}
          <p class="muted">
            {best
              ? `Best ${String(best.pp)} PP, furthest day ${String(best.day)}`
              : "Not played yet"}
          </p>
        </div>
      </header>
      <Block heading="Who you are" text={card.role} />
      <Start values={card.start} />
      <Objectives days={card.days} carryOver={card.carryOver} />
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

function Start(props: { readonly values: VariantCard["start"] }) {
  return props.values.length > 0 ? (
    <>
      <h4>You start with</h4>
      <p>{props.values.join(" · ")}</p>
    </>
  ) : null;
}

/** Each day's goals, limits and bonus goals; nothing for a variant without objectives. */
function Objectives(props: {
  readonly days: VariantCard["days"];
  readonly carryOver: string | undefined;
}): JSX.Element | null {
  if (props.days.length === 0) return null;
  return (
    <>
      <h4>Daily objectives</h4>
      <p class="muted">Meet a day's objectives to reach the next day.</p>
      <dl class="variants__days">
        {props.days.map((d) => (
          <div key={d.day}>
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
          </div>
        ))}
      </dl>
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
