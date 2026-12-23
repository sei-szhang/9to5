import type { JSX } from "preact";
import { useMemo, useState } from "preact/hooks";
import { Character } from "../../../game";
import {
  ADJUST_MAX,
  NAME_PART_MAX,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  splitCharacters,
  startWith,
  type StartValues,
  type ScenariosRead,
} from "../../../workweek";
import { FileActions } from "../JsonFile";
import { validateFile } from "../validate-file";
import { Verdict } from "../Verdict";
import {
  addCharacter,
  characterTitle,
  idProblem,
  newCharactersDoc,
  parseCharactersDoc,
  parseObject,
  removeCharacter,
  retargetScenarios,
  toText,
  withAdjust,
  withCharacter,
  withLastName,
  withLook,
  withSound,
  type CharacterEntry,
  type CharactersDoc,
} from "./character-doc";
import { CharacterPreview } from "./CharacterPreview";
import { VoiceFields, type VoiceSources } from "./VoiceFields";
import { OffsetField } from "./fields";
import { IdField, LooksFields, PersonList } from "./person-fields";

/** What the visual editor needs of the world's draft. */
export interface CharacterEditorProps {
  readonly file: string;
  readonly texts: ReadonlyMap<string, string>;
  readonly metaFile: string;
  readonly readOnly: boolean;
  readonly images?: VoiceSources["images"];
  readonly formatOf: (name: string) => string | undefined;
  readonly dirtyIn: (names: readonly string[]) => string[];
  readonly onChange: (name: string, text: string) => void;
  readonly onSaveMany: (names: readonly string[]) => void;
  readonly onDiscardMany: (names: readonly string[]) => void;
}

/** The name of the world's scenarios file. */
function scenariosName(props: CharacterEditorProps): string | undefined {
  return [...props.texts.keys()].find((n) => props.formatOf(n) === "9to5-scenarios");
}

