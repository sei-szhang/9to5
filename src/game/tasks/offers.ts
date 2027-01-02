// What a task offer pays, and what can be done with it now.
import { SOCIAL_AXIS_INFO, type Offer, type TaskAttempt, type WorkWeekRun } from "../../workweek";

/** What a task's `unlock` reward asks for, where a task can be finished badly (SCR-330). */
export const UNLOCK_NEEDS: Partial<
  Record<TaskAttempt["offer"]["task"]["activity"]["type"], string>
> = {
  trivia: " (only with every answer right)",
  minigame: " (only when solved)",
};

/** "+4 Reputation", "+5 Vibe": what an offer adds to the run's standing (SCR-2250). */
function standingRewards(run: WorkWeekRun, offer: Offer): string[] {
  const { reputation, capital } = offer.task.reward;
  const colors = capital && offer.npcId !== undefined ? run.socialColors(offer.npcId) : [];
  return [
    ...(reputation ? [`+${String(reputation)} Reputation`] : []),
    ...colors.map((a) => `+${String(capital)} ${SOCIAL_AXIS_INFO[a].label}`),
  ];
}

/** What an offer pays, in one line, for the interaction panel. */
export function offerRewards(run: WorkWeekRun, offer: Offer): string {
  const t = offer.task;
  const unlocks = run.access.rewardNames(t.reward.unlock);
  const standing = standingRewards(run, offer);
  // A favor pays nothing but Reputation and social capital (SCR-2250).
  const points = !offer.favor;
  return [
    ...(run.earnsEp && points ? [`${String(t.reward.ep)} EP`] : []),
    ...(points ? [`PP ${String(t.reward.ppMin)} to ${String(t.reward.ppMax)}`] : []),
    ...standing,
    ...(unlocks.length > 0
      ? [`Unlocks ${unlocks.join(", ")}${UNLOCK_NEEDS[t.activity.type] ?? ""}`]
      : []),
  ].join(" · ");
}

/** An offer and what follows from taking it. */
export interface OfferProps {
  readonly run: WorkWeekRun;
  readonly offer: Offer;
  readonly onAccepted?: (attempt: TaskAttempt) => void;
  /** Opens a task's window: a repeatable minigame starts straight from its offer (SCR-650). */
  readonly onPlay?: ((attemptId: string) => void) | undefined;
}

/** Why an offer cannot be accepted, or undefined when it can. */
function offerStatus(run: WorkWeekRun, offer: Offer, can: boolean): string | undefined {
  if (run.attempts.get(offer.id)?.status === "abandoned") return "Abandoned";
  if (offer.status === "accepted") return "Accepted";
  if (offer.status === "expired") return "Expired";
  if (can) return undefined;
  const waitingFor = run.missingRequirements(offer.task);
  return waitingFor.length > 0 ? `Requires ${waitingFor.join(", ")}` : "Not available now";
}

/** What can be done with an offer now: a button to press, or why there is none. */
export type OfferChoice =
  | { readonly label: string; readonly again?: boolean; readonly onPick: () => void }
  | { readonly status: string };

/**
 * Accept, or why it cannot be taken. A repeatable minigame says Play, opens its window at once
 * and offers Play again when finished (SCR-650).
 */
export function offerChoice(props: OfferProps): OfferChoice {
  const { run, offer, onPlay } = props;
  const t = offer.task;
  const quick = t.activity.type === "minigame" && t.activity.repeatable === true;
  const again = run.canReplay(offer.id);
  const playing = quick && run.attempts.get(offer.id)?.status === "active";
  if (onPlay && (again || playing)) {
    return {
      label: again ? "Play again" : run.underway(offer.id) ? "Resume" : "Open",
      again,
      onPick: () => {
        if (again) run.replay(offer.id);
        onPlay(offer.id);
      },
    };
  }
  const can = run.canAccept(offer.id);
  const status = offerStatus(run, offer, can);
  if (status) return { status };
  return {
    label: quick && onPlay ? "Play" : "Accept",
    onPick: () => {
      const a = run.accept(offer.id);
      if (!a) return;
      props.onAccepted?.(a);
      if (quick) onPlay?.(a.id);
    },
  };
}
