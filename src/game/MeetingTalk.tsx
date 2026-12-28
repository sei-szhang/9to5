import type { ComponentChildren, JSX } from "preact";
import { swatchBackground, type MeetingView, type WorkWeekRun } from "../workweek";
import { Character } from "./Character";
import { Dock } from "./dock/Dock";
import "./meeting.css";

/**
 * People talking before a meeting's task (SCR-2460): the speaker in the interaction panel, as in
 * any chat, with Continue as the only choice. Above it a small window shows the world's meeting
 * picture and holds Abandon.
 */
export function MeetingTalk(props: {
  readonly run: WorkWeekRun;
  readonly title: string;
  readonly picture: string | undefined;
  readonly line: NonNullable<MeetingView["talk"]>;
  /** A pop-up is asking over the panel: Continue waits. */
  readonly held: boolean;
  readonly abandon: ComponentChildren;
  readonly onContinue: () => void;
}): JSX.Element {
  const { line } = props;
  const face = line.npcId === undefined ? undefined : props.run.face(line.npcId);
  const name = face?.name ?? line.speaker;
  return (
    <>
      <div class="meeting-scene" role="group" aria-label={props.title} data-testid="meeting-scene">
        <div class="computer__bar">
          <span>{props.title}</span>
          <span class="computer__bar-actions">{props.abandon}</span>
        </div>
        {props.picture === undefined ? null : (
          <div class="meeting-scene__frame">
            {/* The same picture, blurred, fills what a tall or wide window leaves over. */}
            <img class="meeting-scene__fill" src={props.picture} alt="" />
            <img class="meeting-scene__picture" src={props.picture} alt="" />
          </div>
        )}
      </div>
      <Dock
        label={`Meeting: ${name}`}
        stay
        onClose={() => undefined}
        testId="meeting-speaker"
        picture={<Character look={face?.look} size={92} label={`Portrait of ${name}`} />}
        name={name}
        role={
          face ? (
            <>
              <span
                class="ww-person__swatch"
                style={{ background: swatchBackground(face.personality) }}
              />
              <span>{face.title}</span>
              <span>· {face.personality.label}</span>
            </>
          ) : null
        }
        line={`“${line.text}”`}
        options={[
          {
            label: "Continue",
            testId: "meeting-continue",
            off: props.held ? "Answer the question first" : undefined,
            onPick: props.onContinue,
          },
        ]}
      />
    </>
  );
}
