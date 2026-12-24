import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { modelPortrait } from "../render";
import { HoldButton } from "../ui";
import { gameLabel, type ObjectOffer, type TaskAttempt, type WorkWeekRun } from "../workweek";
import { Minigame } from "./minigames/Minigame";
import { Panel, Sudoku } from "./WorkWeekPanels";
import { useRun } from "./ww-hooks";

/** The picture of the object: its own model, else the built-in prop of its game. */
function Portrait(props: {
  readonly glb: ArrayBuffer | undefined;
  readonly name: string;
}): JSX.Element | null {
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
  return url === undefined ? null : (
    <img class="ww-object__portrait" src={url} alt={`Picture of ${props.name}`} />
  );
}

/** An abandoned or timed-out game leaves its board for the menu. */
function stillShown(a: TaskAttempt | undefined): TaskAttempt | undefined {
  return a?.status === "active" || a?.status === "completed" ? a : undefined;
}

/** How often each object was opened, so it says its next line each time. */
const opened = new Map<string, number>();

/** Gives up the game on the board: the only way out once its clock runs. */
function Abandon(props: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt | undefined;
}): JSX.Element | null {
  const { run, attempt } = props;
  if (attempt?.status !== "active") return null;
  return (
    <HoldButton
      class="computer__button ui-button--danger"
      onHold={() => {
        run.abandon(attempt.id);
      }}
    >
      Abandon
    </HoldButton>
  );
}

/** Today's game and practice, under the object's picture or a finished game. */
function ObjectActions(props: {
  readonly run: WorkWeekRun;
  readonly offer: ObjectOffer;
  readonly play: (attempt: TaskAttempt | undefined) => void;
}): JSX.Element {
  const { run, offer, play } = props;
  const { game, practice, ep } = offer;
  const id = offer.task.placementId;
  return (
    <p class="ww-object__actions ww-bottom">
      {offer.fresh && ep !== undefined ? (
        <button
          type="button"
          class="computer__button ui-button--go mg__big"
          data-testid="object-play"
          onClick={() => {
            play(run.playObject(id));
          }}
        >
          Play (+{ep} EP)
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
          Resume (+{game.offer.task.reward.ep} EP)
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
    </p>
  );
}

/** The picture and a line until a game is open, then what is being played. */
function ObjectHeader(props: {
  readonly offer: ObjectOffer;
  readonly shown: TaskAttempt | undefined;
  readonly glb: ArrayBuffer | undefined;
  readonly said: number;
}): JSX.Element {
  const { offer, shown } = props;
  const { task, game } = offer;
  const practicing = shown !== undefined && shown.id !== game?.id;
  return (
    <>
      {shown ? null : (
        <div class="ww-object" data-testid="object-header">
          <Portrait glb={props.glb} name={task.name} />
          <p class="ww-line">“{task.lines[props.said % task.lines.length]}”</p>
        </div>
      )}
      <p class="ww-tasks__meta">
        {gameLabel(task.activity.gameType)} ·{" "}
        {practicing ? "Practice, no reward" : (shown?.offer.task.difficulty ?? offer.difficulty)}
      </p>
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

/**
 * The dialog of an object with a task (SCR-1052): its picture and a line of its own, today's
 * rewarded game, and practice.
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
    <Panel
      title={task.name}
      onClose={props.onClose}
      theme="task"
      full={shown !== undefined}
      actions={<Abandon run={run} attempt={shown} />}
    >
      <ObjectHeader offer={offer} shown={shown} glb={props.glb} said={said} />
      {shown ? <ObjectBoard run={run} attempt={shown} /> : null}
      {shown?.status === "active" ? null : (
        <ObjectActions run={run} offer={offer} play={setPlaying} />
      )}
      {!shown && game && game.status !== "active" ? (
        <p class="ww-tasks__meta">Today's reward is taken.</p>
      ) : null}
    </Panel>
  );
}
