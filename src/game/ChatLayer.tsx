import { isKey } from "./keybindings";
import type { JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  CHAT_MAX_CHARS,
  ChatController,
  type ChatEntry,
  type ChatCone,
  type ChatLlm,
  type ChatPerson,
  type ChatSocial,
  type ChatSpot,
} from "./chat";
import { formatStamp } from "../workweek";
import type { OfficeContext } from "./llm-context";
import { eventTab, type EventLog, type EventTab, type GameEvent } from "./events";
import "./workweek.css";

import { isCompactScreen } from "./ui-scale";
import { useChatIdle } from "./chat-idle";
/** What the chat needs from the Play screen. */
export interface ChatLayerProps {
  readonly llm: ChatLlm | undefined;
  readonly people: readonly ChatPerson[];
  /** The office as the NPC prompt sees it (time, player identity). */
  readonly office?: () => OfficeContext;
  readonly spot: () => ChatSpot | undefined;
  /** The player's frontal cone, or undefined when not in play. */
  readonly cone: () => ChatCone | undefined;
  /** The input has the keys: show (true) or hide (false) the aiming triangle on the ground. */
  readonly onAim?: (on: boolean) => void;
  readonly speak: (who: string, text: string | undefined) => void;
  readonly onAiMessage: () => void;
  /** A typed command (a tester code); returns what it did. */
  readonly command?: (text: string) => string | undefined;
  /** An NPC answered the player. */
  readonly onInteraction?: (personId: string) => void;
  /** The player's line is addressed to this NPC (walkers stop, SCR-110). */
  readonly onAddress?: (personId: string) => void;
  /** Social capital scoring of chat messages (SCR-090); left out, chat scores nothing. */
  readonly social?: ChatSocial | undefined;
  /** The notification history shown in the Notifications and Updates tabs. */
  readonly events: EventLog;
  /** Something else (a panel, the computer, a menu, a floor choice) owns the keyboard. */
  readonly busy: boolean;
  /** The player sent a message: their voice is heard (SCR-1211). */
  readonly onSay?: () => void;
  /** Counts up each time something else (the start menu) asks to open the chat. */
  readonly openSignal?: number;
  /** Filled with a function that shows an NPC's greeting (bubble and chat line, SCR-170). */
  readonly greetSink?: {
    /** `overheard`: said to another NPC, so it gets a bubble and no chat line. */
    current: ((personId: string, text: string, overheard?: boolean) => void) | undefined;
  };
  /** Filled with this screen's chat log, so a reloaded day can put it back (SCR-781). */
  readonly logSink?: { current: ChatController | undefined };
  /** Filled with a function that shows the player's thought (SCR-854). */
  readonly thoughtSink?: { current: ((text: string) => void) | undefined };
}

/** Shows the player's thoughts; one that comes while a dialog is open waits for it to close. */
function useThoughtSink(chat: ChatController, latest: { current: ChatLayerProps }): void {
  const waiting = useRef<string | undefined>(undefined);
  useEffect(() => {
    const sink = latest.current.thoughtSink;
    if (sink)
      sink.current = (text) => {
        if (latest.current.busy) waiting.current = text;
        else chat.muse(text);
      };
    return () => {
      if (sink) sink.current = undefined;
    };
  }, [chat, latest]);
  const busy = latest.current.busy;
  useEffect(() => {
    if (busy || waiting.current === undefined) return;
    chat.muse(waiting.current);
    waiting.current = undefined;
  }, [busy, chat]);
}

type Tab = "chat" | "events" | EventTab;

const TABS: readonly { readonly id: Tab; readonly label: string }[] = [
  { id: "chat", label: "Chat" },
  { id: "events", label: "Events" },
  { id: "notifications", label: "Notifications" },
  { id: "updates", label: "Updates" },
];

/**
 * The chat window, in the manner of an MMO: tabs Chat, Events (notifications and updates together),
 * Notifications and Updates above a scrolling history, and the input at the bottom. Enter (or the start menu's Chat line) opens it and focuses the input;
 * what you type shows in a bubble over your head, and the nearest NPC in the frontal cone answers
 * through the LLM (WW1.1 playtest 18; WW1.1 round 2, 4, 10-12).
 */
