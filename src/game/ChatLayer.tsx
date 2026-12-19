import type { JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  CHAT_MAX_CHARS,
  ChatController,
  type ChatEntry,
  type ChatLlm,
  type ChatPerson,
  type ChatSpot,
} from "./chat";
import "./workweek.css";

/** What the chat needs from the Play screen. */
export interface ChatLayerProps {
  readonly llm: ChatLlm | undefined;
  readonly people: readonly ChatPerson[];
  readonly spot: () => ChatSpot | undefined;
  readonly speak: (who: string, text: string | undefined) => void;
  readonly onAiMessage: () => void;
  /** Something else (a panel, the computer, a menu, a floor choice) owns the keyboard. */
  readonly busy: boolean;
  /** Counts up each time something else (the start menu) asks to open the chat input. */
  readonly openSignal?: number;
}

/**
 * Enter opens a small input; what you type shows in a bubble over your head and in the chat
 * window, and the closest coworker in the room answers through the LLM (WW1.1 playtest 18).
 */
export function ChatLayer(props: ChatLayerProps): JSX.Element {
  const latest = useRef(props);
  latest.current = props;
  const chat = useMemo(
    () =>
      new ChatController({
        get llm() {
          return latest.current.llm;
        },
        get people() {
          return latest.current.people;
        },
        spot: () => latest.current.spot() ?? { floorId: "", roomId: undefined, pos: [0, 0] },
        speak: (who, text) => {
          latest.current.speak(who, text);
        },
        onAiMessage: () => {
          latest.current.onAiMessage();
        },
      }),
    [],
  );
  const [open, setOpen] = useState(false);
  const [, bump] = useState(0);
  useEffect(
    () =>
      chat.subscribe(() => {
        bump((n) => n + 1);
      }),
    [chat],
  );
  const signal = useRef(props.openSignal ?? 0);
  useEffect(() => {
    if ((props.openSignal ?? 0) === signal.current) return;
    signal.current = props.openSignal ?? 0;
    if (!props.busy) setOpen(true);
  }, [props.openSignal]);
  useEnterKey(latest, () => {
    setOpen(true);
  });
  const send = (text: string): void => {
    setOpen(false);
    void chat.say(text);
  };
  return (
    <>
      <ChatLog entries={chat.log} />
      {open && !props.busy ? (
        <ChatInput
          onSend={send}
          onCancel={() => {
            setOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

/** Enter (not while typing, on a button, or when something else owns the keyboard) opens chat. */
function useEnterKey(latest: { current: ChatLayerProps }, open: () => void): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code !== "Enter" && e.code !== "NumpadEnter") return;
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

function ChatInput(props: {
  readonly onSend: (text: string) => void;
  readonly onCancel: () => void;
}): JSX.Element {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.focus();
  }, []);
  return (
    <form
      class="chat__input"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSend(field.current?.value ?? "");
      }}
    >
      <input
        ref={field}
        type="text"
        maxLength={CHAT_MAX_CHARS}
        placeholder="Say something… (Enter sends, Esc cancels)"
        aria-label="Chat message"
        autocomplete="off"
        onKeyDown={(e) => {
          // Keep movement, hotkeys and the pause key from seeing what is typed.
          e.stopPropagation();
          if (e.code === "Escape") props.onCancel();
        }}
      />
    </form>
  );
}

function ChatLog(props: { readonly entries: readonly ChatEntry[] }): JSX.Element | null {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [props.entries.length]);
  if (props.entries.length === 0) return null;
  return (
    <div class="chat__log" role="log" aria-label="Chat">
      {props.entries.map((e) => (
        <p key={e.id} class={`chat__line chat__line--${e.from}`}>
          {e.name ? <strong>{e.name}: </strong> : null}
          {e.text}
        </p>
      ))}
      <div ref={end} />
    </div>
  );
}
