/**
 * The goodbye chat of a finished week (SCR-2220): the character the ending belongs to speaks one
 * line at a time in the interaction panel, and the results follow "Goodbye".
 */
import type { JSX } from "preact";
import { useContext, useEffect, useState } from "preact/hooks";
import { swatchBackground, type Farewell } from "../../workweek";
import { AssistContext } from "../AssistBar";
import { Character } from "../Character";
import { Dock } from "./Dock";
import { wordsOf } from "./reveal";

/** How long auto play leaves a line up to be read, in ms: a base and a little per word. */
const readMs = (line: string): number => 1500 + 250 * wordsOf(line).length;

/** The goodbye chat: `onGoodbye` runs when it is left, at any line. */
export function FarewellDock(props: {
  readonly farewell: Farewell;
  readonly onGoodbye: () => void;
}): JSX.Element {
  const { farewell, onGoodbye } = props;
  const [at, setAt] = useState(0);
  const line = farewell.lines[at] ?? "";
  const more = at < farewell.lines.length - 1;
  const next = (): void => {
    setAt(at + 1);
  };
  // Auto play reads it through and says goodbye by itself.
  const auto = useContext(AssistContext)?.active === true;
  useEffect(() => {
    if (!auto) return undefined;
    const timer = window.setTimeout(more ? next : onGoodbye, readMs(line));
    return () => {
      window.clearTimeout(timer);
    };
  }, [auto, at]);
  return (
    <Dock
      label={`Goodbye: ${farewell.name}`}
      onClose={onGoodbye}
      testId="farewell"
      picture={<Character look={farewell.look} size={92} label={`Portrait of ${farewell.name}`} />}
      name={farewell.name}
      role={
        <>
          <span
            class="ww-person__swatch"
            style={{ background: swatchBackground(farewell.personality) }}
          />
          <span>{farewell.title}</span>
          <span>· {farewell.personality.label}</span>
        </>
      }
      line={`“${line}”`}
      options={more ? [{ label: "Go on", testId: "farewell-next", onPick: next }] : []}
    />
  );
}