export function ChatLayer(props: ChatLayerProps): JSX.Element | null {
  const latest = useRef(props);
  latest.current = props;
  const chat = useChatController(latest);
  if (props.logSink) props.logSink.current = chat;
  useThoughtSink(chat, latest);
  useEffect(() => {
    const sink = latest.current.greetSink;
    if (sink)
      sink.current = (id, text, overheard) => {
        if (overheard) chat.mutter(id, text);
        else chat.greet(id, text);
      };
    return () => {
      if (sink) sink.current = undefined;
    };
  }, [chat]);
  // On a phone the window would cover the view, so it starts closed there (SCR-251).
  const [open, setOpen] = useState(() => !isCompactScreen());
  const [tab, setTab] = useState<Tab>("chat");
  const [focusTick, setFocusTick] = useState(0);
  const [, bump] = useState(0);
  useEffect(
    () =>
      chat.subscribe(() => {
        bump((n) => n + 1);
      }),
    [chat],
  );
  useEffect(
    () =>
      props.events.subscribe(() => {
        bump((n) => n + 1);
      }),
    [props.events],
  );
  const show = (): void => {
    setOpen(true);
    setTab("chat");
    setFocusTick((n) => n + 1);
  };
  const signal = useRef(props.openSignal ?? 0);
  useEffect(() => {
    if ((props.openSignal ?? 0) === signal.current) return;
    signal.current = props.openSignal ?? 0;
    if (!props.busy) show();
  }, [props.openSignal]);
  useEnterKey(latest, show);
  const win = useChatIdle(!open, [chat.log.length, props.events.entries.length, tab, focusTick]);
  if (!open) return null;
  return (
    <section
      class={`chatwin${win.faded ? " chatwin--faded" : ""}`}
      aria-label="Chat window"
      {...win.holds}
    >
      <ChatBar
        pinned={win.pinned}
        onPin={win.togglePin}
        tab={tab}
        onTab={(t) => {
          setTab(t);
          if (t === "chat") setFocusTick((n) => n + 1);
        }}
        onClose={() => {
          setOpen(false);
        }}
      />
      <ChatPane
        tab={tab}
        chat={chat}
        events={props.events}
        focusTick={focusTick}
        latest={latest}
        onClose={() => {
          setOpen(false);
        }}
      />
    </section>
  );
}

/** The open tab: the chat and its input, or a list of what happened. */
function ChatPane(props: {
  readonly tab: Tab;
  readonly chat: ChatController;
  readonly events: EventLog;
  readonly focusTick: number;
  readonly latest: { current: ChatLayerProps };
  readonly onClose: () => void;
}): JSX.Element {
  const { tab, chat, latest } = props;
  if (tab !== "chat") return <EventsList tab={tab} entries={props.events.entries} />;
  return (
    <>
      <ChatLog entries={chat.log} />
      <ChatInput
        focusTick={props.focusTick}
        onAim={(on) => latest.current.onAim?.(on)}
        onSend={(text) => {
          send(chat, latest.current, text);
        }}
        onClose={props.onClose}
      />
    </>
  );
}

/** Sends what was typed, and sounds the player's voice for it. */
function send(chat: ChatController, props: ChatLayerProps, text: string): void {
  if (text.trim() !== "") props.onSay?.();
  void chat.say(text);
}

