import { SHARED_BANKS, gameLabel } from "../../../workweek";
import { type JSX } from "preact";
import { ImageBankPreview, PictureLayoutPreview } from "../ImagesTab";
import { AudioBankPreview } from "../SoundTabs";
import { PUZZLE_BANK, peekGame } from "../formats";
import { PuzzlePreviewTab } from "../PuzzlePreviewTab";
import { useMemo } from "preact/hooks";
import { JsonFile } from "../JsonFile";
import {
  AUDIO_BANK,
  IMAGE_BANK,
  TOP_LABEL,
  type FilesProps,
  type Link,
  type Section,
} from "./types";

/** A game's tab under Minigames when the world has no levels of its own for it (SCR-760). */
export const BUILT_IN_TAB = "minigames:builtin:";

/** The game type of a {@link BUILT_IN_TAB} name, else undefined. */
export const builtInGame = (name: string): string | undefined =>
  name.startsWith(BUILT_IN_TAB) ? name.slice(BUILT_IN_TAB.length) : undefined;

/** The built-in bank of a game as text, for its read-only Edit and Schema tabs. */
export function builtInText(gameType: string | undefined): string | undefined {
  const bank = SHARED_BANKS.find((b) => b.gameType === gameType);
  return bank ? JSON.stringify(bank, null, 2) : undefined;
}

/** The Preview sub-tab of the image bank and of the picture layout (SCR-550). */
function PicturePreview(props: FilesProps & { readonly current: string }): JSX.Element {
  const { current, images } = props;
  if (props.formatOf(current) === IMAGE_BANK) {
    return (
      <ImageBankPreview
        bankPath={current}
        text={props.texts.get(current)}
        assets={images.files}
        unsaved={images.unsaved}
        readOnly={props.readOnly}
        onAdd={images.onAdd}
      />
    );
  }
  const bank = [...props.texts.keys()].find((n) => props.formatOf(n) === IMAGE_BANK);
  return (
    <PictureLayoutPreview
      text={props.texts.get(current)}
      bankText={bank === undefined ? undefined : props.texts.get(bank)}
      bankPath={bank}
      assets={images.files}
    />
  );
}

/** What the audio bank's Preview and Create from AI work on (SCR-820). */
export function soundProps(props: FilesProps & { readonly current: string }) {
  return {
    bankPath: props.current,
    files: props.texts,
    assets: props.images.files,
    readOnly: props.readOnly,
    onAdd: props.images.onAdd,
    onChange: props.onChange,
  };
}

/** The Preview sub-tab: a puzzle to play, the sounds or the pictures (SCR-651, SCR-550, SCR-820). */
export function Preview(
  props: FilesProps & { readonly current: string; readonly text: string | undefined },
): JSX.Element {
  const { current, text } = props;
  if (props.formatOf(current) === AUDIO_BANK) return <AudioBankPreview {...soundProps(props)} />;
  return props.formatOf(current) === PUZZLE_BANK ? (
    <PuzzlePreviewTab key={current} name={current} text={text} texts={props.texts} />
  ) : (
    <PicturePreview {...props} current={current} />
  );
}

/** The Edit sub-tab: the element's JSON, with its own Save and Discard and its dependencies. */
export function EditPane(
  props: FilesProps & {
    readonly current: string;
    readonly text: string | undefined;
    readonly dirty: boolean;
    readonly format: string | undefined;
    /** The game whose built-in levels this shows, read-only. */
    readonly builtIn: string | undefined;
  },
): JSX.Element {
  const { current, text, dirty, format, builtIn } = props;
  const levels = useMemo(
    () =>
      format === PUZZLE_BANK && builtIn === undefined ? builtInText(peekGame(text)) : undefined,
    [current],
  );
  const file = (
    <JsonFile
      name={builtIn === undefined ? current : `Built-in ${gameLabel(builtIn)} levels`}
      text={text}
      readOnly={props.readOnly || builtIn !== undefined}
      dirty={dirty}
      saveLabel={current.split("/").pop() ?? current}
      problem={props.problems.find((p) => p.file === current)?.message}
      format={format}
      onSave={() => {
        props.onSave(current);
      }}
      onDiscard={() => {
        props.onDiscard(current);
      }}
      onChange={(t) => {
        props.onChange(current, t);
      }}
      extra={<GoTo links={props.links(current)} from={props.section} onGo={props.onGo} />}
    />
  );
  if (levels === undefined) return file;
  return (
    <>
      {file}
      <details class="scn-levels">
        <summary>Built-in levels of this game · read-only</summary>
        <textarea
          class="fp-json__text"
          readOnly
          wrap="off"
          aria-label="Built-in levels"
          value={levels}
        />
      </details>
    </>
  );
}

/**
 * "Dependencies:" with a button for each file the current one uses, and "Used by:" with one for
 * each file that uses it. Each opens that file's Edit tab.
 */
function GoTo(props: {
  readonly links: readonly Link[];
  /** The section of the current element: a button that leaves it is marked. */
  readonly from: Section;
  readonly onGo: (name: string) => void;
}): JSX.Element | null {
  const group = (title: string, arrow: string, links: readonly Link[]): JSX.Element | null =>
    links.length === 0 ? null : (
      <span class="scn-actions" role="group" aria-label={title}>
        <span class="muted">
          {title} <span aria-hidden="true">{arrow}</span>
        </span>
        {links.map((l) => (
          <button
            key={l.name}
            type="button"
            class={`ui-button ui-button--small scn-dep scn-section--${l.section}`}
            title={`Open ${l.label} (${TOP_LABEL[l.section]}${l.section === props.from ? "" : ", another section"})`}
            onClick={() => {
              props.onGo(l.name);
            }}
          >
            {l.label}
            {l.section === props.from ? null : <span aria-hidden="true"> ↗</span>}
          </button>
        ))}
      </span>
    );
  return (
    <>
      {group(
        "Dependencies",
        "→",
        props.links.filter((l) => !l.back),
      )}
      {group(
        "Used by",
        "←",
        props.links.filter((l) => l.back),
      )}
    </>
  );
}
