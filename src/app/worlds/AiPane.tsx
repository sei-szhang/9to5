import type { JSX } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { downloadBytes, downloadText } from "../download";
import { buildAiPack, EXAMPLE_WORLD, type AiScope } from "./ai-pack";
import { loadFolder } from "./bundled";
import { makeZip } from "./zip";

/**
 * Whether the pack's examples, a shipped world's files, are here: the hosted version downloads
 * them first (SCR-2550).
 */
function useExamples(onError: (text: string) => void): boolean {
  const [here, setHere] = useState(false);
  useEffect(() => {
    void loadFolder(EXAMPLE_WORLD).then(
      () => {
        setHere(true);
      },
      (error: unknown) => {
        onError(error instanceof Error ? error.message : String(error));
      },
    );
  }, []);
  return here;
}

/**
 * Create from AI (SCR-054): two buttons for any AI that writes this JSON, or the whole world.
 * **Download spec** is one zip with the schema, an example and the current JSON (plus the elements it
 * depends on); **Copy AI instructions** puts the matching instructions on the clipboard.
 */
export function AiPane(props: {
  readonly scope: AiScope;
  /** The world's files with their current text, by path. */
  readonly files: ReadonlyMap<string, string>;
  /** What the AI makes, in the person's words ("blueprint", "People"). */
  readonly what: string;
}): JSX.Element {
  const [note, setNote] = useState("");
  const examples = useExamples(setNote);
  const pack = useMemo(
    () => buildAiPack(props.scope, props.files),
    [props.scope.kind === "file" ? props.scope.name : "all", props.files, examples],
  );
  if (!pack) {
    return (
      <section class="fp-help">
        <p class="muted">
          9to5 does not recognize this file&apos;s format, so it has no spec to hand to an AI. Fix
          the &quot;format&quot; and &quot;version&quot; fields first.
        </p>
      </section>
    );
  }
  return (
    <section class="fp-help">
      <h2>Create the {props.what} with an AI</h2>
      <ol>
        <li>
          <strong>Download spec</strong>: a zip with the schema, an example and the current JSON
          {props.scope.kind === "all" ? " of every element" : ", plus the elements it depends on"}.
          Give it to any AI together with your source material.
        </li>
        <li>
          <strong>Copy AI instructions</strong> and paste them into the same chat. The AI asks what
          you want if it is not clear, then returns the JSON.
        </li>
        <li>
          Paste the answer into the editor and press Validate JSON. If 9to5 lists problems, give the
          list back to the AI.
        </li>
      </ol>
      <div class="fp-actions">
        <button
          type="button"
          class="ui-button"
          disabled={!examples}
          onClick={() => {
            downloadBytes(pack.zipName, makeZip([...pack.entries]), "application/zip");
            setNote(`Downloaded ${pack.zipName}.`);
          }}
        >
          Download spec
        </button>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            void navigator.clipboard.writeText(pack.instructions).then(
              () => {
                setNote("Instructions copied.");
              },
              () => {
                downloadText("ai-instructions.txt", pack.instructions);
                setNote("Copy failed; downloaded ai-instructions.txt instead.");
              },
            );
          }}
        >
          Copy AI instructions
        </button>
        <span class="muted" aria-live="polite">
          {note}
        </span>
      </div>
      <pre class="fp-prompt">{pack.instructions}</pre>
    </section>
  );
}