/** The tabs, the pin and the close button. */
function ChatBar(props: {
  readonly pinned: boolean;
  readonly onPin: () => void;
  readonly tab: Tab;
  readonly onTab: (t: Tab) => void;
  readonly onClose: () => void;
}): JSX.Element {
  return (
    <div class="chatwin__bar">
      <div role="tablist" class="chatwin__tabs">
        {TABS.map(({ id: t, label }) => (
          <button
            key={t}
            type="button"
            role="tab"
            class={`chatwin__tab chatwin__tab--${t}${props.tab === t ? " is-on" : ""}`}
            aria-selected={props.tab === t}
            onClick={() => {
              props.onTab(t);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        class={`chatwin__pin${props.pinned ? " is-on" : ""}`}
        aria-label="Pin chat window"
        aria-pressed={props.pinned}
        title={props.pinned ? "Unpin: fades when quiet" : "Pin: stays on screen"}
        onClick={props.onPin}
      >
        <PinIcon />
      </button>
      <button
        type="button"
        class="chatwin__close"
        aria-label="Close chat window"
        onClick={props.onClose}
      >
        ×
      </button>
    </div>
  );
}

/** A pushpin in the bar's own ink, filled while the window is pinned (SCR-1900). */
function PinIcon(): JSX.Element {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        class="chatwin__pin-head"
        d="M5 1.5h6M6 1.5v5L3.5 9.5h9L10 6.5v-5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path d="M8 9.5v5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    </svg>
  );
}

/** The one controller of this screen's chat, kept for as long as the screen lives. */
function useChatController(latest: { current: ChatLayerProps }): ChatController {
  return useMemo(
    () =>
      new ChatController({
        get llm() {
          return latest.current.llm;
        },
        get people() {
          return latest.current.people;
        },
        spot: () => latest.current.spot() ?? { floorId: "", roomId: undefined, pos: [0, 0] },
        cone: () => latest.current.cone(),
        speak: (who, text) => {
          latest.current.speak(who, text);
        },
        onAiMessage: () => {
          latest.current.onAiMessage();
        },
        onInteraction: (id) => {
          latest.current.onInteraction?.(id);
        },
        onAddress: (id) => {
          latest.current.onAddress?.(id);
        },
        command: (text) => latest.current.command?.(text),
        now: () => latest.current.events.now(),
        office: () => latest.current.office?.() ?? {},
        get social() {
          return latest.current.social;
        },
      }),
    [],
  );
}

/** Enter (not while typing, on a button, or when something else owns the keyboard) opens chat. */
function useEnterKey(latest: { current: ChatLayerProps }, open: () => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!isKey(e, "confirm")) return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || latest.current.busy) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
      if (tag === "SELECT") return;
      e.preventDefault();
      open();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

/** The input line: Enter sends and hands the keys back to the game; Esc closes the window. */
function ChatInput(props: {
  readonly focusTick: number;
  readonly onAim: (on: boolean) => void;
  readonly onSend: (text: string) => void;
  readonly onClose: () => void;
}): JSX.Element {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Open on the Chat tab from the start without taking the keys; focus only when asked.
    if (props.focusTick > 0) field.current?.focus();
  }, [props.focusTick]);
  // The triangle goes away if the input disappears while it still has the keys.
  useEffect(
    () => () => {
      props.onAim(false);
    },
    [],
  );
  return (
    <form
      class="chatwin__input"
      onSubmit={(e) => {
        e.preventDefault();
        const f = field.current;
        if (!f) return;
        if (f.value.trim() !== "") props.onSend(f.value);
        f.value = "";
        f.blur();
      }}
    >
      <input
        ref={field}
        type="text"
        maxLength={CHAT_MAX_CHARS}
        placeholder="Say something… (Enter sends, Esc closes)"
        aria-label="Chat message"
        autocomplete="off"
        onFocus={() => {
          props.onAim(true);
        }}
        onBlur={() => {
          props.onAim(false);
        }}
        onKeyDown={(e) => {
          // Keep movement, hotkeys and the settings key from seeing what is typed.
          e.stopPropagation();
          if (isKey(e, "cancel")) props.onClose();
        }}
      />
    </form>
  );
}

/** "[Mon 9:05 AM]", or nothing when the game has no clock. */
function Stamp(props: { readonly minute: number | undefined }): JSX.Element | null {
  if (props.minute === undefined) return null;
  return <time class="chatwin__time">[{formatStamp(props.minute)}] </time>;
}

/** A scrolling list that stays at its end as lines are added. */
function Scroller(props: {
  readonly count: number;
  readonly label: string;
  readonly children: JSX.Element | JSX.Element[] | null;
}): JSX.Element {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [props.count]);
  return (
    <div class="chatwin__body" role="log" aria-label={props.label}>
      {props.children}
      <div ref={end} />
    </div>
  );
}

function ChatLog(props: { readonly entries: readonly ChatEntry[] }): JSX.Element {
  return (
    <Scroller count={props.entries.length} label="Chat">
      {props.entries.map((e) => (
        <p key={e.id} class={`chat__line chat__line--${e.from}`}>
          <Stamp minute={e.minute} />
          {e.name ? <strong>{e.name}: </strong> : null}
          {e.text}
        </p>
      ))}
    </Scroller>
  );
}

function EventsList(props: {
  readonly tab: Exclude<Tab, "chat">;
  readonly entries: readonly GameEvent[];
}): JSX.Element {
  const entries = props.entries.filter(
    (e) => props.tab === "events" || eventTab(e.kind) === props.tab,
  );
  return (
    <Scroller
      key={props.tab}
      count={entries.length}
      label={TABS.find((t) => t.id === props.tab)?.label ?? ""}
    >
      {entries.map((e) => (
        <p key={e.id} class={`chat__line chat__line--${eventTab(e.kind)}`}>
          <Stamp minute={e.minute} />
          {e.text}
          {e.action ? (
            <button type="button" class="chat__action" onClick={e.action.run}>
              {e.action.label}
            </button>
          ) : null}
        </p>
      ))}
    </Scroller>
  );
}
