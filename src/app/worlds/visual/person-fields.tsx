/**
 * The fields that characters and colleagues share in their visual editors: the id, the looks and the
 * list to pick, add, copy and delete from.
 */
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import {
  BOTTOMS,
  FACES,
  HEIGHTS,
  resolveLook,
  SIZES,
  TOPS,
  type PersonLook,
  type PersonLookInput,
} from "../../../core";
import { Character } from "../../../game";
import { ChoiceField, ColorField } from "./fields";

const SKIN = ["#f9dcc4", "#f1c9a5", "#e0b896", "#c68642", "#8d5524", "#5a3825"];
const CLOTHING = ["#5b6470", "#2f6fb2", "#2e8b57", "#c2403a", "#7a4fa3", "#d89a2b"];
const BOTTOM_COLORS = ["#2b2f36", "#33527a", "#7a6a55", "#8a8f98", "#5a2f2f", "#1f4d3a"];
const HAIR = ["#000000", "#3b2a20", "#6b3e26", "#a5682a", "#d9b380", "#9a9a9a"];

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

/** What a character wears (SCR-850). */
function ClothesFields(props: {
  readonly look: PersonLook;
  readonly disabled: boolean;
  readonly set: (key: string, value: unknown) => void;
}): JSX.Element {
  const { look, disabled, set } = props;
  return (
    <>
      <ChoiceField
        label="Top"
        options={TOPS}
        value={look.top}
        disabled={disabled}
        onChange={(v) => {
          set("top", v);
        }}
      />
      <ColorField
        label="Top color"
        value={look.clothingColor}
        swatches={CLOTHING}
        disabled={disabled}
        onChange={(v) => {
          set("clothingColor", v);
        }}
      />
      <ChoiceField
        label="Bottom"
        options={BOTTOMS}
        value={look.bottom}
        disabled={disabled || look.top === "dress"}
        onChange={(v) => {
          set("bottom", v);
        }}
      />
      <ColorField
        label="Bottom color"
        value={look.bottomColor}
        swatches={BOTTOM_COLORS}
        disabled={disabled || look.top === "dress"}
        onChange={(v) => {
          set("bottomColor", v);
        }}
      />
    </>
  );
}

/** The looks of one person, a character or a colleague. */
export function LooksFields(props: {
  readonly person: PersonLookInput | undefined;
  /** A colleague picks a face; a character's follows Reputation (SCR-1470). */
  readonly ownFace?: boolean;
  readonly disabled: boolean;
  readonly set: (key: string, value: unknown) => void;
}): JSX.Element {
  const { disabled, set } = props;
  const look = resolveLook(props.person);
  return (
    <>
      <h4>Looks</h4>
      <ChoiceField
        label="Height"
        options={HEIGHTS}
        value={look.height}
        disabled={disabled}
        onChange={(v) => {
          set("height", v);
        }}
      />
      <ChoiceField
        label="Size"
        options={SIZES}
        value={look.size}
        disabled={disabled}
        onChange={(v) => {
          set("size", v);
        }}
      />
      <ColorField
        label="Skin"
        value={look.skinColor}
        swatches={SKIN}
        disabled={disabled}
        onChange={(v) => {
          set("skinColor", v);
        }}
      />
      <ClothesFields look={look} disabled={disabled} set={set} />
      <ChoiceField
        label="Hair"
        options={["yes", "no"]}
        value={look.hair ? "yes" : "no"}
        disabled={disabled}
        onChange={(v) => {
          set("hair", v === "yes");
        }}
      />
      <ColorField
        label="Hair color"
        value={look.hairColor}
        swatches={HAIR}
        disabled={disabled || !look.hair}
        onChange={(v) => {
          set("hairColor", v);
        }}
      />
      {props.ownFace ? (
        <ChoiceField
          label="Face"
          options={FACES}
          value={look.face}
          disabled={disabled}
          onChange={(v) => {
            set("face", v);
          }}
        />
      ) : null}
    </>
  );
}

/** The people of a file, with Add, Duplicate and Delete. */
export function PersonList(props: {
  /** What the group is called, such as Characters. */
  readonly label: string;
  readonly addLabel: string;
  readonly entries: readonly {
    readonly look: PersonLookInput | undefined;
    readonly title: string;
  }[];
  readonly index: number;
  readonly readOnly: boolean;
  /** Why the picked one cannot be deleted, or undefined when it can. */
  readonly keep: string | undefined;
  readonly onPick: (index: number) => void;
  /** Adds a new one, or a copy of the one at `from`. */
  readonly onAdd: (from?: number) => void;
  readonly onRemove: () => void;
}): JSX.Element {
  const { index, keep } = props;
  return (
    <div class="vis-list">
      <div class="vis-choices" role="group" aria-label={props.label}>
        {props.entries.map((entry, i) => (
          <button
            key={i}
            type="button"
            class={`ui-button vis-person${i === index ? " vis-choice--on" : ""}`}
            aria-pressed={i === index}
            onClick={() => {
              props.onPick(i);
            }}
          >
            <Character look={entry.look} size={28} label="" />
            {entry.title}
          </button>
        ))}
      </div>
      {props.readOnly ? null : (
        <div class="vis-choices">
          <button
            type="button"
            class="ui-button ui-button--small"
            onClick={() => {
              props.onAdd();
            }}
          >
            {props.addLabel}
          </button>
          <button
            type="button"
            class="ui-button ui-button--small"
            onClick={() => {
              props.onAdd(index);
            }}
          >
            Duplicate
          </button>
          <button
            type="button"
            class="ui-button ui-button--small"
            disabled={keep !== undefined}
            title={keep}
            onClick={props.onRemove}
          >
            Delete
          </button>
          {keep ? <span class="muted">{keep}</span> : null}
        </div>
      )}
    </div>
  );
}
