import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import {
  BOTTOMS,
  FACES,
  GENDERS,
  HEIGHTS,
  RANDOM_VOICE,
  resolveLook,
  SIZES,
  TOPS,
  type Gender,
  type PersonLook,
} from "../../../core";
import { Avatar, BUILTIN_URLS } from "../../../game";
import {
  ADJUST_MAX,
  BUILTIN_CLIPS,
  NAME_PART_MAX,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  splitAvatars,
  startWith,
  voiceSuits,
  type AudioClip,
  type StartValues,
  type VariantsRead,
} from "../../../workweek";
import { FileActions } from "../JsonFile";
import { validateFile } from "../validate-file";
import { Verdict } from "../Verdict";
import {
  addAvatar,
  avatarTitle,
  idProblem,
  newAvatarsDoc,
  parseAvatarsDoc,
  parseObject,
  removeAvatar,
  retargetVariants,
  toText,
  withAdjust,
  withAvatar,
  withLastName,
  withLook,
  type AvatarEntry,
  type AvatarsDoc,
} from "./avatar-doc";
import { AvatarPreview } from "./AvatarPreview";
import { ChoiceField, ColorField, OffsetField } from "./fields";

const SKIN = ["#f9dcc4", "#f1c9a5", "#e0b896", "#c68642", "#8d5524", "#5a3825"];
const CLOTHING = ["#5b6470", "#2f6fb2", "#2e8b57", "#c2403a", "#7a4fa3", "#d89a2b"];
const BOTTOM_COLORS = ["#2b2f36", "#33527a", "#7a6a55", "#8a8f98", "#5a2f2f", "#1f4d3a"];
const HAIR = ["#000000", "#3b2a20", "#6b3e26", "#a5682a", "#d9b380", "#9a9a9a"];

/** What the visual editor needs of the scenario's draft. */
export interface AvatarEditorProps {
  readonly file: string;
  readonly texts: ReadonlyMap<string, string>;
  readonly metaFile: string;
  readonly readOnly: boolean;
  readonly formatOf: (name: string) => string | undefined;
  readonly dirtyIn: (names: readonly string[]) => string[];
  readonly onChange: (name: string, text: string) => void;
  readonly onSaveMany: (names: readonly string[]) => void;
  readonly onDiscardMany: (names: readonly string[]) => void;
}

/** The name of the scenario's variants file. */
function variantsName(props: AvatarEditorProps): string | undefined {
  return [...props.texts.keys()].find((n) => props.formatOf(n) === "9to5-variants");
}

