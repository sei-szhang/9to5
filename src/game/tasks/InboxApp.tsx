import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { InviteCard } from "../Calendar";
import { formatClock, minutesOf, type InboxMessage, type WorkWeekRun } from "../../workweek";
import { useRun } from "../ww-hooks";
import { OfferCard } from "./OfferCard";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/** Whether a mail still has a button to press: an offer to take or play, or an invitation. */
export function mailNeedsAction(run: WorkWeekRun, m: InboxMessage): boolean {
  const offer = m.offerIds.some((id) => {
    const a = run.attempts.get(id);
    const act = a?.offer.task.activity;
    const playing = a?.status === "active" && act?.type === "minigame" && act.repeatable === true;
    return playing || run.canAccept(id);
  });
  return offer || (m.meetingId !== undefined && run.canAcceptMeeting(m.meetingId));
}

/**
 * The computer's Inbox app: messages newest first, each with its task offers. Nothing is open at
 * first, so the newest mail stays unread until picked. Earlier days are grayed, and a "!" marks
 * mail that still has something to do (SCR-780).
 */
export function InboxApp({
  run,
  onPlay,
}: {
  readonly run: WorkWeekRun;
  readonly onPlay?: (attemptId: string) => void;
}): JSX.Element {
  useRun(run);
  const [open, setOpen] = useState<string | undefined>(undefined);
  const today = Math.floor(run.now / 1440);
  const msg = run.inbox.find((m) => m.id === open);
  useEffect(() => {
    if (msg) run.markRead(msg.id);
  }, [msg?.id]);
  return (
    <div class="ww-inbox">
      <ul class="ww-inbox__list" aria-label="Messages">
        {run.inbox.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              class={`ww-inbox__item${m.id === open ? " is-open" : ""}${m.read ? "" : " is-unread"}${m.day < today ? " is-old" : ""}`}
              onClick={() => {
                setOpen(m.id);
              }}
            >
              <span class="ww-inbox__subject">{m.subject}</span>
              {mailNeedsAction(run, m) ? (
                <span class="ww-inbox__mark" role="img" aria-label="Needs action">
                  !
                </span>
              ) : null}
              <span class="ww-inbox__meta">
                {m.sender} · {DAYS[m.day % 5]} {formatClock(minutesOf(m.at))}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div class="ww-inbox__body">
        {msg ? (
          <>
            <h3>{msg.subject}</h3>
            <p class="ww-inbox__meta">From {msg.sender}</p>
            <p class="ww-inbox__text">{msg.body}</p>
            {msg.offerIds.map((id) => {
              const o = run.offers.get(id);
              return o ? <OfferCard key={id} run={run} offer={o} onPlay={onPlay} /> : null;
            })}
            {msg.meetingId !== undefined ? (
              <MailInvite run={run} meetingId={msg.meetingId} />
            ) : null}
          </>
        ) : (
          <p class="computer__note">Select a message.</p>
        )}
      </div>
    </div>
  );
}

/** The meeting an invitation points to, with Accept and Decline until it can no longer be taken. */
function MailInvite(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
}): JSX.Element | null {
  const { run, meetingId } = props;
  const entry = run.meetingEntry(meetingId);
  return entry ? (
    <InviteCard
      run={run}
      entry={entry}
      onRespond={(accept) => run.respondToInvitation(meetingId, accept)}
    />
  ) : null;
}
