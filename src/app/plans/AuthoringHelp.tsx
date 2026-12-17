import type { JSX } from "preact";
import { useState } from "preact/hooks";
import schemaText from "../../../docs/floorplan-spec/9to5-floorplan.v1.schema.json?raw";
import exampleText from "../../../docs/floorplan-spec/example-two-floor.json?raw";
import { AUTHORING_PROMPT } from "../../plan";
import { downloadText } from "../download";

/** How to get a floorplan spec from any AI: files to give it, the instructions, the loop. */
export function AuthoringHelp({ open }: { readonly open: boolean }): JSX.Element {
  const [note, setNote] = useState("");
  return (
    <details class="fp-help" open={open}>
      <summary>How to make a floorplan spec with an AI</summary>
      <ol>
        <li>
          Give any AI that can read images or PDFs your floor plans plus these three things: the
          schema, the example and the instructions below.
        </li>
        <li>Ask it to return only the floorplan spec JSON, then open or paste it here.</li>
        <li>
          If 9to5 lists problems, copy the list back to the AI and load the corrected spec. Play
          once there are no errors.
        </li>
      </ol>
      <div class="fp-actions">
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            downloadText("9to5-floorplan.v1.schema.json", schemaText, "application/json");
          }}
        >
          Download schema
        </button>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            downloadText("example-two-floor.json", exampleText, "application/json");
          }}
        >
          Download example
        </button>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            void navigator.clipboard.writeText(AUTHORING_PROMPT).then(
              () => {
                setNote("Instructions copied.");
              },
              () => {
                downloadText("floorplan-spec-instructions.txt", AUTHORING_PROMPT);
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
      <pre class="fp-prompt">{AUTHORING_PROMPT}</pre>
    </details>
  );
}
