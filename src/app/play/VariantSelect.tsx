import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Avatar, ObjectiveBar, SocialBars, StatBar } from "../../game";
import { PERK_TIERS, type OfferedPerk } from "../../workweek";
import { isUnlocked, randomVariant, type BestScore, type ScenarioProgress } from "../scenarios";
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
  /** The perks a variant sells (SCR-1291); empty when it has none. */
  readonly perksOf?: (variantId: string) => readonly OfferedPerk[];
  /** An avatar was picked: their greeting is heard (SCR-1211). */
  readonly onHear?: (avatarId: string) => void;
}): JSX.Element {
  const { cards, avatars, progress } = props;
  const [choice, setChoice] = useState(props.initial);
  // Random play opens with both left to chance.
  const [who, setWho] = useState(
    () => cards.find((c) => c.id === props.initial)?.avatarId ?? RANDOM,
  );
  // The avatar already picked greets as the popup opens (SCR-1240).
  useEffect(() => {
    if (who !== RANDOM) props.onHear?.(who);
  }, []);
  const card = cards.find((c) => c.id === choice);
  const offered = props.perksOf?.(card?.id ?? cards[0]?.id ?? "") ?? [];
  const avatar = avatars.find((a) => a.id === who);
  const open = (c: VariantCard): boolean => isUnlocked(progress, c.requires);
  const locked = card !== undefined && !open(card);
  const start = (): void => {
    if (locked) return;
    const id = card?.id ?? randomVariant(cards.filter(open).map((c) => c.id));
    const as = avatar?.id ?? randomVariant(avatars.map((a) => a.id));
    if (id !== undefined && as !== undefined) props.onStart(id, as);
  };
  return (
    <div class="variants">
      <div class="variants__top">
        <Avatars
          avatars={avatars}
          chosen={who}
          onChoose={(id) => {
            setWho(id);
            props.onHear?.(id);
          }}
        />
        <Equipped offered={offered} progress={progress} />
      </div>
      <hr class="variants__divider" />
      <Variants cards={cards} choice={choice} open={open} onChoose={setChoice} />
      <section class="variants__detail" aria-live="polite" data-testid="variant-detail">
        {card ? (
          <Detail
            card={namedCard(card, avatar ?? { name: "your avatar", firstName: "your avatar" })}
            start={startFor(card, avatar, avatars)}
            avatar={avatar}
            best={progress.best[card.id]}
            needs={locked ? cards.find((c) => c.id === card.requires)?.title : undefined}
          />
        ) : (
          <Unknown avatar={avatar} />
        )}
      </section>
      <div class="variants__actions">
        <button
          type="button"
          class="ui-button ui-button--primary"
          disabled={locked}
          onClick={start}
        >
          {locked ? "Locked" : startText(avatar)}
        </button>
      </div>
    </div>
  );
}

/** The variants and "Random variant"; a locked one carries a lock (SCR-1511). */
function Variants(props: {
  readonly cards: readonly VariantCard[];
  readonly choice: string;
  readonly open: (card: VariantCard) => boolean;
  readonly onChoose: (id: string) => void;
}): JSX.Element {
  const option = (id: string, name: string, sub: string): JSX.Element => (
    <label class="variants__option" key={id}>
      <input
        type="radio"
        name="variant"
        value={id}
        checked={props.choice === id}
        onChange={() => {
          props.onChoose(id);
        }}
      />
      <span class="variants__name">{name}</span>
      {sub ? <span class="variants__sub">{sub}</span> : null}
    </label>
  );
  return (
    <fieldset class="variants__list">
      <legend class="visually-hidden">Variant</legend>
      {props.cards.map((c) =>
        option(c.id, props.open(c) ? c.title : `🔒 ${c.title}`, c.difficulty ?? ""),
      )}
      {option(RANDOM, "Random variant", "Surprise me")}
    </fieldset>
  );
}

function startText(avatar: AvatarCard | undefined): string {
  return avatar ? `Start as ${avatar.name}` : "Start as a random avatar";
}

/**
 * The three equipped perks, one per tier, beside the avatars (SCR-1400); a perk tells what it does
 * on pointing at it or pressing it. Equipping is in Customize. Nothing for a scenario without perks.
 */
