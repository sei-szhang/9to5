import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { PALETTE } from "../../../render";
import { toText } from "./character-doc";
import {
  addPreset,
  parseDecorDoc,
  presetIdProblem,
  presetUses,
  removePreset,
  renamePreset,
  shownColors,
  withColor,
  withPreset,
  type ColorKey,
  type DecorDoc,
  type Preset,
} from "./decor-doc";
import {
  EditorActions,
  IdField,
  ItemList,
  TextField,
  useInvalid,
  type EditorProps,
} from "./editor-parts";
import { ChoiceField, ColorField, READ_ONLY } from "./fields";
import { RoomPreview } from "./RoomPreview";

/** What the editor needs of the world's draft. */
export interface DecorViewerProps extends EditorProps {
  readonly formatOf: (name: string) => string | undefined;
}

const SWATCHES: Readonly<Record<ColorKey, readonly string[]>> = {
  floorColor: ["#c9ced6", "#b98a5e", "#8a6b45", "#a89f94", "#8fa9c4", "#e3d7c1"],
  wallColor: ["#f2f1ed", "#fbf0e4", "#eaf2fb", "#dce8dd", "#fbe6a2", "#e9a093"],
};

const GAME_COLORS = { floor: PALETTE.floor.office, wall: PALETTE.wall };

/** One surface of a finish: whether the finish colors it, and in what color. */
function SurfaceFields(props: {
  readonly label: string;
  readonly colorLabel: string;
  readonly colorKey: ColorKey;
  readonly preset: Preset;
  /** The color on show when the finish sets none. */
  readonly shown: string;
  readonly disabled: boolean;
  readonly onChange: (next: Preset) => void;
}): JSX.Element {
  const { preset, colorKey, disabled, label } = props;
  const own = preset[colorKey];
  const other = preset[colorKey === "floorColor" ? "wallColor" : "floorColor"];
  // A finish has to color something.
  const only = own !== undefined && other === undefined;
  return (
    <>
      <ChoiceField
        label={label}
        options={["own color", "not set"]}
        value={own === undefined ? "not set" : "own color"}
        disabled={disabled || only}
        why={disabled ? READ_ONLY : "A finish needs a floor or a wall color."}
        onChange={(v) => {
          props.onChange(withColor(preset, colorKey, v === "not set" ? undefined : props.shown));
        }}
      />
      <ColorField
        label={props.colorLabel}
        value={own ?? props.shown}
        swatches={SWATCHES[colorKey]}
        disabled={disabled || own === undefined}
        onChange={(v) => {
          props.onChange(withColor(preset, colorKey, v));
        }}
      />
    </>
  );
}

/** Where a finish is used, in a few words. */
function usedText(used: { readonly isDefault: boolean; readonly rooms: number }): string {
  const parts = [
    ...(used.isDefault ? ["Default finish"] : []),
    ...(used.rooms > 0 ? [`${String(used.rooms)} ${used.rooms === 1 ? "room" : "rooms"}`] : []),
  ];
  return parts.join(" · ") || "Not used";
}

/** A finish's two colors as a small square, wall over floor. */
function Chip({ colors }: { readonly colors: { floor: string; wall: string } }): JSX.Element {
  return (
    <span
      class="vis-chip"
      aria-hidden="true"
      style={{ "--vis-wall": colors.wall, "--vis-floor": colors.floor }}
    />
  );
}

