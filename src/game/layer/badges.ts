import { useEffect, useRef } from "preact/hooks";
import { COMPUTER_CALL, type NpcBadge } from "../../render";
import type { WorkWeekRun } from "../../workweek";
import { npcMark, itemMarks, type QuestMark, type BadgeKind } from "../../workweek";
import type { HudState } from "../session/types";

const BADGE_LABEL: Readonly<Record<BadgeKind, string>> = {
  meeting: "Meeting invite",
  ambient: "Chat",
  conversation: "Work talk",
  task: "Task offer",
};

/** Sends NPC badges and quest marks to the 3D view. */
export type SetBadges = (
  badges: ReadonlyMap<string, NpcBadge | undefined>,
  marks: ReadonlyMap<string, QuestMark>,
) => void;

/** What each NPC's label shows: availability badge and social capital circles. */
export function npcBadges(run: WorkWeekRun): Map<string, NpcBadge> {
  const badges = new Map<string, NpcBadge>();
  for (const c of run.files.setup.npcPlacements) {
    const kind = run.badge(c.id);
    const mark = npcMark(run, c.id);
    badges.set(c.id, {
      kind,
      label: BADGE_LABEL[kind],
      social: run.socialCount(c.id),
      chat: run.chatScoredToday(c.id),
      mark,
    });
  }
  return badges;
}

/** Sends the NPC badges to the 3D view when they change. */
export function useBadges(
  run: WorkWeekRun,
  hud: HudState | undefined,
  setBadges: SetBadges,
  /** What a hint points at gets a flag of its own. */
  hint: string | undefined,
): void {
  const last = useRef("");
  const badges = npcBadges(run);
  const marks = itemMarks(run);
  // The computer calls while a door waits for a task from its Inbox (SCR-1010).
  if (run.access.awaitsMail()) marks.set(COMPUTER_CALL, "!");
  if (hint !== undefined) {
    const badge = badges.get(hint);
    if (badge) badges.set(hint, { ...badge, mark: badge.mark ?? "flag" });
    else if (!marks.has(hint)) marks.set(hint, "flag");
  }
  const key = [
    ...[...badges].map(
      ([id, b]) => `${id}:${b.kind}:${String(b.social ?? 0)}:${String(b.chat)}:${b.mark ?? ""}`,
    ),
    ...[...marks].map(([id, m]) => `${id}:${m}`),
    String(run.gainsOff),
    ...run.collections().flatMap((s) => s.slots.filter((x) => x.here).map((x) => x.item.id)),
  ].join("|");
  useEffect(() => {
    // The 3D view exists once the HUD reports; send again whenever a badge changes.
    if (!hud || key === last.current) return;
    last.current = key;
    setBadges(badges, marks);
  }, [key, hud === undefined]);
}
