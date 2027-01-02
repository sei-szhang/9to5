import type { JSX } from "preact";
import { formatDeadline } from "../../workweek";
import { type OfferProps, UNLOCK_NEEDS, offerChoice } from "./offers";

/** Title, objective, difficulty, exact EP, PP range and deadline, with Accept (WW1.1-02). */
export function OfferCard(props: OfferProps): JSX.Element {
  const { run, offer } = props;
  const t = offer.task;
  const unlocks = run.access.rewardNames(t.reward.unlock);
  const place = run.placeText(t);
  const opens = run.access.acceptText(t.id);
  const epic = run.files.taskBank.epics?.find((e) => e.id === t.epicId);
  return (
    <div class="ww-offer">
      <div class="ww-offer__head">
        <strong>{t.title}</strong>
        <span class="ww-offer__difficulty">{t.difficulty}</span>
      </div>
      {epic ? <p class="ww-offer__epic">Part of "{epic.name}"</p> : null}
      <p class="ww-offer__desc">{t.description}</p>
      <dl class="ww-offer__facts">
        {run.earnsEp ? (
          <>
            <dt>EP</dt>
            <dd>{t.reward.ep}</dd>
          </>
        ) : null}
        <dt>PP</dt>
        <dd>
          {t.reward.ppMin} to {t.reward.ppMax}
        </dd>
        <dt>Due</dt>
        <dd>{formatDeadline(offer.deadline)}</dd>
        {place ? (
          <>
            <dt>Where</dt>
            <dd>{place}</dd>
          </>
        ) : null}
        {unlocks.length > 0 ? (
          <>
            <dt>Unlocks</dt>
            <dd>
              {unlocks.join(", ")}
              {UNLOCK_NEEDS[t.activity.type]}
            </dd>
          </>
        ) : null}
      </dl>
      {opens ? <p class="ww-offer__opens">{opens}</p> : null}
      <OfferAction {...props} />
    </div>
  );
}

/** The foot of an offer. */
function OfferAction(props: OfferProps): JSX.Element {
  const choice = offerChoice(props);
  if ("status" in choice) return <span class="ww-offer__status">{choice.status}</span>;
  return (
    <button
      type="button"
      class={`computer__button ${
        choice.label === "Accept" || choice.label === "Play"
          ? "ww-offer__accept"
          : choice.again
            ? "ui-button--again"
            : "ui-button--go"
      }`}
      onClick={choice.onPick}
    >
      {choice.label}
    </button>
  );
}
