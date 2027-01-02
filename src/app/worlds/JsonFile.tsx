import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { JsonEditor } from "../plans/JsonEditor";
import { validateFile, type FileVerdict } from "./validate-file";
import { Verdict } from "./Verdict";
import { HoldButton, off } from "../../ui";

/**
 * One world JSON file in the viewer: the shared box with search and a status bar, and a
 * **Validate JSON** button (SCR-045). The box is uncontrolled and nothing is parsed while typing,
 * so even the largest file stays fast. A built-in's text cannot be edited. Edits go to the viewer through `onChange`; `links` sits
 * between the name and the buttons.
 */
export function JsonFile(props: {
  readonly name: string;
  readonly text: string | undefined;
  readonly readOnly: boolean;
  readonly dirty?: boolean;
  /** Name of the file the buttons act on (they read just "Save"). Without `onSave` there are none. */
  readonly saveLabel?: string;
  readonly onSave?: () => void;
  readonly onDiscard?: () => void;
  /** A version problem found by the check, shown under the buttons. */
  readonly problem?: string | undefined;
  /** The format this file should have, for Validate JSON; else the one the text names. */
  readonly format?: string | undefined;
  /** Replaces the schema check of Validate JSON (the blueprint also checks its geometry). */
  readonly check?: ((name: string, text: string) => FileVerdict) | undefined;
  readonly onChange: (text: string) => void;
  readonly links?: JSX.Element | null;
}): JSX.Element {
  const { name, text, readOnly } = props;
  const area = useRef<HTMLTextAreaElement>(null);
  const [verdict, setVerdict] = useState<FileVerdict | undefined>();
  useEffect(() => {
    const el = area.current;
    if (!el) return undefined;
    el.value = text ?? "";
    el.readOnly = readOnly;
    const onInput = (): void => {
      setVerdict(undefined);
      props.onChange(el.value);
    };
    el.addEventListener("input", onInput);
    return () => {
      el.removeEventListener("input", onInput);
    };
  }, []);
  const validate = (): void => {
    const now = area.current?.value ?? "";
    setVerdict(props.check ? props.check(name, now) : validateFile(name, now, props.format));
  };
  return (
    <div class="scn-pane">
      <div class="scn-pane__head">
        <strong>
          {name}
          {props.dirty ? " *" : ""}
        </strong>
        {text === undefined ? <span class="scn-detail__missing"> (missing)</span> : null}
        {readOnly ? <span class="muted"> · read-only</span> : null}
      </div>
      {props.links}
      <div class="fp-actions">
        <button type="button" class="ui-button" onClick={validate}>
          Validate JSON
        </button>
        {props.onSave && props.onDiscard && !readOnly ? (
          <FileActions
            label={props.saveLabel ?? name}
            dirty={props.dirty === true}
            onSave={props.onSave}
            onDiscard={props.onDiscard}
          />
        ) : null}
      </div>
      {props.problem && !verdict ? <p class="scn-detail__missing">{props.problem}</p> : null}
      <Verdict verdict={verdict} />
      <JsonEditor area={area} label={name} />
    </div>
  );
}

/** Save and Discard for one JSON file, next to Validate JSON (SCR-054). */
export function FileActions(props: {
  readonly label: string;
  readonly dirty: boolean;
  /** Why both are off whatever was edited, such as a read-only world. */
  readonly why?: string | undefined;
  readonly onSave: () => void;
  readonly onDiscard: () => void;
}): JSX.Element {
  return (
    <>
      <button
        type="button"
        class="ui-button ui-button--primary"
        {...off(props.why ?? (!props.dirty && "No changes to save."))}
        onClick={props.onSave}
      >
        Save
      </button>
      <HoldButton
        why={props.why ?? (!props.dirty && "No changes to discard.")}
        onHold={props.onDiscard}
      >
        Discard changes
      </HoldButton>
    </>
  );
}
