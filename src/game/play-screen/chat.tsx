import { type GameSession } from "../session";
import { type EventLog } from "../events";
import { type SoundPlayer } from "../sound/player";
import { type JSX } from "preact";
import { useMemo } from "preact/hooks";
import { ChatLayer } from "../ChatLayer";
import { officeContext } from "../ai-chat";
import { runCheat } from "../cheats";
import { EMOTES, emoteCommand } from "../../core";
import { runSocial, type ChatPerson } from "../chat";
import { type SessionScene } from "../workweek-scene";
import { type ChatPort } from "../ComputerScreen";
import { type HudState } from "../session/types";
import { type PlayScreenProps, type PlayWorkWeek, type Recap } from "./types";
import { logInteraction } from "./recap";
import { type useOverlayState } from "./overlays";

/** Enter-to-chat: bubbles, the chat log and NPC replies. */
export function PlayChat(props: {
  readonly props: PlayScreenProps;
  readonly session: { current: GameSession | undefined };
  readonly ww: PlayWorkWeek;
  /** Counts each NPC LLM reply; no chat while its scorecard is up. */
  readonly recap: Recap;
  /** The Settings dialog, a map, the Log or a floor choice is open. */
  readonly blocked: boolean;
  /** Counts up each time the start menu's Chat line is chosen. */
  readonly openSignal: number;
  readonly greetSink: { current: ((id: string, text: string) => void) | undefined };
  readonly thoughtSink: { current: ((text: string) => void) | undefined };
  /** The notification history for the Notifications and Updates tabs (also the source of time stamps). */
  readonly events: EventLog;
  readonly sound: SoundPlayer | undefined;
}): JSX.Element {
  const { ww, recap } = props;
  const { chat, scene } = props.props;
  const people = useMemo(() => chatPeople(scene), [scene]);
  return (
    <ChatLayer
      llm={chat}
      office={() => officeContext(props.props.world, props.events.now())}
      people={people}
      spot={() => props.session.current?.chatSpot()}
      cone={() => props.session.current?.viewCone()}
      onAim={(on) => {
        props.session.current?.setChatAim(on);
      }}
      speak={(who, text) => {
        props.session.current?.setSpeech(who, text);
      }}
      command={(text) => {
        const emote = emoteCommand(text);
        if (emote) {
          props.session.current?.emote("player", emote);
          return EMOTES[emote].said;
        }
        return runCheat(text, {
          run: ww.run,
          progress: props.props.progress,
          endWeek: (day) => props.session.current?.endDayNow(day),
        });
      }}
      onAiMessage={recap.countAi}
      onInteraction={(id) => {
        logInteraction(props.props, recap, ww.run, id);
      }}
      onAddress={(id) => {
        props.session.current?.pauseNpc(id);
      }}
      social={ww.run ? runSocial(ww.run) : undefined}
      openSignal={props.openSignal}
      greetSink={props.greetSink}
      logSink={recap.logs.chat}
      thoughtSink={props.thoughtSink}
      events={props.events}
      onSay={() => props.sound?.say()}
      busy={props.blocked || recap.dayEnd !== undefined || ww.modal !== undefined || ww.computer}
    />
  );
}

/** The NPCs chat can reach: who they are and where they stand. */
/** Who can answer a chat; floor, room and position stay live for walkers (SCR-110). */
function chatPeople(scene: SessionScene | undefined): ChatPerson[] {
  return (scene?.decor.npcs ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    title: c.title,
    personality: c.manner ?? c.personality.label,
    get floorId() {
      return c.floorId;
    },
    get roomId() {
      return c.roomId;
    },
    get position() {
      return c.position;
    },
  }));
}

/** The AI Chat port, counting each reply as an AI message (run and scorecard). */
export function countedChat(chat: ChatPort | undefined, count: () => void): ChatPort | undefined {
  if (!chat) return chat;
  return {
    ...chat,
    send: async (messages, signal) => {
      const reply = await chat.send(messages, signal);
      count();
      return reply;
    },
  };
}

/** A dialog, a map or a floor choice is up: the chat takes no input. */
export function chatBlocked(
  o: ReturnType<typeof useOverlayState>,
  hud: HudState | undefined,
): boolean {
  return o.paused || o.popupOpen || o.bigMap || hud?.choice !== undefined;
}