function Equipped(props: {
  readonly offered: readonly OfferedPerk[];
  readonly progress: ScenarioProgress;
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
    <section class="variants__equipped" aria-label="Equipped perks">
      {worn.map(({ tier, perk }) =>
        perk ? (
          <button
            key={tier}
            type="button"
            class="variants__perk"
            data-perk={perk.id}
            aria-label={`${perk.name}: ${perk.text}`}
            aria-expanded={shown === perk}
            title={`${perk.name}: ${perk.text}`}
            onClick={() => {
              setOpen(shown === perk ? undefined : perk.id);
            }}
          >
            {perk.icon}
          </button>
        ) : (
          <span
            key={tier}
            class="variants__perk variants__perk--none"
            title={`No tier ${String(tier)} perk equipped. Use Customize.`}
          />
        ),
      )}
      {shown ? (
        <p class="variants__tip" role="status">
          <strong>{shown.name}</strong> {shown.text}
        </p>
      ) : null}
    </section>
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
        onClick={() => {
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

/** "Best 40 PP, furthest day 3", and the perks it was scored with. */
function bestText({ pp, day, perks }: BestScore): string {
  const text = `Best ${String(pp)} PP, furthest day ${String(day)}`;
  return perks ? `${text}, with ${perks.join(", ")}` : text;
}

function Detail(props: {
  readonly card: VariantCard;
  /** The starting values of the chosen combination; undefined while they are not known. */
  readonly start: StartValues | undefined;
  readonly avatar: AvatarCard | undefined;
  readonly best: BestScore | undefined;
  /** The title of the variant still to be beaten, when this one is locked (SCR-1511). */
  readonly needs: string | undefined;
}): JSX.Element {
  const { card, best, needs } = props;
  return (
    <>
      <header>
        <h3>{card.title}</h3>
        {needs === undefined ? null : (
          <p class="variants__locked">
            <strong>🔒 Locked.</strong> First finish the week as {needs}, without auto play.
          </p>
        )}
        {card.difficulty ? (
          <p>
            Difficulty: <strong>{card.difficulty}</strong>
          </p>
        ) : null}
        {card.startsIn ? <p class="muted">Starts in {card.startsIn}</p> : null}
        <p class="muted">{best ? bestText(best) : "Not played yet"}</p>
      </header>
      <Block heading="Background" text={card.background} />
      <Block heading="Your goal" text={card.goal} />
      <Block heading="Who you are" text={card.role} />
      <Start values={props.start} />
      <Objectives
        key={card.id}
        days={card.days(props.avatar?.adjust)}
        unknownStart={props.start === undefined}
        carryOver={card.carryOver}
      />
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
      {reputation ? <p class="muted">The run fails below {String(reputation.minimum)}.</p> : null}
      <SocialBars values={social} variant="full" />
    </div>
  );
}

/**
 * Each day's goals, limits and bonus goals, one tab per day with the first day open (SCR-790);
 * nothing for a variant without objectives.
 */
function Objectives(props: {
  readonly days: ReturnType<VariantCard["days"]>;
  /** The avatar is left to chance and the avatars start differently. */
  readonly unknownStart: boolean;
  readonly carryOver: string | undefined;
}): JSX.Element | null {
  const [index, setIndex] = useState(0);
  const d = props.days[index] ?? props.days[0];
  if (!d) return null;
  return (
    <>
      <h4>Daily objectives</h4>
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
        <div class="variants__days">
          {d.pick ? <p class="muted">{d.pick}</p> : null}
          {[...d.goals, ...d.limits, ...d.bonus].map((g, i) => (
            <ObjectiveBar
              key={`${String(i)} ${g.text}`}
              meter={g.meter}
              ep={g.ep}
              unknown={props.unknownStart && g.meter.standing}
            />
          ))}
        </div>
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

/**
 * The right side while Random variant is chosen: nothing is given away. A chosen avatar is still
 * shown; "?" stands only for both left to chance.
 */
function Unknown(props: { readonly avatar: AvatarCard | undefined }): JSX.Element {
  const { avatar } = props;
  return (
    <header class="variants__who">
      {avatar ? (
        <Avatar look={avatar.look} size={112} label={`${avatar.name}, chosen avatar`} />
      ) : (
        <span class="variants__mystery" aria-hidden="true">
          ?
        </span>
      )}
      <div>
        <h3>Random variant</h3>
        <p>One of the variants is picked when you start.</p>
      </div>
    </header>
  );
}
