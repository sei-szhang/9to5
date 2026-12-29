import { type PlayProgress, type PlayScreenProps, type PlayWorkWeek, type Recap } from "./types";
import { type GameSession } from "../session";
import { type useOverlayState } from "./overlays";
import { type EventLog } from "../events";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { RunStats } from "../run-stats";
import { Scorecard, applySave, useRunSaves, weekdayName } from "../Scorecard";
import { countAiReply, farewellOf, finishDay, type EpBanking } from "../day-end";
import { FarewellDock } from "../dock/FarewellDock";
import { type JSX } from "preact";
import { ChallengeResults } from "../ChallengeResults";
import { ObjectivesPopup } from "../Objectives";
import { recordInteraction } from "../interactions";
import type { Farewell, WorkWeekRun } from "../../workweek";
import { useRunLogs } from "./run-logs";

/** Counters, saves and the end-of-day scorecard of the run on screen (human feedback 26). */
export function useRecap(
  ww: PlayWorkWeek,
  session: { current: GameSession | undefined },
  overlays: ReturnType<typeof useOverlayState>,
  events: EventLog,
  progress?: PlayProgress,
  /** Plays the greeting of the NPC who says goodbye. */
  voice?: { readonly greet: (npcId: string) => void },
): Recap {
  const logs = useRunLogs(events);
  const stats = useMemo(() => new RunStats(), []);
  const saves = useRunSaves(ww.run, stats, () => session.current?.discovery.toJSON(), logs.take);
  const [dayEnd, setDayEnd] = useState<number | undefined>(undefined);
  const [banking, setBanking] = useState<EpBanking | undefined>(undefined);
  const [farewell, setFarewell] = useState<Farewell | undefined>(undefined);
  const run = useRef(ww.run);
  run.current = ww.run;
  return {
    stats,
    saves,
    logs,
    dayEnd,
    banking,
    setDayEnd,
    farewell,
    goodbye: () => {
      setFarewell(undefined);
    },
    now: () => events.now(),
    countAi: () => {
      countAiReply(run.current, stats);
    },
    onDayEnd: (day) => {
      setBanking(undefined);
      void finishDay(day, run.current, stats, saves.save, progress?.onDayEnd)?.then(setBanking);
      overlays.closeAll();
      const said = farewellOf(day, run.current);
      if (said) {
        // Nothing stays open behind the chat.
        ww.setModal(undefined);
        ww.setComputer(false);
        if (said.npcId !== undefined) voice?.greet(said.npcId);
      }
      setFarewell(said);
      setDayEnd(day);
    },
    resume: (save) => {
      const target = save ?? saves.start;
      if (!save) saves.clear();
      applySave(target, ww.run, stats);
      logs.put(target.logs);
      session.current?.restoreWorld(target);
      session.current?.restartAt(target.day);
      setDayEnd(undefined);
      setFarewell(undefined);
      ww.setModal(undefined);
      ww.setComputer(false);
      overlays.closeAll();
      overlays.setIntroOpen(false);
      // Back to Monday is a new run: its controls and firsts are explained again.
      if (target.day === 0) overlays.startRun();
      overlays.setBriefDay(target.day);
    },
    startNextDay: (ended) => {
      setDayEnd(undefined);
      overlays.setBriefDay(ended + 1);
      session.current?.nextDay();
    },
  };
}

/** The scorecard while a day has ended. */
export function RecapCard(props: {
  readonly recap: Recap;
  readonly run: PlayWorkWeek["run"];
  readonly session: { current: GameSession | undefined };
  readonly onQuit: () => void;
}): JSX.Element | null {
  const { recap } = props;
  const day = recap.dayEnd;
  if (day === undefined) return null;
  if (recap.farewell) return <FarewellDock farewell={recap.farewell} onGoodbye={recap.goodbye} />;
  if (props.run?.challenge)
    return (
      <ChallengeResults
        run={props.run}
        banking={recap.banking?.day === day ? recap.banking : undefined}
        onRestart={() => {
          recap.resume(undefined);
        }}
        onEndRun={props.onQuit}
      />
    );
  return (
    <Scorecard
      day={day}
      stats={recap.stats}
      run={props.run}
      banking={recap.banking?.day === day ? recap.banking : undefined}
      onNextDay={() => {
        recap.startNextDay(day);
      }}
      onRetry={() => {
        // The morning of this day: its save, or the start of the run for Monday.
        recap.resume(recap.saves.list.find((s) => s.day === day));
      }}
      onRestart={() => {
        recap.resume(undefined);
      }}
      onEndRun={props.onQuit}
    />
  );
}

/** The objectives popup of a new day, when that day has any. */
export function Briefing(props: {
  readonly title: string;
  readonly day: number | undefined;
  readonly run: PlayWorkWeek["run"];
  readonly onClose: () => void;
}): JSX.Element | null {
  const report = props.day === undefined ? undefined : props.run?.dayReport(props.day);
  useEffect(() => {
    // A day without objectives has no popup to close.
    if (props.day !== undefined && !report) props.onClose();
  }, [props.day, report === undefined]);
  if (props.day === undefined || !report) return null;
  return (
    <ObjectivesPopup
      title={props.title}
      day={weekdayName(props.day)}
      report={report}
      onClose={props.onClose}
    />
  );
}

/** Logs a conversation with NPC `id` (a dialog opened or a chat answered) for the run. */
export function logInteraction(
  props: PlayScreenProps,
  recap: Recap,
  run: WorkWeekRun | undefined,
  id: string,
  open?: (id: string) => void,
): void {
  if (open) {
    recap.stats.talkedTo(id);
    open(id);
  }
  run?.meet(id);
  const c = props.scene?.decor.npcs.find((x) => x.id === id);
  if (!c) return;
  recordInteraction(recap.stats, props.world, c, recap.now());
}
