import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { LlmMessage } from "../core";

/** The LLM endpoint as the in-game AI Chat app sees it (issue #40). */
export interface ChatPort {
  /** False when no LLM endpoint is configured: the app is grayed out. */
  readonly available: boolean;
  /** Where messages go, shown in the app's intro (no key or secrets). */
  readonly endpoint?: string;
  readonly model?: string;
  /** Sends the conversation and resolves with the assistant's reply. */
  send(messages: readonly LlmMessage[], signal?: AbortSignal): Promise<string>;
}

/** An extra desktop app (Work Week Inbox and Tasks). */
export interface ComputerApp {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  /** A count shown on the icon (unread mail, active tasks); 0 hides it. */
  readonly badge?: number;
  readonly render: () => ComponentChildren;
}

const SYSTEM_PROMPT =
  "You are the AI assistant on an office computer in the 9to5 game. Answer briefly and helpfully.";

/**
 * The computer station's screen (issue #40): a desktop with apps. "AI Chat" talks to the
 * configured LLM endpoint and is grayed out without one. Esc or Close shuts it.
 */
export function ComputerScreen(props: {
  readonly chat: ChatPort | undefined;
  readonly onClose: () => void;
  readonly apps?: readonly ComputerApp[];
  /** The AI Chat conversation, kept by the caller so it survives closing the computer. */
  readonly history: readonly LlmMessage[];
  readonly onHistory: (messages: LlmMessage[]) => void;
}): JSX.Element {
  const [app, setApp] = useState<string>("desktop");
  const extra = props.apps?.find((a) => a.id === app);
  const onClose = useRef(props.onClose);
  onClose.current = props.onClose;
  useEffect(() => {
    // Capture every key while the computer is open, so typing never moves the player.
    const onKey = (e: KeyboardEvent): void => {
      e.stopImmediatePropagation();
      if (e.code === "Escape") onClose.current();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  const chatOk = props.chat?.available === true;
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label="Computer">
      <div class="computer__screen computer__screen--computer">
        <div class="computer__bar">
          <span>{app === "chat" ? "AI Chat" : (extra?.label ?? "Desktop")}</span>
          <span class="computer__bar-actions">
            {app !== "desktop" ? (
              <button
                type="button"
                class="computer__button"
                onClick={() => {
                  setApp("desktop");
                }}
              >
                Back
              </button>
            ) : null}
            <button type="button" class="computer__button" onClick={props.onClose}>
              Close
            </button>
          </span>
        </div>
        {app === "chat" && props.chat ? (
          <ChatApp chat={props.chat} messages={props.history} setMessages={props.onHistory} />
        ) : extra ? (
          <div class="computer__app-body">{extra.render()}</div>
        ) : (
          <Desktop apps={props.apps ?? []} chatOk={chatOk} onOpen={setApp} />
        )}
      </div>
    </div>
  );
}

function Desktop(props: {
  readonly apps: readonly ComputerApp[];
  readonly chatOk: boolean;
  readonly onOpen: (app: string) => void;
}): JSX.Element {
  const { chatOk } = props;
  return (
    <div class="computer__desktop">
      {props.apps.map((a) => (
        <button
          key={a.id}
          type="button"
          class="computer__app"
          onClick={() => {
            props.onOpen(a.id);
          }}
        >
          <span class="computer__app-icon computer__app-icon--plain" aria-hidden="true">
            {a.icon}
          </span>
          {a.label}
          {a.badge ? <span class="computer__app-badge">{a.badge}</span> : null}
        </button>
      ))}
      <button
        type="button"
        class="computer__app"
        disabled={!chatOk}
        title={chatOk ? "Chat with the AI" : "No LLM is set up. Add one in Settings."}
        onClick={() => {
          props.onOpen("chat");
        }}
      >
        <span class="computer__app-icon" aria-hidden="true">
          AI
        </span>
        AI Chat
      </button>
      {chatOk ? null : (
        <p class="computer__note">AI Chat needs an LLM endpoint (Settings → LLM).</p>
      )}
    </div>
  );
}

/** "Connected to <endpoint> (model <model>)", from the settings. */
export function chatIntro(chat: ChatPort): string {
  const where =
    chat.endpoint === undefined || chat.endpoint === ""
      ? "the configured LLM endpoint"
      : chat.endpoint;
  const model = chat.model === undefined || chat.model === "" ? "" : ` using model ${chat.model}`;
  return `Connected to ${where}${model}. Messages you type here are sent there.`;
}

function ChatApp({
  chat,
  messages,
  setMessages,
}: {
  readonly chat: ChatPort;
  readonly messages: readonly LlmMessage[];
  readonly setMessages: (m: LlmMessage[]) => void;
}): JSX.Element {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const list = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages, busy]);
  const send = async (): Promise<void> => {
    const text = draft.trim();
    if (!text || busy) return;
    const next: LlmMessage[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError(undefined);
    abort.current = new AbortController();
    try {
      const reply = await chat.send(
        [{ role: "system", content: SYSTEM_PROMPT }, ...next],
        abort.current.signal,
      );
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div class="computer__chat">
      <div class="computer__messages" ref={list}>
        {messages.length === 0 ? <p class="computer__note">{chatIntro(chat)}</p> : null}
        {messages.map((m, i) => (
          <p key={i} class={`computer__msg computer__msg--${m.role}`}>
            {m.content}
          </p>
        ))}
        {busy ? <p class="computer__note">Thinking…</p> : null}
        {error ? <p class="computer__error">{error}</p> : null}
      </div>
      <form
        class="computer__input"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <input
          class="ui-input"
          aria-label="Message"
          value={draft}
          maxLength={2000}
          autoFocus
          onInput={(e) => {
            setDraft(e.currentTarget.value);
          }}
        />
        <button type="submit" class="computer__button" disabled={busy || !draft.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