/** Save and Discard of everything the editor changes: the characters, and what names them. */
function EditorActions(props: CharacterEditorProps): JSX.Element | null {
  if (props.readOnly) return null;
  const scenarios = scenariosName(props);
  const names = [props.file, ...(scenarios === undefined ? [] : [scenarios])];
  // The .world belongs here only when this editor has just named the characters file in it.
  const meta = parseObject(props.texts.get(props.metaFile));
  if (meta?.characters === props.file) names.push(props.metaFile);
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

/** Shown while there is no characters file: move them out of an older scenarios file, or start one. */
function NoFile(props: CharacterEditorProps): JSX.Element {
  const scenarios = scenariosName(props);
  const split = splitCharacters(
    parseObject(scenarios === undefined ? undefined : props.texts.get(scenarios)),
  );
  const meta = parseObject(props.texts.get(props.metaFile));
  const create = (): void => {
    if (split && scenarios !== undefined) {
      props.onChange(props.file, toText(split.characters));
      props.onChange(scenarios, toText(split.scenarios));
    } else props.onChange(props.file, toText(newCharactersDoc()));
    if (meta) props.onChange(props.metaFile, toText({ ...meta, characters: props.file }));
  };
  return (
    <div class="scn-pane">
      <p>
        {split
          ? `This world keeps its characters inside ${scenarios ?? "the scenarios file"}. They have their own file now.`
          : "This world has no characters file yet."}
      </p>
      {props.readOnly ? null : (
        <p>
          <button type="button" class="ui-button ui-button--primary" onClick={create}>
            {split ? "Move the characters to their own file" : "Add a character"}
          </button>
        </p>
      )}
    </div>
  );
}

/** The starting values each scenario gives this character. */
function StartTable(
  props: CharacterEditorProps & { readonly character: CharacterEntry },
): JSX.Element | null {
  const name = scenariosName(props);
  const doc = parseObject(name === undefined ? undefined : props.texts.get(name));
  const list = (Array.isArray(doc?.scenarios) ? doc.scenarios : []) as ScenariosRead["scenarios"];
  const rows = list.flatMap((v) => {
    const rules = parseObject(props.texts.get(v.config.rules))?.reputation as
      { start: number; min: number; max: number } | undefined;
    if (!rules) return [];
    const base: StartValues | undefined = v.start;
    const with_ = startWith(base, props.character.adjust, rules);
    return [
      {
        id: v.id,
        title: v.title || v.id,
        reputation: with_?.reputation ?? rules.start,
        social: SOCIAL_AXES.map((a) => with_?.social?.[a] ?? 0),
        isDefault: v.character === props.character.id,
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

/** What one character adds to the starting values. */
function AdjustFields(props: {
  readonly character: CharacterEntry;
  readonly disabled: boolean;
  readonly onChange: (next: CharacterEntry) => void;
}): JSX.Element {
  const { character, disabled } = props;
  return (
    <>
      <h4>Strengths and weaknesses</h4>
      <p class="muted">Added to a scenario's starting values. 0 is neutral.</p>
      <OffsetField
        label="Reputation"
        color="var(--color-accent)"
        max={ADJUST_MAX}
        value={character.adjust?.reputation ?? 0}
        disabled={disabled}
        onChange={(n) => {
          props.onChange(withAdjust(character, "reputation", n));
        }}
      />
      {SOCIAL_AXES.map((a) => (
        <OffsetField
          key={a}
          label={SOCIAL_AXIS_INFO[a].label}
          color={SOCIAL_AXIS_INFO[a].color}
          max={ADJUST_MAX}
          value={character.adjust?.social?.[a] ?? 0}
          disabled={disabled}
          onChange={(n) => {
            props.onChange(withAdjust(character, a, n));
          }}
        />
      ))}
    </>
  );
}

/** Every field of one character. */
function CharacterForm(props: {
  readonly character: CharacterEntry;
  readonly disabled: boolean;
  readonly problemOf: (id: string) => string | undefined;
  readonly onChange: (next: CharacterEntry) => void;
  readonly onRename: (id: string) => void;
  readonly sources: VoiceSources;
}): JSX.Element {
  const { character, disabled } = props;
  return (
    <div class="vis-form">
      <label class="vis-field">
        <span class="vis-field__label">First name</span>
        <input
          type="text"
          maxLength={NAME_PART_MAX}
          value={character.firstName ?? ""}
          disabled={disabled}
          onInput={(e) => {
            props.onChange({ ...character, firstName: e.currentTarget.value });
          }}
        />
      </label>
      <label class="vis-field">
        <span class="vis-field__label">Last name</span>
        <input
          type="text"
          maxLength={NAME_PART_MAX}
          value={character.lastName ?? ""}
          disabled={disabled}
          onInput={(e) => {
            props.onChange(withLastName(character, e.currentTarget.value));
          }}
        />
      </label>
      <IdField
        key={character.id}
        id={character.id ?? ""}
        disabled={disabled}
        problemOf={props.problemOf}
        onRename={props.onRename}
      />
      <VoiceFields
        key={character.id}
        sources={props.sources}
        person={character.person ?? {}}
        disabled={disabled}
        onChange={(sound) => {
          props.onChange(withSound(character, sound));
        }}
      />
      <LooksFields
        person={character.person}
        disabled={disabled}
        set={(key, value) => {
          props.onChange(withLook(character, key, value));
        }}
      />
      <AdjustFields character={character} disabled={disabled} onChange={props.onChange} />
    </div>
  );
}

/** The problems of the file as it is now, when it has any. */
function useInvalid(file: string, text: string | undefined): JSX.Element | null {
  const verdict = useMemo(
    () => (text === undefined ? undefined : validateFile(file, text, "9to5-characters")),
    [file, text],
  );
  return verdict && !verdict.ok ? <Verdict verdict={verdict} /> : null;
}

/**
 * The Visualize tab of the characters file (SCR-700, the first visual editor of issue #152): the
 * picked character turning in 3D beside every one of its fields. Each change is written into the
 * file's text at once, so Edit, Save and Discard work on the same draft.
 */
export function CharacterEditor(props: CharacterEditorProps): JSX.Element {
  const text = props.texts.get(props.file);
  const doc = useMemo(() => parseCharactersDoc(text), [text]);
  const invalid = useInvalid(props.file, text);
  const [picked, setPicked] = useState(0);
  if (text === undefined) return <NoFile {...props} />;
  const index = Math.min(picked, (doc?.characters.length ?? 0) - 1);
  const character = doc?.characters[index];
  if (!doc || !character) {
    return (
      <div class="scn-pane">
        <p>Fix the file in Edit to see the characters.</p>
        {invalid}
        <EditorActions {...props} />
      </div>
    );
  }
  const write = (next: CharactersDoc): void => {
    props.onChange(props.file, toText(next));
  };
  // Scenarios that default to `from` keep pointing at a character that exists.
  const retarget = (from: string | undefined, to: string | undefined): void => {
    const name = scenariosName(props);
    if (name === undefined || from === undefined) return;
    const next = retargetScenarios(parseObject(props.texts.get(name)), from, to);
    if (next) props.onChange(name, toText(next));
  };
  return (
    <div class="scn-pane">
      <EditorActions {...props} />
      {invalid}
      <PersonList
        label="Characters"
        addLabel="Add character"
        entries={doc.characters.map((a) => ({ look: a.person, title: characterTitle(a) }))}
        index={index}
        readOnly={props.readOnly}
        keep={doc.characters.length < 2 ? "A world needs at least one character." : undefined}
        onPick={setPicked}
        onAdd={(from) => {
          write(addCharacter(doc, from === undefined ? undefined : doc.characters[from]));
          setPicked(doc.characters.length);
        }}
        onRemove={() => {
          retarget(character.id, undefined);
          write(removeCharacter(doc, index));
        }}
      />
      <div class="vis-editor">
        <div class="vis-view">
          <CharacterPreview
            look={character.person}
            label={`${characterTitle(character)}, turning`}
          />
          <div class="vis-view__portrait">
            <Character look={character.person} size={56} label="Portrait" />
            <span class="muted">Portrait in the game. Drag the figure to turn it.</span>
          </div>
        </div>
        <div>
          <CharacterForm
            sources={props}
            character={character}
            disabled={props.readOnly}
            problemOf={(id) => idProblem(doc, index, id)}
            onChange={(next) => {
              write(withCharacter(doc, index, next));
            }}
            onRename={(id) => {
              retarget(character.id, id);
              write(withCharacter(doc, index, { ...character, id }));
            }}
          />
          <StartTable {...props} character={character} />
        </div>
      </div>
    </div>
  );
}
