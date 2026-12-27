import { type JSX } from "preact";
import { DEFAULT_STYLE, STYLE_IDS, STYLE_NAMES } from "../../../core";
import { type WorldSummary } from "../analyze";
import { metaFileOf, newMeta } from "../meta";
import { useMemo } from "preact/hooks";
import { type Draft } from "./draft";
import { StartingPointFields } from "./starting-point";

/** Fields of the `.world` a person may edit; everything else follows from the files. */
const EDITABLE_META = ["name", "description", "author", "source"] as const;

function WorldFileFields(props: {
  readonly doc: Record<string, unknown> | undefined;
  readonly readOnly: boolean;
  readonly onEdit: (key: string, value: unknown) => void;
}): JSX.Element {
  const { doc, readOnly } = props;
  return (
    <>
      {doc ? (
        <div class="scn-worldfile__fields">
          {EDITABLE_META.map((key) => (
            <label key={key} class="scn-worldfile__field">
              <span>{key.charAt(0).toUpperCase() + key.slice(1)}</span>
              <input
                type="text"
                value={typeof doc[key] === "string" ? doc[key] : ""}
                disabled={readOnly}
                onInput={(e) => {
                  props.onEdit(key, e.currentTarget.value);
                }}
              />
            </label>
          ))}
          <label class="scn-worldfile__field">
            <span>Style</span>
            <select
              value={typeof doc.style === "string" ? doc.style : ""}
              disabled={readOnly}
              onChange={(e) => {
                props.onEdit("style", e.currentTarget.value || undefined);
              }}
            >
              <option value="">Not set ({STYLE_NAMES[DEFAULT_STYLE]})</option>
              {STYLE_IDS.map((id) => (
                <option key={id} value={id}>
                  {STYLE_NAMES[id]}
                </option>
              ))}
            </select>
          </label>
          <StartingPointFields
            value={doc.startingPoint}
            readOnly={readOnly}
            onEdit={(next) => {
              props.onEdit("startingPoint", next);
            }}
          />
        </div>
      ) : (
        <p class="scn-detail__missing">
          The .world is not valid JSON, so it cannot be shown as fields.
        </p>
      )}
    </>
  );
}

/**
 * The `.world` as text, always visible above the section buttons. Name, description, author and
 * source are editable; the file list and scenarios are read-only here (they change when files do).
 */
export function WorldFileBox(props: {
  readonly row: WorldSummary;
  readonly d: Draft;
  readonly readOnly: boolean;
}): JSX.Element {
  const { row, d, readOnly } = props;
  const file = metaFileOf(row.id);
  const text = d.texts.get(file);
  const doc = useMemo((): Record<string, unknown> | undefined => {
    try {
      const parsed = JSON.parse(text ?? "") as unknown;
      return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : undefined;
    } catch {
      return undefined;
    }
  }, [text]);
  const edit = (key: string, value: unknown): void => {
    if (doc) d.change(file, JSON.stringify({ ...doc, [key]: value }, null, 2));
  };
  return (
    <details class="scn-worldfile" open>
      <summary>
        <strong>{file}</strong>
        {text !== undefined && text !== d.baseline.get(file) ? " *" : ""}
        <span class="muted"> · the world package</span>
      </summary>
      {text === undefined ? (
        <p>
          <span class="muted">This world has no {file} yet. </span>
          {readOnly ? null : (
            <button
              type="button"
              class="ui-button"
              onClick={() => {
                d.change(
                  file,
                  JSON.stringify(newMeta(row.name, new Date().toISOString().slice(0, 10)), null, 2),
                );
              }}
            >
              Add {file}
            </button>
          )}
        </p>
      ) : (
        <>
          <WorldFileFields doc={doc} readOnly={readOnly} onEdit={edit} />
          <textarea
            class="scn-worldfile__text"
            readOnly
            rows={8}
            aria-label={`${file} contents`}
            value={text}
          />
        </>
      )}
      {row.metaProblems.length > 0 ? (
        <ul class="scn-detail__missing">
          {row.metaProblems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
    </details>
  );
}
