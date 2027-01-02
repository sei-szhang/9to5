import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Character } from "../../../game";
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
import {
  EditorActions,
  IdField,
  ItemList,
  TextField,
  useInvalid,
  type EditorProps,
} from "./editor-parts";
import { LooksFields, personEntries } from "./person-fields";
import { VoiceFields, type VoiceSources } from "./VoiceFields";

/** What the editor needs of the world's draft. */
export interface PeopleViewerProps extends VoiceSources, EditorProps {}

/** Every field of one NPC. */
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
        person={person.person}
        disabled={disabled}
        set={(key, value) => {
          props.onChange(withLook(person, key, value));
        }}
      />
    </div>
  );
}

/** Why the picked NPC must stay, or undefined when they can be deleted. */
function keepReason(props: PeopleViewerProps, doc: PeopleDoc, person: PersonEntry) {
  if (doc.people.length < 2) return "A world needs at least one person.";
  const used = filesNaming(props.texts, props.file, person.id ?? "");
  return used.length > 0 ? `Used by ${used.join(" and ")}, so they can't be deleted.` : undefined;
}

/**
 * The Visualize tab of the People bank (SCR-1310): the picked NPC turning in 3D beside their
 * fields, edited as characters are. A new id is written into every file that names the person.
 */
export function PeopleViewer(props: PeopleViewerProps): JSX.Element {
  const [picked, setPicked] = useState(0);
  const text = props.texts.get(props.file);
  const doc = parsePeopleDoc(text);
  const index = Math.min(picked, (doc?.people.length ?? 0) - 1);
  const person = doc?.people[index];
  const invalid = useInvalid(props.file, text, "9to5-people-bank");
  // The files that name these people are saved and discarded with the bank.
  const also = (doc?.people ?? []).flatMap((p) => filesNaming(props.texts, props.file, p.id ?? ""));
  if (!doc || !person) {
    return (
      <div class="scn-pane">
        <p>Fix the file in Edit to see the people.</p>
        {invalid}
        <EditorActions {...props} also={also} />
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
      <EditorActions {...props} also={also} />
      {invalid}
      <ItemList
        label="People"
        addLabel="Add person"
        entries={personEntries(
          doc.people.map((p) => ({
            look: p.person,
            title: (p.name ?? "").trim() || (p.id ?? "Person"),
          })),
        )}
        index={index}
        readOnly={props.readOnly}
        keep={keepReason(props, doc, person)}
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
