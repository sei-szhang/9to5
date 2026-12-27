import { type JSX } from "preact";
import { useState } from "preact/hooks";
import { downloadBytes, downloadText } from "../download";
import { soundPrompts } from "./sound-list";
import { makeZip } from "./zip";

interface Props {
  /** The world's files with their current text, by path. */
  readonly files: ReadonlyMap<string, string>;
}

/** Library → Audio → Create from AI (SCR-820): prompts for any audio AI, one per file. */
export function SoundAiPane(props: Props): JSX.Element {
  const [note, setNote] = useState("");
  const text = soundPrompts(props.files);
  return (
    <section class="fp-help">
      <h2>Create the sounds with an AI</h2>
      <p class="muted">
        Effects and greetings are built in, so only the music needs an AI. Make the others too if
        you want this world to sound different.
      </p>
      <ol>
        <li>
          <strong>Copy AI instructions</strong> (or download them) and give them to any AI that
          makes audio.
        </li>
        <li>
          Put the files it makes in <code>lib/audio/</code> in the world&apos;s folder, then press{" "}
          <strong>Refresh</strong>.
        </li>
        <li>
          On the Preview tab press <strong>Add found sounds to the list</strong>, then save.
        </li>
      </ol>
      <div class="fp-actions">
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            void navigator.clipboard.writeText(text).then(
              () => {
                setNote("Instructions copied.");
              },
              () => {
                downloadText("sound-instructions.txt", text);
                setNote("Copy failed; downloaded sound-instructions.txt instead.");
              },
            );
          }}
        >
          Copy AI instructions
        </button>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            const data = new TextEncoder().encode(text);
            const zip = makeZip([{ path: "SOUNDS.md", data }]);
            downloadBytes("9to5-create-from-ai-audio.zip", zip, "application/zip");
            setNote("Downloaded 9to5-create-from-ai-audio.zip.");
          }}
        >
          Download spec
        </button>
        <span class="muted" aria-live="polite">
          {note}
        </span>
      </div>
      <pre class="fp-prompt">{text}</pre>
    </section>
  );
}
