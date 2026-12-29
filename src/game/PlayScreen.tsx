import { StationContext } from "./station-words";
import { COMPUTER_WORDS } from "../workweek";
import { type WorkWeekRun } from "../workweek";
import { TeleportGate } from "./TeleportConfirm";
import "./play.css";
import "./compact.css";
import "./assist.css";
import { type ComponentChildren, type ComponentProps, type JSX } from "preact";
import { useState } from "preact/hooks";
import { TextSpeedContext } from "./dock/Speech";
import { type HudState } from "./session/types";
import { useSounds } from "./sound/hooks";
import { aiContext } from "./ai-chat";
import { AssistBanner } from "./AssistBanner";
import { StartMenu } from "./StartMenu";
import { AssistContext } from "./AssistBar";
import { PortraitStyle } from "./portrait-style";
import { type SoundPlayer } from "./sound/player";
import { GameSound, type PlaySound } from "./sound/context";
import { FIRST_LOADING, type Loading, type PlayScreenProps } from "./play-screen/types";
import {
  spotHandlers,
  useAssistedSession,
  useEventfulProps,
  useGreeting,
  useHintNews,
  usePickupNews,
  useViewRefs,
} from "./play-screen/use-session";
import { startState, useOverlayState, usePlayInput, windowOpen } from "./play-screen/overlays";
import { Dialogs, Picker, useApplySettings } from "./play-screen/settings";
import { DayAndComputer, usePlayWorkWeek } from "./play-screen/computer";
import { useRecap } from "./play-screen/recap";
import { useGameHelp } from "./play-screen/help";
import { Corner, Hud, LoadingScreen, PlayerHud, Popups } from "./play-screen/hud";
import { PlayChat, chatBlocked, countedChat } from "./play-screen/chat";

/**
 * Fullscreen Play mode (doc 08 §8): 3D view, minimap, HUD, floor picker,
 * Settings dialog (T) with settings and controls, and the optional performance overlay.
 */
export function PlayScreen(rawProps: PlayScreenProps): JSX.Element {
  const { canvas, minimap, session } = useViewRefs();
  const [hud, setHud] = useState<HudState | undefined>(undefined);
  const { props, events } = useEventfulProps(rawProps, hud);
  const o = useOverlayState(props.world !== undefined, props.help?.on === true);
  const uiStyle = useApplySettings(props, session);
  const ww = usePlayWorkWeek(props, session, o, hud !== undefined);
  const [loading, setLoading] = useState<Loading | undefined>(FIRST_LOADING);
  const sounds = useSounds(props.world, ww.run, props.volumes);
  usePickupNews(ww.run, sounds.player, props.onNotice);
  useHintNews(ww.run, events, hud);
  const recap = useRecap(ww, session, o, events, props.progress, sounds.player);
  const greet = useGreeting(ww.run, sounds.player);
  const start = startState(o, !loading, hud);
  const assist = useAssistedSession(props, { canvas, minimap, session }, ww, start, recap, hud, {
    setHud,
    setLoading,
    ...spotHandlers(props, recap, ww, sounds),
    ...greet.handlers,
  });
  const entries = usePlayInput(props, session, o, recap, ww, hud, sounds.player);
  const help = { setting: props.help, auto: assist.active, hidden: !!loading || !!props.held };
  useGameHelp(ww, o, recap, hud, help);
  return (
    <PlayContexts assist={assist} player={sounds.player} of={props} run={ww.run} style={uiStyle}>
      <canvas ref={canvas} class="play__view" aria-label={`3D view of ${props.spec.name}`} />
      {loading ? <LoadingScreen name={props.title ?? props.spec.name} loading={loading} /> : null}
      <Corner
        hud={hud}
        minimap={minimap}
        session={session}
        covered={o.startOpen || windowOpen(o, recap, ww, hud)}
      />
      <Hud hud={hud} autoPlaying={assist.active} session={session} />
      <PlayerHud hud={hud} world={props.world} ww={ww} o={o} session={session} />
      <Popups spec={props.spec} session={session.current} {...o} />
      <PlayChat
        sound={sounds.player}
        props={props}
        session={session}
        ww={ww}
        recap={recap}
        blocked={chatBlocked(o, hud)}
        openSignal={o.chatOpen}
        {...greet.sinks}
        events={events}
      />
      <DayAndComputer
        hud={hud}
        computer={ww.computer}
        chat={countedChat(props.chat, recap.countAi)}
        ww={ww}
        paused={o.paused || props.held === true}
        menuOpen={(o.bigMap || o.sheetOpen || o.exitOpen) && !o.paused}
        popupOpen={o.popupOpen}
        session={session}
        recap={recap}
        hintMark={assist.mark}
        ai={() => aiContext(props.world, ww.run, events)}
        screen={props}
        sound={sounds.player}
      />
      <div class="play__fade" style={{ opacity: hud?.fade ?? 1 }} aria-hidden="true" />
      {hud?.warp ? <div key={hud.warp} class="play__warp" aria-hidden="true" /> : null}
      <Picker hud={hud} paused={o.paused} session={session} />
      <AssistBanner assist={assist} />
      <StartMenu entries={entries} open={o.startOpen} onOpenChange={o.setStartOpen} />
      <Dialogs
        props={props}
        recap={recap}
        ww={ww}
        session={session}
        paused={o.paused}
        setPaused={o.setPaused}
        overlays={start}
      />
    </PlayContexts>
  );
}

/** What anything on the Play screen can reach: the auto play helper and the sounds. */
function PlayContexts(props: {
  readonly assist: ComponentProps<typeof AssistContext.Provider>["value"];
  readonly player: SoundPlayer | undefined;
  readonly of: PlayScreenProps;
  readonly run: WorkWeekRun | undefined;
  readonly style: Record<string, string | number>;
  readonly children: ComponentChildren;
}): JSX.Element {
  const play: PlaySound = (sound, rate) => props.player?.ui(sound, rate);
  return (
    <AssistContext.Provider value={props.assist}>
      <StationContext.Provider value={props.run?.words ?? COMPUTER_WORDS}>
        <GameSound.Provider value={play}>
          <TextSpeedContext.Provider value={props.of.textSpeed ?? "normal"}>
            <PortraitStyle.Provider value={props.of.graphics.style}>
              <div class="play" style={props.style}>
                <TeleportGate run={props.run}>{props.children}</TeleportGate>
              </div>
            </PortraitStyle.Provider>
          </TextSpeedContext.Provider>
        </GameSound.Provider>
      </StationContext.Provider>
    </AssistContext.Provider>
  );
}
