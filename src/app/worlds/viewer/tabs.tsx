import { type JSX } from "preact";
import { type Previewer } from "../previewers";
import { type Section } from "./types";
import { off } from "../../../ui";

/** The Setup and Library switch in the header. */
export function ScopeButtons(props: {
  readonly label: string;
  readonly dirty: number;
  readonly onSave: () => void;
  readonly onDiscard: () => void;
}): JSX.Element {
  return (
    <span class="scn-actions">
      <button
        type="button"
        class="ui-button ui-button--primary"
        {...off(props.dirty === 0 && "No changes to save.")}
        onClick={props.onSave}
      >
        Save
      </button>
      <button
        type="button"
        class="ui-button"
        {...off(props.dirty === 0 && "No changes to discard.")}
        onClick={props.onDiscard}
      >
        Discard changes
      </button>
    </span>
  );
}

/** What a marked tab says on hover, and to a screen reader as its description. */
function previewHint(previewers: readonly Previewer[] | undefined): string | undefined {
  return previewers?.length
    ? `Has a previewer: ${previewers.map((p) => p.label).join(", ")}`
    : undefined;
}

/** An eye beside a tab's name. */
function PreviewerIcon() {
  return (
    <svg class="scn-previews" viewBox="0 0 16 10" aria-hidden="true">
      <path d="M1 5c2-3 4.3-4 7-4s5 1 7 4c-2 3-4.3 4-7 4S3 8 1 5z" />
      <circle cx="8" cy="5" r="1.8" />
    </svg>
  );
}

/** A row of tabs. */
export function Tabs<T extends string>(props: {
  readonly items: readonly {
    readonly id: T;
    readonly label: string;
    /** Colors a section's tab. */
    readonly section?: Section | undefined;
    readonly dirty: boolean;
    readonly missing?: boolean;
    readonly disabled?: boolean;
    readonly hint?: string | undefined;
    /** Marks a tab whose element has more than text to show. */
    readonly previewer?: readonly Previewer[] | undefined;
  }[];
  readonly active: T;
  readonly onPick: (id: T) => void;
  readonly nested?: boolean;
}): JSX.Element {
  return (
    <div class={`fp-tabs${props.nested ? " fp-tabs--nested" : ""}`} role="tablist">
      {props.items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={props.active === t.id}
          title={t.hint ?? previewHint(t.previewer)}
          {...off(t.disabled === true && (t.hint ?? "Not available now."))}
          class={`fp-tab${props.active === t.id ? " fp-tab--active" : ""}${t.missing ? " fp-tab--missing" : ""}${t.section ? ` scn-section--${t.section}` : ""}`}
          onClick={() => {
            props.onPick(t.id);
          }}
        >
          {t.label}
          {t.dirty ? " *" : ""}
          {t.missing ? " –" : ""}
          {t.previewer?.length ? <PreviewerIcon /> : null}
        </button>
      ))}
    </div>
  );
}
