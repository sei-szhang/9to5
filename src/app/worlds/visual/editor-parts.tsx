/**
 * What every visual editor of a JSON file has: Save and Discard, the file's problems, a text
 * field, and the list to pick, add, copy and delete from. A read-only world shows the same
 * controls, off.
 */
import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import { FileActions } from "../JsonFile";
import { validateFile } from "../validate-file";
import { Verdict } from "../Verdict";
import { off } from "../../../ui";
import { READ_ONLY } from "./fields";

/** What a visual editor needs of the world's draft. */
export interface EditorProps {
  readonly file: string;
  readonly texts: ReadonlyMap<string, string>;
  readonly readOnly: boolean;
  readonly dirtyIn: (names: readonly string[]) => string[];
  readonly onChange: (name: string, text: string) => void;
  readonly onSaveMany: (names: readonly string[]) => void;
  readonly onDiscardMany: (names: readonly string[]) => void;
}

/** Save and Discard of the editor's file, together with the other files its edits reach. */
export function EditorActions(
  props: EditorProps & { readonly also: readonly string[] },
): JSX.Element {
  const dirty = props.dirtyIn([...new Set([props.file, ...props.also])]);
  const others = dirty.filter((n) => n !== props.file);
  return (
    <div class="fp-actions">
      <FileActions
        label={props.file}
        dirty={dirty.length > 0}
        why={props.readOnly ? READ_ONLY : undefined}
        onSave={() => {
          props.onSaveMany(dirty);
        }}
        onDiscard={() => {
          props.onDiscardMany(dirty);
        }}
      />
      {others.length > 0 ? <span class="muted">Also covers {others.join(" and ")}.</span> : null}
    </div>
  );
}

/** The problems of the file as it is now, when it has any. */
export function useInvalid(
  file: string,
  text: string | undefined,
  format: string,
): JSX.Element | null {
  const verdict = useMemo(
    () => (text === undefined ? undefined : validateFile(file, text, format)),
    [file, text, format],
  );
  return verdict && !verdict.ok ? <Verdict verdict={verdict} /> : null;
}

/** One line of text. */
export function TextField(props: {
  readonly label: string;
  readonly value: string | undefined;
  readonly max: number;
  readonly disabled: boolean;
  readonly onInput: (value: string) => void;
}): JSX.Element {
  return (
    <label class="vis-field">
      <span class="vis-field__label">{props.label}</span>
      <input
        type="text"
        maxLength={props.max}
        value={props.value ?? ""}
        disabled={props.disabled}
        onInput={(e) => {
          props.onInput(e.currentTarget.value);
        }}
      />
    </label>
  );
}

/** The id box: applied when left, and only when it is a free, well-formed id. */
export function IdField(props: {
  readonly id: string;
  readonly disabled: boolean;
  readonly problemOf: (id: string) => string | undefined;
  readonly onRename: (id: string) => void;
}): JSX.Element {
  const [problem, setProblem] = useState<string>();
  return (
    <label class="vis-field">
      <span class="vis-field__label">Id</span>
      <input
        type="text"
        value={props.id}
        disabled={props.disabled}
        onChange={(e) => {
          const next = e.currentTarget.value.trim();
          const why = next === props.id ? undefined : props.problemOf(next);
          setProblem(why);
          if (why !== undefined) e.currentTarget.value = props.id;
          else if (next !== props.id) props.onRename(next);
        }}
      />
      {problem ? <span class="scn-detail__missing">{problem}</span> : null}
    </label>
  );
}

/** The entries of a file, with Add, Duplicate and Delete. */
export function ItemList(props: {
  /** What the group is called, such as Characters. */
  readonly label: string;
  readonly addLabel: string;
  readonly entries: readonly { readonly icon: JSX.Element; readonly title: string }[];
  readonly index: number;
  readonly readOnly: boolean;
  /** Why the picked one cannot be deleted, or undefined when it can. */
  readonly keep: string | undefined;
  readonly onPick: (index: number) => void;
  /** Adds a new one, or a copy of the one at `from`. */
  readonly onAdd: (from?: number) => void;
  readonly onRemove: () => void;
}): JSX.Element {
  const { index, readOnly } = props;
  const keep = readOnly ? undefined : props.keep;
  const action = (label: string, why: string | undefined, act: () => void): JSX.Element => (
    <button
      type="button"
      class="ui-button ui-button--small"
      {...off(readOnly ? READ_ONLY : (why ?? false))}
      onClick={act}
    >
      {label}
    </button>
  );
  return (
    <div class="vis-list">
      <div class="vis-choices" role="group" aria-label={props.label}>
        {props.entries.map((entry, i) => (
          <button
            key={i}
            type="button"
            class={`ui-button vis-item${i === index ? " vis-choice--on" : ""}`}
            aria-pressed={i === index}
            onClick={() => {
              props.onPick(i);
            }}
          >
            {entry.icon}
            {entry.title}
          </button>
        ))}
      </div>
      <div class="vis-choices">
        {action(props.addLabel, undefined, () => {
          props.onAdd();
        })}
        {action("Duplicate", undefined, () => {
          props.onAdd(index);
        })}
        {action("Delete", keep, props.onRemove)}
        {keep ? <span class="muted">{keep}</span> : null}
      </div>
    </div>
  );
}
