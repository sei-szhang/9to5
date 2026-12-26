import { useEffect, useState } from "preact/hooks";

/** How long an unpinned chat window stays without anything happening. */
export const CHAT_IDLE_MS = 6000;

/**
 * Whether an unpinned chat window has faded (SCR-1882): after a quiet while, until something new
 * arrives or it is opened. It stays while pinned, closed, pointed at or holding the keys.
 */
export function useChatIdle(closed: boolean, activity: readonly unknown[]) {
  const [pinned, setPinned] = useState(false);
  const [faded, setFaded] = useState(false);
  const [held, hold] = useState(false);
  const stays = closed || pinned || held;
  useEffect(() => {
    setFaded(false);
    if (stays) return undefined;
    const timer = window.setTimeout(() => {
      setFaded(true);
    }, CHAT_IDLE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [stays, ...activity]);
  const on = (): void => {
    hold(true);
  };
  const off = (): void => {
    hold(false);
  };
  return {
    faded,
    pinned,
    togglePin: (): void => {
      setPinned((p) => !p);
    },
    holds: { onPointerEnter: on, onPointerLeave: off, onFocusIn: on, onFocusOut: off },
  };
}
