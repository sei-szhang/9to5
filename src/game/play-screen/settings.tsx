import { useStationWords } from "../station-words";
import { fillStation } from "../../workweek";
import { type GameSession } from "../session";
import { type JSX } from "preact";
import { CharacterSheet } from "../CharacterSheet";
import { challengeLines } from "../challenge-rules";
import { placeName } from "../interactions";
import { IntroPopup } from "../IntroPopup";
import { StartWait } from "../StartWait";
import { ControlsCard, ControlsOverlay } from "../ControlsHint";
import { GameHelp } from "../GameHelp";
import { controlsKind, type ControlsKind } from "../device-text";
import { type HudState } from "../session/types";
import { useEffect, useState } from "preact/hooks";
import { useUiScaleStyle } from "../ui-scale";
import { useNoticePlacement } from "../notices";
import { type FloorChoice } from "../../sim";
import { Button, CloseButton, Tabs, type TabSpec } from "../../ui";
import { SavesList, type RunSave } from "../Scorecard";
import { ExitDialog } from "../ExitDialog";
import { LogPanel, type LogPort } from "../LogWindow";
import { type PlayGraphics, type PlayScreenProps, type PlayWorkWeek, type Recap } from "./types";
import { Briefing, RecapCard } from "./recap";
import { type StartState } from "./overlays";
import { playerCard } from "./hud";

/** The Log window, the end-of-day scorecard and the Settings dialog. */
export function Dialogs(p: {
  readonly props: PlayScreenProps;
  readonly recap: Recap;
  readonly ww: PlayWorkWeek;
  readonly session: { current: GameSession | undefined };
  readonly paused: boolean;
  readonly setPaused: (on: boolean) => void;
  /** The character sheet and the intro popup are among these. */
  readonly overlays: StartState;
}): JSX.Element {
  return (
    <>
      {p.overlays.sheetOpen && p.recap.dayEnd === undefined ? (
        <CharacterSheet
          player={playerCard(p.props.world)}
          run={p.ww.run}
          images={p.ww.images}
          stats={p.recap.stats}
          placeOf={(floorId, roomId) => placeName(p.props.world, floorId, roomId)}
          onClose={() => {
            p.overlays.setSheetOpen(false);
          }}
        />
      ) : null}
      {p.overlays.introOpen && p.overlays.popupShown && p.recap.dayEnd === undefined ? (
        <IntroPopup
          title={p.props.title ?? p.props.spec.name}
          objectives={p.ww.run?.dayReport(0)}
          rules={p.ww.run?.challenge ? challengeLines(p.ww.run) : undefined}
          onClose={() => {
            p.overlays.setIntroOpen(false);
          }}
        />
      ) : null}
      <Briefing
        title={p.props.title ?? p.props.spec.name}
        day={
          p.overlays.popupShown && p.recap.dayEnd === undefined ? p.overlays.briefDay : undefined
        }
        run={p.ww.run}
        onClose={() => {
          p.overlays.setBriefDay(undefined);
        }}
      />
      <RunHelp overlays={p.overlays} help={p.props.help} dayOver={p.recap.dayEnd !== undefined} />
      <StartWait active={p.overlays.popupOpen && !p.overlays.popupShown} />
      <RecapCard recap={p.recap} run={p.ww.run} session={p.session} onQuit={p.props.onQuit} />
      <ExitAsk overlays={p.overlays} run={p.ww.run} onExit={p.props.onQuit} />
      {p.paused ? (
        <SettingsFor
          props={p.props}
          setPaused={p.setPaused}
          recap={p.recap}
          run={p.ww.run}
          tab={p.overlays.settingsTab}
        />
      ) : null}
    </>
  );
}

/** In-game help (SCR-2480): the basic controls as a run starts, then each first's dialog. */
function RunHelp(p: {
  readonly overlays: StartState;
  readonly help: PlayScreenProps["help"];
  readonly dayOver: boolean;
}): JSX.Element | null {
  const { overlays, help } = p;
  if (!help || p.dayOver) return null;
  if (overlays.controlsOpen)
    return <ControlsOverlay help={help} onClose={overlays.dismissControls} />;
  if (overlays.help === undefined) return null;
  return (
    <GameHelp
      key={overlays.help}
      topic={overlays.help}
      help={help}
      onClose={() => {
        overlays.setHelp(undefined);
      }}
    />
  );
}

