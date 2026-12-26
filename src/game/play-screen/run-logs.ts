import { type EventLog } from "../events";
import { useRef, useState } from "preact/hooks";
import { type ChatController } from "../chat";
import { type AiLine } from "../ai-chat";
import { type RunLogs } from "../day-end";

/** The lines of the chat window and AI Chat, kept here so a save can hold them (SCR-781). */
export function useRunLogs(events: EventLog) {
  const chat = useRef<ChatController | undefined>(undefined);
  const [history, setHistory] = useState<AiLine[]>([]);
  const ai = useRef(history);
  ai.current = history;
  return {
    chat,
    history,
    setHistory,
    take: (): RunLogs => ({
      events: [...events.entries],
      chat: [...(chat.current?.log ?? [])],
      ai: ai.current,
    }),
    put: (logs: RunLogs): void => {
      events.restore(logs.events);
      chat.current?.restore(logs.chat);
      setHistory([...logs.ai]);
    },
  };
}
