import { useStationWords } from "./station-words";
import { APP_NAMES, fillStation, type StationWords } from "../workweek";
import { isKey } from "./keybindings";
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { LlmMessage } from "../core";
import { askAssistant, type AiContext, type AiLine } from "./ai-chat";
import { HOW_AM_I_DOING, stampOf } from "./llm-context";
import { CloseButton, dismissPopover, logoUrl as gameLogo, off } from "../ui";

export type { AiContext, AiLine };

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

/** An extra desktop app (Inbox, Help!, the Menu's windows and Leave Work). */
export interface ComputerApp {
  readonly id: string;
  readonly label: string;
  readonly icon: ComponentChildren;
  /** The icon tile's color. */
  readonly color?: string;
  /** One of the Menu's windows: listed below the line on the desktop. */
  readonly menu?: boolean;
  /** Listed alone in the desktop's last row (Leave Work, SCR-1421). */
  readonly last?: boolean;
  /** Why the app cannot be used now: it shows grayed, and says so on hover or tap. */
  readonly blocked?: string | undefined;
  /** A count shown on the icon (unread mail, active tasks); 0 hides it. */
  readonly badge?: number;
  /** What the computer's screen shows while the app is open. */
  readonly render?: () => ComponentChildren;
  /** Else the app's own window, shown in place of the computer; `back` returns to the desktop. */
  readonly window?: (back: () => void) => ComponentChildren;
}

const titleOf = (app: string, extra: ComputerApp | undefined, words: StationWords): string =>
  app === "chat" ? words.apps.ai : (extra?.label ?? words.desktop);

const SYSTEM_PROMPT =
  "You are the AI assistant on an office {station} in the 9to5 game. Answer briefly and helpfully.";

/**
 * The computer station's screen (issue #40): a desktop with apps. "AI Chat" talks to the
 * configured LLM endpoint and is grayed out without one. Esc or × leaves an app for the desktop,
 * and leaves the desktop for the game.
 */
