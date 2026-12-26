import { createContext } from "preact";
import type { JSX } from "preact";
import { useContext, useEffect, useRef, useState } from "preact/hooks";
import type { TextSpeed } from "../../core";
import { WORD_MS, wordsOf } from "./reveal";

/** The player's "Interaction text speed" setting. */
export const TextSpeedContext = createContext<TextSpeed>("normal");

/**
 * One spoken line, word by word (SCR-1881). The box holds a few lines; a longer one scrolls, and
 * follows the words as they appear. A tap, or a new `skip`, shows the rest.
 */
export function Speech(props: { readonly line: string; readonly skip: number }): JSX.Element {
  const ms = WORD_MS[useContext(TextSpeedContext)];
  const words = wordsOf(props.line);
  const [shown, setShown] = useState({ line: props.line, n: 0 });
  const n = ms === 0 ? words.length : shown.line === props.line ? shown.n : 0;
  const all = (): void => {
    setShown({ line: props.line, n: words.length });
  };
  useEffect(() => {
    if (n >= words.length) return undefined;
    const timer = window.setTimeout(() => {
      setShown({ line: props.line, n: n + 1 });
    }, ms);
    return () => {
      window.clearTimeout(timer);
    };
  }, [props.line, n, ms]);
  const skipped = useRef(props.skip);
  useEffect(() => {
    if (skipped.current === props.skip) return;
    skipped.current = props.skip;
    all();
  }, [props.skip]);
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // A line shown whole is read from its start; one still appearing keeps its last word in view.
    if (ms === 0 || n === 0) el.scrollTop = 0;
    else if (n < words.length) {
      const word = el.children[n - 1] as HTMLElement | undefined;
      if (word) el.scrollTop = word.offsetTop + word.offsetHeight - el.clientHeight;
    }
  }, [props.line, n, ms]);
  return (
    <p class="dock__line" ref={box} onClick={all}>
      {words.map((w, i) => (
        <span key={i} class={i < n ? "dock__word" : "dock__word is-waiting"}>
          {w}
        </span>
      ))}
    </p>
  );
}
