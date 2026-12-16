import type { JSX } from "preact";
import { Button } from "../../ui";
import type { EditorStore, Step } from "../store";

/** Navigation buttons at the end of a step. */
export function StepNav({
  store,
  next,
  nextLabel,
  disabled,
}: {
  readonly store: EditorStore;
  readonly next: Step;
  readonly nextLabel: string;
  readonly disabled?: boolean;
}): JSX.Element {
  return (
    <div class="editor__nav">
      <Button
        variant="primary"
        disabled={disabled}
        onClick={() => {
          store.step.value = next;
        }}
      >
        {nextLabel}
      </Button>
    </div>
  );
}
