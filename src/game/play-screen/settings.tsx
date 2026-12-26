import { type GameSession } from "../session";
import { type JSX } from "preact";
import { CharacterSheet } from "../CharacterSheet";
import { placeName } from "../interactions";
import { IntroPopup } from "../IntroPopup";
import { StartWait } from "../StartWait";
import { type DebugInfo, type HudState } from "../session/types";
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
          lives={p.ww.run?.spareMisses}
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
      <StartWait active={p.overlays.popupOpen && !p.overlays.popupShown} />
      <RecapCard recap={p.recap} run={p.ww.run} session={p.session} onQuit={p.props.onQuit} />
      <ExitAsk overlays={p.overlays} run={p.ww.run} onExit={p.props.onQuit} />
      {p.paused ? (
        <SettingsFor props={p.props} setPaused={p.setPaused} recap={p.recap} run={p.ww.run} />
      ) : null}
    </>
  );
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
      ep={p.run?.ep ?? 0}
      pp={p.run?.pp ?? 0}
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
}): JSX.Element {
  return (
    <SettingsDialog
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

/** The floor picker (stairs/elevator) and the performance overlay. */
export function PickerAndStats(props: {
  readonly hud: HudState | undefined;
  readonly paused: boolean;
  readonly session: { current: GameSession | undefined };
}): JSX.Element {
  const { hud } = props;
  return (
    <>
      {hud?.choice && !props.paused ? (
        <FloorPicker
          choice={hud.choice}
          onPick={(floorId) => {
            props.session.current?.chooseFloor(floorId);
          }}
        />
      ) : null}
      {hud?.debug ? <DebugOverlay info={hud.debug} /> : null}
    </>
  );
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

/** Every control, shown on the Settings dialog's Controls tab (human feedback). */
export const CONTROLS: readonly (readonly [string, string])[] = [
  ["WASD or arrows", "Move"],
  ["Q / E", "Sidestep (first person)"],
  ["Click or tap", "Walk or use"],
  ["Right-drag or touch drag", "Turn view"],
  ["Wheel or pinch", "Zoom"],
  ["Joystick", "Move (first person)"],
  ["M or Tab", "Map"],
  ["T", "Tasks"],
  ["C", "Calendar"],
  ["R", "Directory"],
  ["H", "Me"],
  ["G", "Settings"],
  ["X", "Exit"],
  ["Enter", "Chat"],
  ["Esc", "Menu"],
];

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
}): JSX.Element {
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
        <dl class="play__controls">
          {CONTROLS.map(([keys, what]) => (
            <div key={keys}>
              <dt>{keys}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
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
            props.renderSettings(extra)
          ) : (
            <Tabs label="Settings" tabs={extra} selected={tab} onSelect={setTab} />
          )}
        </div>
      </div>
    </div>
  );
}

function DebugOverlay({ info }: { readonly info: DebugInfo }): JSX.Element {
  return (
    <pre class="play__debug" aria-label="Performance overlay">
      {[
        `fps    ${info.fps.toFixed(0)}`,
        `frame  ${info.frameMs.toFixed(1)} ms`,
        `tick   ${info.tickMs.toFixed(2)} ms`,
        `floor  ${info.floorLoadMs === undefined ? "–" : `${info.floorLoadMs.toFixed(0)} ms load`}`,
        `draws  ${String(info.drawCalls)}`,
        `tris   ${String(info.triangles)}`,
        `cell   ${info.cellFlags}`,
      ].join("\n")}
    </pre>
  );
}