/** What leaving keeps (earlier days, banked as each ended) and what it loses (today). */
function exitAmounts(run: PlayWorkWeek["run"]) {
  const today = Math.floor((run?.now ?? 0) / 1440);
  const total = (keep: (day: number) => boolean) => {
    const own = run?.earnings.filter((e) => keep(e.day)) ?? [];
    const sum = (key: "ep" | "pp"): number => own.reduce((s, e) => s + e[key], 0);
    return { ep: run?.earnsEp === true ? sum("ep") : undefined, pp: sum("pp") };
  };
  return {
    kept: total((day) => day < today),
    lost: total((day) => day >= today),
    unrecorded: run?.gainsOff === true,
  };
}

/** The Menu's Exit, while it asks. */
function ExitAsk(p: {
  readonly overlays: StartState;
  readonly run: PlayWorkWeek["run"];
  readonly onExit: () => void;
}): JSX.Element | null {
  if (!p.overlays.exitOpen) return null;
  return (
    <ExitDialog
      {...exitAmounts(p.run)}
      challengePp={p.run?.challenge === undefined ? undefined : p.run.pp}
      onExit={p.onExit}
      onStay={() => {
        p.overlays.setExitOpen(false);
      }}
    />
  );
}

/** The Settings dialog for this screen. */
function SettingsFor(p: {
  readonly props: PlayScreenProps;
  readonly setPaused: (on: boolean) => void;
  readonly recap: Recap;
  readonly run: PlayWorkWeek["run"];
  readonly tab: string | undefined;
}): JSX.Element {
  return (
    <SettingsDialog
      startTab={p.tab}
      name={p.props.title ?? p.props.spec.name}
      renderSettings={p.props.renderSettings}
      saves={p.recap.saves.list}
      onLoad={p.recap.resume}
      onClose={() => {
        p.setPaused(false);
      }}
      log={p.props.log}
    />
  );
}

/** The floor picker (stairs/elevator). */
export function Picker(props: {
  readonly hud: HudState | undefined;
  readonly paused: boolean;
  readonly session: { current: GameSession | undefined };
}): JSX.Element | null {
  const { hud } = props;
  return hud?.choice && !props.paused ? (
    <FloorPicker
      choice={hud.choice}
      onPick={(floorId) => {
        props.session.current?.chooseFloor(floorId);
      }}
    />
  ) : null;
}

/** Applies saved display settings to the running session whenever they change. */
function useApplyGraphics(g: PlayGraphics, session: { current: GameSession | undefined }): void {
  useEffect(() => {
    session.current?.applyGraphics(g);
  }, [g.quality, g.lowWalls, g.cameraRotationSpeed, g.perfStats, g.fpsCap, g.style]);
}

/** The play screen and its windows wear the style; the main menu and editor never do. */
function useInterfaceStyle(style: PlayGraphics["style"]): void {
  useEffect(() => {
    document.documentElement.dataset.style = style;
    return () => {
      delete document.documentElement.dataset.style;
    };
  }, [style]);
}

/**
 * Display settings and the game speed reach a running session at once (SCR-1110); returns the
 * interface scale.
 */
export function useApplySettings(
  props: PlayScreenProps,
  session: { current: GameSession | undefined },
): Record<string, number> {
  useApplyGraphics(props.graphics, session);
  useInterfaceStyle(props.graphics.style);
  useEffect(() => {
    session.current?.setSpeed(props.speed ?? 1);
  }, [props.speed]);
  const style = useUiScaleStyle(props.graphics.ui);
  useNoticePlacement(Object.values(style).join());
  return style;
}

