import { leaveNews, type LeaveTold } from "../leave-news";
import { useEffect, useRef } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";
import { checkInNotice, startingNotice } from "../../workweek";
import type { HudState } from "../session/types";
import type { EventKind, NotifyAction } from "../events";
import {
  mailNotice,
  rewardNotice,
  openedNotice,
  epicNotice,
  talkNotice,
  meetingAnswerNotice,
  meetingDoneNotice,
  socialAwardNotice,
  discoveryNotice,
  unlockNotice,
} from "./reward-notices";

/** What the Work Week layer tells the player through the shared notification stack. */
export type WorkWeekNotify = (kind: EventKind, text: string, action?: NotifyAction) => void;

/** Says when the primary objectives are met and where to leave early from (SCR-2362). */
function useLeaveNotice(
  run: WorkWeekRun,
  day: number | undefined,
  send: { readonly current: WorkWeekNotify },
): void {
  const told = useRef<LeaveTold | undefined>(undefined);
  const home = run.goHome();
  const passed = home !== undefined && run.dayReport(Math.floor(run.now / 1440))?.passed !== false;
  useEffect(() => {
    // A reload moves the run before the clock: say nothing while they are on different days.
    if (!home || day === undefined || Math.floor(run.now / 1440) !== day) return;
    const { ready, auto, waiting } = home;
    const now = run.now;
    const news = leaveNews(
      told.current,
      { day, now, passed, ready, auto, waiting },
      run.words.name,
    );
    told.current = news.told;
    if (news.text !== undefined) send.current("info", news.text);
  }, [passed, home?.ready, day]);
}

/**
 * Advances the run with the clock; raises a mail notification per delivered batch and a reward
 * notification for every task completed (WW1.1 playtest 19, 21).
 */
export function useNotifications(
  run: WorkWeekRun,
  hud: HudState | undefined,
  notify: WorkWeekNotify,
  showMeeting: (id: string) => void,
  /** A start popup is up: the day's mail and meetings wait for it to close (SCR-1500). */
  hold: boolean,
): void {
  const send = useRef(notify);
  send.current = notify;
  const show = useRef(showMeeting);
  show.current = showMeeting;
  const day = hud?.clock?.day;
  const minute = hud?.clock?.minute;
  useEffect(() => {
    if (hold || day === undefined || minute === undefined) return;
    const fresh = run.advance(day, minute);
    if (fresh.length === 0) return;
    send.current("mail", mailNotice(fresh));
  }, [day, minute, hold]);
  useLeaveNotice(run, hud?.clock?.day, send);
  useEffect(() => {
    const offs = [
      run.onCheckIn((report) => {
        send.current("info", checkInNotice(report));
      }),
      run.onCompleted((a) => {
        const won = run.challenge ? (run.paidFor(a.id)?.pp ?? 0) : undefined;
        send.current("reward", rewardNotice(a, won, run.earnsEp));
      }),
      run.onTaskOpened((t) => {
        send.current("reward", openedNotice(t, run.whereToGet(t)));
      }),
      run.onEpicCompleted((e) => {
        send.current("reward", epicNotice(e, run.earnsEp));
      }),
      run.onTalkDone((t) => {
        send.current("reward", talkNotice(t, run.earnsEp));
      }),
      run.onMeetingAnswer((change) => {
        if (change !== 0) send.current("reward", meetingAnswerNotice(change));
      }),
      run.onMeetingDone((d) => {
        send.current("reward", meetingDoneNotice(d, run.earnsEp));
      }),
      run.onSocialAward((a) => {
        const text = socialAwardNotice(run, a);
        if (text) send.current("reward", text);
      }),
      run.onMet(({ name, ep }) => {
        send.current("reward", ep > 0 ? `Met ${name}: +${String(ep)} EP.` : `Met ${name}.`);
      }),
      run.onNetworked(({ name }) => {
        send.current("reward", `Networked with ${name}.`);
      }),
      run.onDiscovered((d) => {
        send.current("reward", discoveryNotice(d));
      }),
      run.onUnlocked((u) => {
        send.current("reward", unlockNotice(u));
      }),
      run.onMeetingStatus(({ meeting: m, status }) => {
        const e = run.calendar(m.day).find((x) => x.meeting.id === m.id);
        if (status !== "starting" || !e) return;
        send.current("mail", startingNotice(m.title, e.room ?? m.spaceId), {
          label: "Details",
          run: () => {
            show.current(m.id);
          },
        });
      }),
    ];
    return () => {
      for (const off of offs) off();
    };
  }, [run]);
}
