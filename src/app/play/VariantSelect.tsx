import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Avatar } from "../../game";
import { randomVariant, type BestScore, type ScenarioProgress } from "../scenarios";
import { namedCard, type AvatarCard, type VariantCard } from "./variant-cards";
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
            card={namedCard(card, avatar?.name ?? "your avatar")}
            adjust={avatar?.adjust}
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

/** The small avatar picker, with the chosen avatar's strengths and weaknesses under it. */
function Avatars(props: {
  readonly avatars: readonly AvatarCard[];
  readonly chosen: string;
  readonly onChoose: (id: string) => void;
}): JSX.Element {
  const chosen = props.avatars.find((a) => a.id === props.chosen);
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
  const note = !chosen
    ? "One of the avatars is picked when you start."
    : chosen.strengths.length > 0
      ? `${chosen.name}: ${chosen.strengths.join(" · ")}`
      : `${chosen.name} has no strengths or weaknesses.`;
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
      <p class="muted" data-testid="avatar-note">
        {note}
      </p>
    </div>
  );
}

function Detail(props: {
  readonly card: VariantCard;
  readonly adjust: AvatarCard["adjust"];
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
      <Start values={card.start(props.adjust)} />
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

function Start(props: { readonly values: readonly string[] }) {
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
