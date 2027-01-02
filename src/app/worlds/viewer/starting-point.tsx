import { type JSX } from "preact";
import { stationWords, type StartingPoint } from "../../../workweek";

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const textOf = (v: unknown): string => (typeof v === "string" ? v : "");

/** `record` with `key` set, or left out when empty; undefined when nothing is left. */
function withKey(
  record: unknown,
  key: string,
  value: unknown,
): Record<string, unknown> | undefined {
  const rest = Object.entries(isRecord(record) ? record : {}).filter(([k]) => k !== key);
  if (value !== undefined && value !== "") rest.push([key, value]);
  return rest.length > 0 ? Object.fromEntries(rest) : undefined;
}

function Field(props: {
  readonly label: string;
  readonly value: unknown;
  readonly placeholder: string;
  readonly readOnly: boolean;
  readonly onEdit: (value: string) => void;
}): JSX.Element {
  return (
    <label class="scn-worldfile__field">
      <span>{props.label}</span>
      <input
        type="text"
        value={textOf(props.value)}
        placeholder={props.placeholder}
        disabled={props.readOnly}
        onInput={(e) => {
          props.onEdit(e.currentTarget.value);
        }}
      />
    </label>
  );
}

/**
 * What the world calls its starting point (SCR-2000). An empty field keeps the
 * computer's word, shown faintly.
 */
export function StartingPointFields(props: {
  readonly value: unknown;
  readonly readOnly: boolean;
  readonly onEdit: (value: StartingPoint | undefined) => void;
}): JSX.Element {
  const { value, readOnly } = props;
  const point = isRecord(value) ? value : {};
  const usual = stationWords();
  const edit = (key: string, next: unknown): void => {
    props.onEdit(withKey(point, key, next));
  };
  return (
    <details class="scn-worldfile__point">
      <summary>Starting point</summary>
      <div class="scn-worldfile__fields">
        {(
          [
            ["name", "Object", usual.name],
            ["mark", "Mark", "@"],
          ] as const
        ).map(([key, label, placeholder]) => (
          <Field
            key={key}
            label={label}
            value={point[key]}
            placeholder={placeholder}
            readOnly={readOnly}
            onEdit={(v) => {
              edit(key, v);
            }}
          />
        ))}
      </div>
    </details>
  );
}