/** Save and Discard of everything the editor changes: the avatars, and what names them. */
function EditorActions(props: AvatarEditorProps): JSX.Element | null {
  if (props.readOnly) return null;
  const variants = variantsName(props);
  const names = [props.file, ...(variants === undefined ? [] : [variants])];
  // The .scnr belongs here only when this editor has just named the avatars file in it.
  const meta = parseObject(props.texts.get(props.metaFile));
  if (meta?.avatars === props.file) names.push(props.metaFile);
  const dirty = props.dirtyIn(names);
  const others = dirty.filter((n) => n !== props.file);
  return (
    <div class="fp-actions">
      <FileActions
        label={props.file}
        dirty={dirty.length > 0}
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

/** Shown while there is no avatars file: move them out of an older variants file, or start one. */
function NoFile(props: AvatarEditorProps): JSX.Element {
  const variants = variantsName(props);
  const split = splitAvatars(
    parseObject(variants === undefined ? undefined : props.texts.get(variants)),
  );
  const meta = parseObject(props.texts.get(props.metaFile));
  const create = (): void => {
    if (split && variants !== undefined) {
      props.onChange(props.file, toText(split.avatars));
      props.onChange(variants, toText(split.variants));
    } else props.onChange(props.file, toText(newAvatarsDoc()));
    if (meta) props.onChange(props.metaFile, toText({ ...meta, avatars: props.file }));
  };
  return (
    <div class="scn-pane">
      <p>
        {split
          ? `This scenario keeps its avatars inside ${variants ?? "the variants file"}. They have their own file now.`
          : "This scenario has no avatars file yet."}
      </p>
      {props.readOnly ? null : (
        <p>
          <button type="button" class="ui-button ui-button--primary" onClick={create}>
            {split ? "Move the avatars to their own file" : "Add an avatar"}
          </button>
        </p>
      )}
    </div>
  );
}

/** The starting values each variant gives this avatar. */
function StartTable(
  props: AvatarEditorProps & { readonly avatar: AvatarEntry },
): JSX.Element | null {
  const name = variantsName(props);
  const doc = parseObject(name === undefined ? undefined : props.texts.get(name));
  const list = (Array.isArray(doc?.variants) ? doc.variants : []) as VariantsRead["variants"];
  const rows = list.flatMap((v) => {
    const rules = parseObject(props.texts.get(v.config.rules))?.reputation as
      { start: number; min: number; max: number } | undefined;
    if (!rules) return [];
    const base: StartValues | undefined = v.start;
    const with_ = startWith(base, props.avatar.adjust, rules);
    return [
      {
        id: v.id,
        title: v.title || v.id,
        reputation: with_?.reputation ?? rules.start,
        social: SOCIAL_AXES.map((a) => with_?.social?.[a] ?? 0),
        isDefault: v.avatar === props.avatar.id,
      },
    ];
  });
  if (rows.length === 0) return null;
  return (
    <div class="vis-starts">
      <table class="scn-table" aria-label="Starting values">
        <thead>
          <tr>
            <th>Starts with, in</th>
            <th>Reputation</th>
            {SOCIAL_AXES.map((a) => (
              <th key={a} title={SOCIAL_AXIS_INFO[a].label}>
                {SOCIAL_AXIS_INFO[a].label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                {r.title}
                {r.isDefault ? <span class="muted"> · default here</span> : null}
              </td>
              <td>{r.reputation}</td>
              {r.social.map((n, i) => (
                <td key={SOCIAL_AXES[i]}>{n}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The id box: applied when left, and only when it is a free, well-formed id. */
function IdField(props: {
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

/** What an avatar wears (SCR-850). */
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

/** The looks of one avatar. */
function LooksFields(props: {
  readonly avatar: AvatarEntry;
  readonly disabled: boolean;
  readonly onChange: (next: AvatarEntry) => void;
}): JSX.Element {
  const { avatar, disabled } = props;
  const look = resolveLook(avatar.person);
  const set = (key: string, value: unknown): void => {
    props.onChange(withLook(avatar, key, value));
  };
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
      <ChoiceField
        label="Face"
        options={FACES}
        value={look.face}
        disabled={disabled}
        onChange={(v) => {
          set("face", v);
        }}
      />
    </>
  );
}

/** What one avatar adds to the starting values. */
function AdjustFields(props: {
  readonly avatar: AvatarEntry;
  readonly disabled: boolean;
  readonly onChange: (next: AvatarEntry) => void;
}): JSX.Element {
  const { avatar, disabled } = props;
  return (
    <>
      <h4>Strengths and weaknesses</h4>
      <p class="muted">Added to a variant's starting values. 0 is neutral.</p>
      <OffsetField
        label="Reputation"
        color="var(--color-accent)"
        max={ADJUST_MAX}
        value={avatar.adjust?.reputation ?? 0}
        disabled={disabled}
        onChange={(n) => {
          props.onChange(withAdjust(avatar, "reputation", n));
        }}
      />
      {SOCIAL_AXES.map((a) => (
        <OffsetField
          key={a}
          label={SOCIAL_AXIS_INFO[a].label}
          color={SOCIAL_AXIS_INFO[a].color}
          max={ADJUST_MAX}
          value={avatar.adjust?.social?.[a] ?? 0}
          disabled={disabled}
          onChange={(n) => {
            props.onChange(withAdjust(avatar, a, n));
          }}
        />
      ))}
    </>
  );
}

/** Every field of one avatar. */
function AvatarForm(props: {
  readonly avatar: AvatarEntry;
  readonly disabled: boolean;
  readonly problemOf: (id: string) => string | undefined;
  readonly onChange: (next: AvatarEntry) => void;
  readonly onRename: (id: string) => void;
  readonly ownVoices: readonly Voice[];
}): JSX.Element {
  const { avatar, disabled } = props;
  return (
    <div class="vis-form">
      <label class="vis-field">
        <span class="vis-field__label">First name</span>
        <input
          type="text"
          maxLength={NAME_PART_MAX}
          value={avatar.firstName ?? ""}
          disabled={disabled}
          onInput={(e) => {
            props.onChange({ ...avatar, firstName: e.currentTarget.value });
          }}
        />
      </label>
      <label class="vis-field">
        <span class="vis-field__label">Last name</span>
        <input
          type="text"
          maxLength={NAME_PART_MAX}
          value={avatar.lastName ?? ""}
          disabled={disabled}
          onInput={(e) => {
            props.onChange(withLastName(avatar, e.currentTarget.value));
          }}
        />
      </label>
      <IdField
        key={avatar.id}
        id={avatar.id ?? ""}
        disabled={disabled}
        problemOf={props.problemOf}
        onRename={props.onRename}
      />
      <LooksFields avatar={avatar} disabled={disabled} onChange={props.onChange} />
      <VoiceFields
        avatar={avatar}
        disabled={disabled}
        own={props.ownVoices}
        onChange={props.onChange}
      />
      <AdjustFields avatar={avatar} disabled={disabled} onChange={props.onChange} />
    </div>
  );
}

/** A voice an avatar can be given. */
interface Voice {
  readonly id: string;
  readonly label: string;
  readonly gender?: Gender | undefined;
}

/** The voice clips of the scenario's own audio bank. */
function ownVoices(props: AvatarEditorProps): readonly Voice[] {
  const name = [...props.texts.keys()].find((n) => props.formatOf(n) === "9to5-audio-bank");
  const bank = name === undefined ? undefined : parseObject(props.texts.get(name));
  const clips = Array.isArray(bank?.clips) ? (bank.clips as Partial<AudioClip>[]) : [];
  return clips.flatMap((c) =>
    c.kind === "voice" && c.id !== undefined ? [{ id: c.id, label: c.label ?? c.id }] : [],
  );
}

/** Gender and greeting voice (SCR-1210): the voices offered are the gender's. */
function VoiceFields(props: {
  readonly avatar: AvatarEntry;
  readonly disabled: boolean;
  readonly own: readonly Voice[];
  readonly onChange: (next: AvatarEntry) => void;
}): JSX.Element {
  const { avatar, disabled } = props;
  const gender = avatar.person?.gender ?? "neutral";
  const voice = avatar.person?.voice ?? RANDOM_VOICE;
  const builtIn = BUILTIN_CLIPS.filter((c) => c.kind === "voice" && BUILTIN_URLS.has(c.id));
  const offered: readonly Voice[] = [...builtIn, ...props.own].filter((v) =>
    voiceSuits(v.gender, gender),
  );
  const url = BUILTIN_URLS.get(voice);
  return (
    <>
      <h4>Voice</h4>
      <ChoiceField
        label="Gender"
        options={GENDERS}
        value={gender}
        disabled={disabled}
        onChange={(next) => {
          const kept = [...builtIn, ...props.own].find((v) => v.id === voice);
          const changed = withLook(avatar, "gender", next);
          props.onChange(
            kept && !voiceSuits(kept.gender, next)
              ? withLook(changed, "voice", RANDOM_VOICE)
              : changed,
          );
        }}
      />
      <label class="vis-field">
        <span class="vis-field__label">Greeting</span>
        <select
          aria-label="Greeting"
          value={voice}
          disabled={disabled}
          onChange={(e) => {
            props.onChange(withLook(avatar, "voice", e.currentTarget.value));
          }}
        >
          <option value={RANDOM_VOICE}>Random</option>
          {offered.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        {url === undefined ? null : (
          <button
            type="button"
            class="ui-button ui-button--small"
            onClick={() => {
              void new Audio(url).play();
            }}
          >
            Play
          </button>
        )}
      </label>
    </>
  );
}

/** The list of avatars with Add, Duplicate and Delete. */
function AvatarList(props: {
  readonly doc: AvatarsDoc;
  readonly index: number;
  readonly readOnly: boolean;
  readonly onPick: (index: number) => void;
  readonly onAdd: (from?: AvatarEntry) => void;
  readonly onRemove: () => void;
}): JSX.Element {
  const { doc, index } = props;
  return (
    <div class="vis-list">
      <div class="vis-choices" role="group" aria-label="Avatars">
        {doc.avatars.map((a, i) => (
          <button
            key={i}
            type="button"
            class={`ui-button vis-person${i === index ? " vis-choice--on" : ""}`}
            aria-pressed={i === index}
            onClick={() => {
              props.onPick(i);
            }}
          >
            <Avatar look={a.person} size={28} label="" />
            {avatarTitle(a)}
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
            Add avatar
          </button>
          <button
            type="button"
            class="ui-button ui-button--small"
            onClick={() => {
              props.onAdd(doc.avatars[index]);
            }}
          >
            Duplicate
          </button>
          <button
            type="button"
            class="ui-button ui-button--small"
            disabled={doc.avatars.length < 2}
            title={doc.avatars.length < 2 ? "A scenario needs at least one avatar" : undefined}
            onClick={props.onRemove}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * The Visualize tab of the avatars file (SCR-700, the first visual editor of issue #152): the
 * picked avatar turning in 3D beside every one of its fields. Each change is written into the
 * file's text at once, so Edit, Save and Discard work on the same draft.
 */
export function AvatarEditor(props: AvatarEditorProps): JSX.Element {
  const text = props.texts.get(props.file);
  const doc = useMemo(() => parseAvatarsDoc(text), [text]);
  const verdict = useMemo(
    () => (text === undefined ? undefined : validateFile(props.file, text, "9to5-avatars")),
    [text],
  );
  const [picked, setPicked] = useState(0);
  if (text === undefined) return <NoFile {...props} />;
  const invalid = verdict && !verdict.ok ? <Verdict verdict={verdict} /> : null;
  const index = Math.min(picked, (doc?.avatars.length ?? 0) - 1);
  const avatar = doc?.avatars[index];
  if (!doc || !avatar) {
    return (
      <div class="scn-pane">
        <p>Fix the file in Edit to see the avatars.</p>
        {invalid}
        <EditorActions {...props} />
      </div>
    );
  }
  const write = (next: AvatarsDoc): void => {
    props.onChange(props.file, toText(next));
  };
  /** Keeps the variants that default to `from` pointing at an avatar that exists. */
  const retarget = (from: string | undefined, to: string | undefined): void => {
    const name = variantsName(props);
    if (name === undefined || from === undefined) return;
    const next = retargetVariants(parseObject(props.texts.get(name)), from, to);
    if (next) props.onChange(name, toText(next));
  };
  return (
    <div class="scn-pane">
      <EditorActions {...props} />
      {invalid}
      <AvatarList
        doc={doc}
        index={index}
        readOnly={props.readOnly}
        onPick={setPicked}
        onAdd={(from) => {
          write(addAvatar(doc, from));
          setPicked(doc.avatars.length);
        }}
        onRemove={() => {
          retarget(avatar.id, undefined);
          write(removeAvatar(doc, index));
        }}
      />
      <div class="vis-editor">
        <div class="vis-view">
          <AvatarPreview look={avatar.person} label={`${avatarTitle(avatar)}, turning`} />
          <div class="vis-view__portrait">
            <Avatar look={avatar.person} size={56} label="Portrait" />
            <span class="muted">Portrait in the game. Drag the figure to turn it.</span>
          </div>
        </div>
        <div>
          <AvatarForm
            ownVoices={ownVoices(props)}
            avatar={avatar}
            disabled={props.readOnly}
            problemOf={(id) => idProblem(doc, index, id)}
            onChange={(next) => {
              write(withAvatar(doc, index, next));
            }}
            onRename={(id) => {
              retarget(avatar.id, id);
              write(withAvatar(doc, index, { ...avatar, id }));
            }}
          />
          <StartTable {...props} avatar={avatar} />
        </div>
      </div>
    </div>
  );
}