function FloorPicker({
  choice,
  onPick,
}: {
  readonly choice: FloorChoice;
  readonly onPick: (floorId: string | undefined) => void;
}): JSX.Element {
  const title = choice.kind === "elevator" ? "Elevator" : "Stairs";
  return (
    <div class="play__dialog" role="dialog" aria-modal="true" aria-label={title}>
      <div class="dialog-head">
        <h2>{title}</h2>
        <CloseButton
          label="Stay here"
          onClose={() => {
            onPick(undefined);
          }}
        />
      </div>
      <div class="play__floors">
        {[...choice.options]
          .sort((a, b) => b.level - a.level)
          .map((o) => (
            <Button
              key={o.floorId}
              variant="primary"
              why={o.floorId === choice.currentFloorId ? "You are on this floor." : o.locked}
              onClick={() => {
                onPick(o.floorId);
              }}
            >
              {o.direction === "up" ? "↑ " : o.direction === "down" ? "↓ " : ""}
              {o.name}
              {o.locked !== undefined ? " (locked)" : ""}
            </Button>
          ))}
      </div>
      {choice.options.map((o) =>
        o.locked !== undefined ? (
          <p key={o.floorId} class="play__floor-locked">
            {o.locked}
          </p>
        ) : null,
      )}
    </div>
  );
}

type Controls = readonly (readonly [string, string])[];

/** Every control of a PC and of a phone, shown on the Settings dialog's Controls tab. */
export const CONTROLS: Readonly<Record<ControlsKind, Controls>> = {
  mouse: [
    ["WASD or arrows", "Move"],
    ["Q / E", "Sidestep (first person)"],
    ["Click", "Walk or use"],
    ["F", "Interact"],
    ["Right-drag", "Turn view"],
    ["Wheel", "Zoom"],
    ["M or Tab", "Map"],
    ["T", "Tasks"],
    ["C", "Calendar"],
    ["R", "Directory"],
    ["H", "Me"],
    ["G", "Settings"],
    ["X", "Exit"],
    ["Enter", "Chat"],
    ["Esc", "Menu"],
  ],
  touch: [
    ["Tap", "Walk or use"],
    ["Drag", "Turn view"],
    ["Pinch", "Zoom"],
    ["Left thumb", "Move (first person)"],
    ["Right thumb", "Look (first person)"],
    ["Menu button", "Map, Tasks, Calendar, and more"],
  ],
};

/**
 * The Settings dialog: Saves, Controls, the settings tabs and Log (the start menu's Settings line,
 * or key G). Its top stays put while the tabs change its height.
 */
function SettingsDialog(props: {
  readonly name: string;
  readonly renderSettings: PlayScreenProps["renderSettings"];
  readonly saves: readonly RunSave[];
  readonly onLoad: (save: RunSave | undefined) => void;
  readonly onClose: () => void;
  readonly log: LogPort | undefined;
  readonly startTab: string | undefined;
}): JSX.Element {
  const words = useStationWords();
  const [tab, setTab] = useState("saves");
  const extra: readonly TabSpec[] = [
    {
      id: "saves",
      label: "Saves",
      content: <SavesList saves={props.saves} onResume={props.onLoad} />,
    },
    {
      id: "controls",
      label: "Controls",
      content: (
        <>
          <ControlsCard kind={controlsKind()} />
          <dl class="play__controls">
            {CONTROLS[controlsKind()].map(([keys, what]) => (
              <div key={keys}>
                <dt>{keys}</dt>
                <dd>{fillStation(what, words)}</dd>
              </div>
            ))}
          </dl>
        </>
      ),
    },
    ...(props.log ? [{ id: "log", label: "Log", content: <LogPanel log={props.log} /> }] : []),
  ];
  return (
    <div class="play__scrim play__scrim--top">
      <div
        class="play__dialog play__dialog--pause"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
      >
        <div class="dialog-head">
          <div>
            <h2>Settings</h2>
            <p class="dialog-head__sub">{props.name}</p>
          </div>
          <CloseButton onClose={props.onClose} autoFocus />
        </div>
        <div class="play__pause-body">
          {props.renderSettings ? (
            props.renderSettings(extra, props.startTab)
          ) : (
            <Tabs label="Settings" tabs={extra} selected={tab} onSelect={setTab} />
          )}
        </div>
      </div>
    </div>
  );
}
