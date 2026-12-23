import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Avatar } from "../../../game";
import { FileActions } from "../JsonFile";
import { AvatarPreview } from "./AvatarPreview";
import { parsePeopleDoc, withSound, type PeopleDoc, type PersonEntry } from "./people-doc";
import { VoiceFields, type VoiceSources } from "./VoiceFields";

/** What the viewer needs of the scenario's draft. */
export interface PeopleViewerProps extends VoiceSources {
  readonly file: string;
  readonly readOnly: boolean;
  readonly dirtyIn: (names: readonly string[]) => string[];
  readonly onChange: (name: string, text: string) => void;
  readonly onSaveMany: (names: readonly string[]) => void;
  readonly onDiscardMany: (names: readonly string[]) => void;
}

/** Who a person is, beside their figure. */
function About({ doc, person }: { readonly doc: PeopleDoc; readonly person: PersonEntry }) {
  const type = doc.personalities?.find((p) => p.id === person.personalityId)?.label;
  return (
    <>
      <h4>{person.name}</h4>
      <p class="muted">{[person.title, type].filter(Boolean).join(" · ")}</p>
      {person.manner ? <p>{person.manner}</p> : null}
    </>
  );
}

/**
 * The Visualize tab of the People bank (SCR-1241): each coworker turning in 3D, with who they are
 * and how they sound. Gender and voice can be changed; the rest is edited in Edit.
 */
export function PeopleViewer(props: PeopleViewerProps): JSX.Element {
  const [picked, setPicked] = useState(0);
  const doc = parsePeopleDoc(props.texts.get(props.file));
  const index = Math.min(picked, (doc?.people.length ?? 0) - 1);
  const person = doc?.people[index];
  if (!doc || !person) return <p>Fix the file in Edit to see the people.</p>;
  const dirty = props.dirtyIn([props.file]);
  return (
    <div class="scn-pane">
      {props.readOnly ? null : (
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
        </div>
      )}
      <div class="vis-choices" role="group" aria-label="People">
        {doc.people.map((p, i) => (
          <button
            key={i}
            type="button"
            class={`ui-button vis-person${i === index ? " vis-choice--on" : ""}`}
            aria-pressed={i === index}
            onClick={() => {
              setPicked(i);
            }}
          >
            <Avatar look={p.person} size={28} label="" />
            {p.name ?? p.id}
          </button>
        ))}
      </div>
      <div class="vis-editor">
        <div class="vis-view">
          <AvatarPreview look={person.person} label={`${person.name ?? "Person"}, turning`} />
          <div class="vis-view__portrait">
            <Avatar look={person.person} size={56} label="Portrait" />
            <span class="muted">Portrait in the game. Drag the figure to turn it.</span>
          </div>
        </div>
        <div class="vis-form">
          <About doc={doc} person={person} />
          <VoiceFields
            key={index}
            sources={props}
            person={person.person ?? {}}
            {...(person.id === undefined ? {} : { personId: person.id })}
            disabled={props.readOnly}
            onChange={(sound) => {
              props.onChange(props.file, withSound(doc, index, sound));
            }}
          />
        </div>
      </div>
    </div>
  );
}
