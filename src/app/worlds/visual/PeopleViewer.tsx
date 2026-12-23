import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Character } from "../../../game";
import { FileActions } from "../JsonFile";
import { validateFile } from "../validate-file";
import { Verdict } from "../Verdict";
import { toText, withLook } from "./character-doc";
import { CharacterPreview } from "./CharacterPreview";
import {
  addPerson,
  filesNaming,
  parsePeopleDoc,
  personIdProblem,
  personReferences,
  removePerson,
  withPerson,
  withSound,
  withText,
  type PeopleDoc,
  type PersonEntry,
} from "./people-doc";
import { IdField, LooksFields, PersonList } from "./person-fields";
import { VoiceFields, type VoiceSources } from "./VoiceFields";

/** What the editor needs of the world's draft. */
export interface PeopleViewerProps extends VoiceSources {
  readonly file: string;
  readonly readOnly: boolean;
  readonly dirtyIn: (names: readonly string[]) => string[];
  readonly onChange: (name: string, text: string) => void;
  readonly onSaveMany: (names: readonly string[]) => void;
  readonly onDiscardMany: (names: readonly string[]) => void;
}

/** Save and Discard of the people bank, together with the files that name its people. */
function EditorActions(props: PeopleViewerProps & { readonly doc: PeopleDoc | undefined }) {
  if (props.readOnly) return null;
  const naming = (props.doc?.people ?? []).flatMap((p) =>
    filesNaming(props.texts, props.file, p.id ?? ""),
  );
  const dirty = props.dirtyIn([...new Set([props.file, ...naming])]);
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

/** One line of text of a person. */
function TextField(props: {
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

/** Every field of one colleague. */
function PersonForm(props: {
  readonly doc: PeopleDoc;
  readonly index: number;
  readonly person: PersonEntry;
  readonly disabled: boolean;
  readonly sources: VoiceSources;
  readonly onChange: (next: PersonEntry) => void;
  readonly onRename: (id: string) => void;
}): JSX.Element {
  const { person, disabled } = props;
  const text = (key: "name" | "title" | "manner") => (value: string) => {
    props.onChange(withText(person, key, value));
  };
  return (
    <div class="vis-form">
      <TextField
        label="Name"
        max={80}
        value={person.name}
        disabled={disabled}
        onInput={text("name")}
      />
      <IdField
        key={person.id}
        id={person.id ?? ""}
        disabled={disabled}
        problemOf={(id) => personIdProblem(props.doc, props.index, id)}
        onRename={props.onRename}
      />
      <TextField
        label="Job title"
        max={80}
        value={person.title}
        disabled={disabled}
        onInput={text("title")}
      />
      <label class="vis-field">
        <span class="vis-field__label">Personality</span>
        <select
          value={person.personalityId ?? ""}
          disabled={disabled}
          onChange={(e) => {
            props.onChange(withText(person, "personalityId", e.currentTarget.value));
          }}
        >
          {(props.doc.personalities ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.label ?? p.id}
            </option>
          ))}
        </select>
      </label>
      <TextField
        label="Manner of speaking"
        max={240}
        value={person.manner}
        disabled={disabled}
        onInput={text("manner")}
      />
      <VoiceFields
        key={person.id}
        sources={props.sources}
        person={person.person ?? {}}
        {...(person.id === undefined ? {} : { personId: person.id })}
        disabled={disabled}
        onChange={(sound) => {
          props.onChange(withSound(person, sound));
        }}
      />
      <LooksFields
        ownFace
        person={person.person}
        disabled={disabled}
        set={(key, value) => {
          props.onChange(withLook(person, key, value));
        }}
      />
    </div>
  );
}

/** Why the picked colleague must stay, or undefined when they can be deleted. */
function keepReason(props: PeopleViewerProps, doc: PeopleDoc, person: PersonEntry) {
  if (doc.people.length < 2) return "A world needs at least one person.";
  const used = filesNaming(props.texts, props.file, person.id ?? "");
  return used.length > 0 ? `Used by ${used.join(" and ")}, so they can't be deleted.` : undefined;
}

/**
 * The Visualize tab of the People bank (SCR-1310): the picked colleague turning in 3D beside their
 * fields, edited as characters are. A new id is written into every file that names the person.
 */
export function PeopleViewer(props: PeopleViewerProps): JSX.Element {
  const [picked, setPicked] = useState(0);
  const text = props.texts.get(props.file);
  const doc = parsePeopleDoc(text);
  const index = Math.min(picked, (doc?.people.length ?? 0) - 1);
  const person = doc?.people[index];
  const verdict =
    text === undefined ? undefined : validateFile(props.file, text, "9to5-people-bank");
  const invalid = verdict && !verdict.ok ? <Verdict verdict={verdict} /> : null;
  if (!doc || !person) {
    return (
      <div class="scn-pane">
        <p>Fix the file in Edit to see the people.</p>
        {invalid}
        <EditorActions {...props} doc={doc} />
      </div>
    );
  }
  const write = (next: PeopleDoc): void => {
    props.onChange(props.file, toText(next));
  };
  const rename = (id: string): void => {
    const from = person.id;
    // A repeated id is someone else's too, so what names it stays.
    if (from && doc.people.filter((p) => p.id === from).length === 1) {
      for (const [name, next] of personReferences(props.texts, props.file, from, id))
        props.onChange(name, next);
    }
    write(withPerson(doc, index, { ...person, id }));
  };
  return (
    <div class="scn-pane">
      <EditorActions {...props} doc={doc} />
      {invalid}
      <PersonList
        label="People"
        addLabel="Add person"
        entries={doc.people.map((p) => ({
          look: p.person,
          title: (p.name ?? "").trim() || (p.id ?? "Person"),
        }))}
        index={index}
        readOnly={props.readOnly}
        keep={props.readOnly ? undefined : keepReason(props, doc, person)}
        onPick={setPicked}
        onAdd={(from) => {
          write(addPerson(doc, from === undefined ? undefined : doc.people[from]));
          setPicked(doc.people.length);
        }}
        onRemove={() => {
          write(removePerson(doc, index));
        }}
      />
      <div class="vis-editor">
        <div class="vis-view">
          <CharacterPreview look={person.person} label={`${person.name ?? "Person"}, turning`} />
          <div class="vis-view__portrait">
            <Character look={person.person} size={56} label="Portrait" />
            <span class="muted">Portrait in the game. Drag the figure to turn it.</span>
          </div>
        </div>
        <PersonForm
          doc={doc}
          index={index}
          person={person}
          disabled={props.readOnly}
          sources={props}
          onChange={(next) => {
            write(withPerson(doc, index, next));
          }}
          onRename={rename}
        />
      </div>
    </div>
  );
}