/** Every field of one finish. */
function PresetForm(props: {
  readonly doc: DecorDoc;
  readonly index: number;
  readonly preset: Preset;
  readonly shown: { readonly floor: string; readonly wall: string };
  readonly disabled: boolean;
  readonly onChange: (next: Preset) => void;
  readonly onRename: (id: string) => void;
}): JSX.Element {
  const { preset, disabled, shown, onChange } = props;
  return (
    <div class="vis-form">
      <TextField
        label="Name"
        max={80}
        value={preset.label}
        disabled={disabled}
        onInput={(label) => {
          onChange({ ...preset, label });
        }}
      />
      <IdField
        key={preset.id}
        id={preset.id ?? ""}
        disabled={disabled}
        problemOf={(id) => presetIdProblem(props.doc, props.index, id)}
        onRename={props.onRename}
      />
      <SurfaceFields
        label="Floor"
        colorLabel="Floor color"
        colorKey="floorColor"
        preset={preset}
        shown={shown.floor}
        disabled={disabled}
        onChange={onChange}
      />
      <SurfaceFields
        label="Walls"
        colorLabel="Wall color"
        colorKey="wallColor"
        preset={preset}
        shown={shown.wall}
        disabled={disabled}
        onChange={onChange}
      />
    </div>
  );
}

/** Why the picked finish must stay, or undefined when it can be deleted. */
function keepReason(doc: DecorDoc, used: { isDefault: boolean; rooms: number }) {
  if (doc.presets.length < 2) return "A world needs at least one finish.";
  return used.isDefault || used.rooms > 0 ? "Used in Finishes, so it can't be deleted." : undefined;
}

/**
 * The Visualize tab of Decor (SCR-2600): the world's finishes as color chips, the picked one on a
 * sample room beside its name and colors. A new id is written into the Finishes that name it.
 */
export function DecorViewer(props: DecorViewerProps): JSX.Element {
  const [picked, setPicked] = useState(0);
  const text = props.texts.get(props.file);
  const doc = parseDecorDoc(text);
  const invalid = useInvalid(props.file, text, "9to5-decoration-bank");
  const finishes = [...props.texts.keys()].filter(
    (n) => props.formatOf(n) === "9to5-building-finishes",
  );
  const finishTexts = finishes.map((n) => props.texts.get(n));
  const index = Math.min(picked, (doc?.presets.length ?? 0) - 1);
  const preset = doc?.presets[index];
  if (!doc || !preset) {
    return (
      <div class="scn-pane">
        <p>Fix the file in Edit to see the finishes.</p>
        {invalid}
        <EditorActions {...props} also={finishes} />
      </div>
    );
  }
  const colorsOf = (p: Preset) => shownColors(doc, p, finishTexts, GAME_COLORS);
  const shown = colorsOf(preset);
  const used = presetUses(finishTexts, preset.id ?? "");
  const write = (next: DecorDoc): void => {
    props.onChange(props.file, toText(next));
  };
  const rename = (id: string): void => {
    const from = preset.id;
    // A repeated id is another finish's too, so what names it stays.
    if (from && doc.presets.filter((p) => p.id === from).length === 1) {
      for (const [name, next] of renamePreset(props.texts, finishes, from, id))
        props.onChange(name, next);
    }
    write(withPreset(doc, index, { ...preset, id }));
  };
  const title = (p: Preset): string => (p.label ?? "").trim() || (p.id ?? "Finish");
  return (
    <div class="scn-pane">
      <EditorActions {...props} also={finishes} />
      {invalid}
      <ItemList
        label="Finishes"
        addLabel="Add finish"
        entries={doc.presets.map((p) => ({ title: title(p), icon: <Chip colors={colorsOf(p)} /> }))}
        index={index}
        readOnly={props.readOnly}
        keep={keepReason(doc, used)}
        onPick={setPicked}
        onAdd={(from) => {
          write(addPreset(doc, from === undefined ? undefined : doc.presets[from]));
          setPicked(doc.presets.length);
        }}
        onRemove={() => {
          write(removePreset(doc, index));
        }}
      />
      <div class="vis-editor">
        <div class="vis-view">
          <RoomPreview floor={shown.floor} wall={shown.wall} label={`Room in ${title(preset)}`} />
          <div class="vis-view__portrait">
            <span class="muted">{usedText(used)}. Drag the room to turn it.</span>
          </div>
        </div>
        <PresetForm
          doc={doc}
          index={index}
          preset={preset}
          shown={shown}
          disabled={props.readOnly}
          onChange={(next) => {
            write(withPreset(doc, index, next));
          }}
          onRename={rename}
        />
      </div>
    </div>
  );
}
