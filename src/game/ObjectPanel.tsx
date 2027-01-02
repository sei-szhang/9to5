import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { modelPortrait } from "../render";
import { gameLabel, type ObjectOffer, type TaskAttempt, type WorkWeekRun } from "../workweek";
import { EndActions, Minigame } from "./minigames/Minigame";
import { Panel, Sudoku } from "./WorkWeekPanels";
import { Dock, type DockOption } from "./dock/Dock";
import { useRun } from "./ww-hooks";

/** The picture of the object: its own model, else the built-in prop of its game. */
function Portrait(props: {
  readonly glb: ArrayBuffer | undefined;
  readonly name: string;
}): JSX.Element {
  const [url, setUrl] = useState<string | undefined>();
  useEffect(() => {
    let alive = true;
    if (props.glb)
      void modelPortrait(props.glb).then((u) => {
        if (alive) setUrl(u);
      });
    return () => {
      alive = false;
    };
  }, [props.glb]);
  return url === undefined ? (
    <span aria-hidden="true">🎲</span>
  ) : (
    <img class="ww-object__portrait" src={url} alt={`Picture of ${props.name}`} />
  );
}

/** An abandoned or timed-out game leaves its board for the menu. */
function stillShown(a: TaskAttempt | undefined): TaskAttempt | undefined {
  return a?.status === "active" || a?.status === "completed" ? a : undefined;
}

/** How often each object was opened, so it says its next line each time. */
const opened = new Map<string, number>();

/** Today's game and practice, beside a finished game's Done. */
function ObjectActions(props: {
  readonly run: WorkWeekRun;
  readonly offer: ObjectOffer;
  readonly play: (attempt: TaskAttempt | undefined) => void;
}): JSX.Element {
  const { run, offer, play } = props;
  const { game, practice, ep } = offer;
  const id = offer.task.placementId;
  return (
    <>
      {offer.fresh && ep !== undefined ? (
        <button
          type="button"
          class="computer__button ui-button--go mg__big"
          data-testid="object-play"
          onClick={() => {
            play(run.playObject(id));
          }}
        >
          {run.earnsEp ? `Play (+${String(ep)} EP)` : "Play"}
        </button>
      ) : null}
      {game?.status === "active" ? (
        <button
          type="button"
          class="computer__button ui-button--go mg__big"
          data-testid="object-resume"
          onClick={() => {
            play(game);
          }}
        >
          {run.earnsEp ? `Resume (+${String(game.offer.task.reward.ep)} EP)` : "Resume"}
        </button>
      ) : null}
      <button
        type="button"
        class="computer__button ui-button--again mg__big"
        data-testid="object-practice"
        onClick={() => {
          play(practice?.status === "active" ? practice : run.practiceObject(id));
        }}
      >
        Practice
      </button>
    </>
  );
}

/** The open game of an object, on its own board. */
function ObjectBoard({
  run,
  attempt,
}: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
}): JSX.Element {
  const key = `${attempt.id}:${String(attempt.plays ?? 0)}`;
  return (
    <>
      {attempt.sudoku ? <Sudoku key={key} run={run} attempt={attempt} /> : null}
      {attempt.game ? <Minigame key={key} run={run} attempt={attempt} /> : null}
    </>
  );
}

/** The object's choices in the panel: today's rewarded game, a game left open, and practice. */
function objectOptions(
  run: WorkWeekRun,
  offer: ObjectOffer,
  play: (attempt: TaskAttempt | undefined) => void,
): DockOption[] {
  const { game, practice, ep } = offer;
  const id = offer.task.placementId;
  const options: DockOption[] = [];
  if (offer.fresh && ep !== undefined) {
    options.push({
      label: "Play",
      ...(run.earnsEp ? { tag: `+${String(ep)} EP` } : {}),
      testId: "object-play",
      onPick: () => {
        play(run.playObject(id));
      },
    });
  }
  if (game?.status === "active") {
    options.push({
      label: "Resume",
      ...(run.earnsEp ? { tag: `+${String(game.offer.task.reward.ep)} EP` } : {}),
      testId: "object-resume",
      onPick: () => {
        play(game);
      },
    });
  }
  options.push({
    label: "Practice",
    tag: "No reward",
    testId: "object-practice",
    onPick: () => {
      play(practice?.status === "active" ? practice : run.practiceObject(id));
    },
  });
  return options;
}

/** The window of an object's game, above the panel. */
function ObjectGame(props: {
  readonly run: WorkWeekRun;
  readonly offer: ObjectOffer;
  readonly shown: TaskAttempt;
  readonly play: (attempt: TaskAttempt | undefined) => void;
}): JSX.Element {
  const { run, offer, shown, play } = props;
  const { task, game } = offer;
  const practicing = shown.id !== game?.id;
  const active = shown.status === "active";
  return (
    <Panel
      title={task.name}
      onClose={() => {
        play(undefined);
      }}
      theme="task"
      full
      onAbandon={
        active
          ? () => {
              run.abandon(shown.id);
            }
          : undefined
      }
    >
      <p class="ww-tasks__meta">
        {gameLabel(task.activity.gameType)} ·{" "}
        {practicing ? "Practice, no reward" : shown.offer.task.difficulty}
      </p>
      <EndActions.Provider value={<ObjectActions run={run} offer={offer} play={play} />}>
        <ObjectBoard run={run} attempt={shown} />
      </EndActions.Provider>
    </Panel>
  );
}

/**
 * An object with a task (SCR-1052) in the interaction panel (SCR-1880): its picture and a line of
 * its own, today's rewarded game, and practice. A game opens above the panel.
 */
export function ObjectPanel(props: {
  readonly run: WorkWeekRun;
  readonly placementId: string;
  readonly glb: ArrayBuffer | undefined;
  readonly onClose: () => void;
}): JSX.Element | null {
  const { run, placementId } = props;
  useRun(run);
  const [playing, setPlaying] = useState<TaskAttempt | undefined>();
  const [said] = useState(() => {
    const n = opened.get(placementId) ?? 0;
    opened.set(placementId, n + 1);
    return n;
  });
  const offer = run.objectOffer(placementId);
  if (!offer) return null;
  const { task, game } = offer;
  const shown = stillShown(playing);
  return (
    <>
      <Dock
        label={task.name}
        onClose={props.onClose}
        leave="Step away"
        testId="object-header"
        picture={<Portrait glb={props.glb} name={task.name} />}
        name={task.name}
        role={`${gameLabel(task.activity.gameType)} · ${offer.difficulty}`}
        line={`“${task.lines[said % task.lines.length] ?? ""}”`}
        options={objectOptions(run, offer, setPlaying)}
      >
        {game && game.status !== "active" ? (
          <p class="ww-tasks__meta">Today's reward is taken.</p>
        ) : null}
      </Dock>
      {shown ? <ObjectGame run={run} offer={offer} shown={shown} play={setPlaying} /> : null}
    </>
  );
}