export function ComputerScreen(props: {
  readonly chat: ChatPort | undefined;
  readonly onClose: () => void;
  readonly apps?: readonly ComputerApp[];
  /** The AI Chat conversation, kept by the caller so it survives closing the computer. */
  readonly history: readonly AiLine[];
  readonly onHistory: (messages: AiLine[]) => void;
  /** Game state for the assistant's prompt; without it the assistant knows nothing of the game. */
  readonly context?: () => AiContext;
  /** The company's picture behind the desktop, else a plain 9to5 mark (SCR-1001). */
  readonly logo?: string | undefined;
  /** An app icon was clicked. */
  readonly onOpenApp?: () => void;
}): JSX.Element {
  const words = useStationWords();
  const [app, setApp] = useState<string>("desktop");
  const extra = props.apps?.find((a) => a.id === app);
  const back = (): void => {
    setApp("desktop");
  };
  const windowed = extra?.window !== undefined;
  const onEsc = useRef(props.onClose);
  onEsc.current = app === "desktop" ? props.onClose : back;
  // A layout effect: the keys must be trapped as soon as the screen shows, or an Esc pressed right
  // after an app's window closes is lost on a slow machine.
  useLayoutEffect(() => {
    // An app's own window has its own keys.
    if (windowed) return undefined;
    // Capture every key while the computer is open, so typing never moves the player.
    const onKey = (e: KeyboardEvent): void => {
      e.stopImmediatePropagation();
      if (isKey(e, "cancel") && !dismissPopover()) onEsc.current();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, [windowed]);
  const chatOk = props.chat?.available === true;
  if (extra?.window) return <>{extra.window(back)}</>;
  return (
    <div
      class="computer"
      role="dialog"
      aria-modal="true"
      aria-label={fillStation("{Station}", words)}
    >
      <div class="computer__screen computer__screen--computer">
        <div class="computer__bar">
          <span>{titleOf(app, extra, words)}</span>
          <CloseButton onClose={app === "desktop" ? props.onClose : back} />
        </div>
        {app === "chat" && props.chat ? (
          <ChatApp
            chat={props.chat}
            messages={props.history}
            setMessages={props.onHistory}
            context={props.context}
          />
        ) : extra ? (
          <div class="computer__app-body">{extra.render?.()}</div>
        ) : (
          <Desktop
            apps={props.apps ?? []}
            chatOk={chatOk}
            logo={props.logo}
            onOpen={(id) => {
              props.onOpenApp?.();
              setApp(id);
            }}
          />
        )}
      </div>
    </div>
  );
}

function AppTile(props: {
  readonly app: ComputerApp;
  readonly onOpen: (app: string) => void;
}): JSX.Element {
  const a = props.app;
  return (
    <button
      type="button"
      class="computer__app"
      {...off(a.blocked)}
      onClick={() => {
        props.onOpen(a.id);
      }}
    >
      <span
        class="computer__app-icon computer__app-icon--plain"
        style={a.color ? { background: a.color } : undefined}
        aria-hidden="true"
      >
        {a.icon}
      </span>
      {a.label}
      {a.badge ? <span class="computer__app-badge">{a.badge}</span> : null}
    </button>
  );
}

/** The apps only the computer has, then the Menu's windows (SCR-1000), then Leave Work, each
 *  after a line. */
function Desktop(props: {
  readonly apps: readonly ComputerApp[];
  readonly chatOk: boolean;
  readonly logo: string | undefined;
  readonly onOpen: (app: string) => void;
}): JSX.Element {
  const { chatOk } = props;
  const words = useStationWords();
  const tile = (a: ComputerApp): JSX.Element => (
    <AppTile key={a.id} app={a} onOpen={props.onOpen} />
  );
  const menu = props.apps.filter((a) => a.menu === true);
  const last = props.apps.filter((a) => a.last === true);
  return (
    <div class="computer__wallpaper">
      {/* A world without its own picture shows the game's logo. */}
      <img
        class="computer__logo"
        src={props.logo ?? gameLogo}
        alt=""
        data-testid={props.logo === undefined ? "desktop-game-logo" : "desktop-logo"}
      />
      <div class="computer__desktop">
        {props.apps.filter((a) => a.menu !== true && a.last !== true).map(tile)}
        <button
          type="button"
          class="computer__app"
          title={words.apps.ai === APP_NAMES.ai ? "Chat with the AI" : words.apps.ai}
          {...off(!chatOk && "No LLM is set up. Add one in Settings.")}
          onClick={() => {
            props.onOpen("chat");
          }}
        >
          <span class="computer__app-icon" aria-hidden="true">
            {words.icons.ai ?? "AI"}
          </span>
          {words.apps.ai}
          {chatOk ? null : <small class="computer__app-sub">No LLM API</small>}
        </button>
        {menu.length > 0 ? <hr class="computer__divider" /> : null}
        {menu.map(tile)}
        {last.length > 0 ? <hr class="computer__divider" /> : null}
        {last.map(tile)}
      </div>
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

/** The conversation, each line with its in-game day and time. */
function AiLines(props: { readonly lines: readonly AiLine[] }): JSX.Element {
  return (
    <>
      {props.lines.map((m, i) => (
        <p key={i} class={`computer__msg computer__msg--${m.role}`}>
          {m.minute === undefined ? null : (
            <time class="computer__stamp">[{stampOf(m.minute)}] </time>
          )}
          {m.content}
        </p>
      ))}
    </>
  );
}

/** The message box with Send and, when the assistant knows the game, "How am I doing?". */
function AiInput(props: {
  readonly draft: string;
  readonly busy: boolean;
  readonly withHelper: boolean;
  readonly onDraft: (text: string) => void;
  readonly onSend: (text?: string) => void;
}): JSX.Element {
  const { draft, busy } = props;
  return (
    <form
      class="computer__input"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSend();
      }}
    >
      <input
        class="ui-input"
        aria-label="Message"
        value={draft}
        maxLength={2000}
        autoFocus
        onInput={(e) => {
          props.onDraft(e.currentTarget.value);
        }}
      />
      <button type="submit" class="computer__button" disabled={busy || !draft.trim()}>
        Send
      </button>
      {props.withHelper ? (
        <button
          type="button"
          class="computer__button"
          disabled={busy}
          onClick={() => {
            props.onSend(HOW_AM_I_DOING);
          }}
        >
          How am I doing?
        </button>
      ) : null}
    </form>
  );
}

function ChatApp({
  chat,
  messages,
  setMessages,
  context,
}: {
  readonly chat: ChatPort;
  readonly messages: readonly AiLine[];
  readonly setMessages: (m: AiLine[]) => void;
  readonly context?: (() => AiContext) | undefined;
}): JSX.Element {
  const words = useStationWords();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const list = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages, busy]);
  const send = async (override?: string): Promise<void> => {
    const text = (override ?? draft).trim();
    if (!text || busy) return;
    setDraft("");
    setBusy(true);
    setError(undefined);
    abort.current = new AbortController();
    try {
      await askAssistant({
        lines: messages,
        text,
        context,
        fallbackSystem: fillStation(SYSTEM_PROMPT, words),
        send: (m, sig) => chat.send(m, sig),
        onLines: setMessages,
        signal: abort.current.signal,
      });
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
        <AiLines lines={messages} />
        {busy ? <p class="computer__note">Thinking…</p> : null}
        {error ? <p class="computer__error">{error}</p> : null}
      </div>
      <AiInput
        draft={draft}
        busy={busy}
        withHelper={context !== undefined}
        onDraft={setDraft}
        onSend={(t) => {
          void send(t);
        }}
      />
    </div>
  );
}
