import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { checkJson, JsonEditor } from "../plans/JsonEditor";

/**
 * One scenario JSON file in the viewer: the shared box with search and a status bar, and a
 * **Validate JSON** button (SCR-045). The box is uncontrolled and nothing is parsed while typing,
 * so even the largest file stays fast. Edits go to the viewer through `onChange`; `extra` adds
 * buttons next to Validate.
 */
export function JsonFile(props: {
  readonly name: string;
  readonly text: string | undefined;
  readonly readOnly: boolean;
  readonly dirty?: boolean;
  /** Short name for the buttons: "Save Layout" (SCR-051). Without `onSave` there are none. */
  readonly saveLabel?: string;
  readonly onSave?: () => void;
  readonly onDiscard?: () => void;
  /** A version problem found by the check, shown under the buttons. */
  readonly problem?: string | undefined;
  readonly onChange: (text: string) => void;
  readonly extra?: JSX.Element | null;
}): JSX.Element {
  const { name, text, readOnly } = props;
  const area = useRef<HTMLTextAreaElement>(null);
  const [verdict, setVerdict] = useState("");
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.value = text ?? "";
    el.readOnly = readOnly;
    const onInput = (): void => {
      setVerdict("");
      props.onChange(el.value);
    };
    el.addEventListener("input", onInput);
    return () => {
      el.removeEventListener("input", onInput);
    };
  }, []);
  const validate = (): void => {
    const result = checkJson(area.current?.value ?? "");
    setVerdict(result.ok ? "Valid JSON." : result.message);
  };
  const bad = verdict !== "" && verdict !== "Valid JSON.";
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
      {text === undefined ? null : (
        <>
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
            {props.extra}
            <span class={bad ? "scn-detail__missing" : "muted"} aria-live="polite">
              {verdict}
            </span>
          </div>
          {props.problem ? <p class="scn-detail__missing">{props.problem}</p> : null}
          <JsonEditor area={area} label={name} />
        </>
      )}
    </div>
  );
}

/** Save and Discard for one JSON file, next to Validate JSON (SCR-051). */
export function FileActions(props: {
  readonly label: string;
  readonly dirty: boolean;
  readonly onSave: () => void;
  readonly onDiscard: () => void;
}): JSX.Element {
  return (
    <>
      <button
        type="button"
        class="ui-button ui-button--primary"
        disabled={!props.dirty}
        onClick={props.onSave}
      >
        Save {props.label}
      </button>
      <button type="button" class="ui-button" disabled={!props.dirty} onClick={props.onDiscard}>
        Discard changes
      </button>
    </>
  );
}
