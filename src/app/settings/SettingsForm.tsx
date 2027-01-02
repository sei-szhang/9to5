import { useEffect, useState } from "preact/hooks";
import type { JSX } from "preact";
import { parseSettings, type Settings } from "../../core";
import { Button, StatusPill, Tabs, type TabSpec } from "../../ui";
import type { AppServices } from "../composition-root";
import { UiSection } from "./UiSection";
import type { SectionProps } from "./section-props";
import { GraphicsSection } from "./GraphicsSection";
import { GameSection } from "./GameSection";
import { LlmSection } from "./LlmSection";
import { AudioSection } from "./AudioSection";
import { DataSection } from "./DataSection";
import { restoreAfterConfirm } from "./restore";

/** The tabs in the order shown, in the main menu and in game; each place has only some of them. */
const TAB_ORDER = ["saves", "controls", "graphics", "ui", "audio", "llm", "game", "log", "data"];

/** `tabs` in {@link TAB_ORDER}. */
export function orderTabs(tabs: readonly TabSpec[]): readonly TabSpec[] {
  return [...tabs].sort((a, b) => TAB_ORDER.indexOf(a.id) - TAB_ORDER.indexOf(b.id));
}

/** The tabs that edit the draft. */
function sectionTabs({
  services,
  draft,
  update,
  error,
  inRun,
}: SectionProps & {
  readonly services: AppServices;
  readonly error: string | undefined;
  readonly inRun: boolean;
}): TabSpec[] {
  const ui = {
    id: "ui",
    label: "UI",
    content: <UiSection services={services} draft={draft} update={update} />,
  };
  const graphics = {
    id: "graphics",
    label: "Display",
    content: <GraphicsSection draft={draft} update={update} />,
  };
  const game = {
    id: "game",
    label: "Game",
    content: <GameSection draft={draft} update={update} />,
  };
  return [
    // The interface scale is best judged over the game, so the main menu's Settings leave it out.
    ...(inRun ? [ui] : []),
    graphics,
    game,
    {
      id: "llm",
      label: "LLM API",
      flagged: error !== undefined,
      content: <LlmSection services={services} draft={draft} update={update} error={error} />,
    },
    { id: "audio", label: "Audio", content: <AudioSection draft={draft} update={update} /> },
  ];
}

/**
 * Edits a draft of the settings; nothing is stored until "Save settings" (FR-PLT-01), though the
 * running game previews the draft's display settings. Used by the Settings screen and the in-game
 * dialog (human feedback): during a run (`inRun`) the Data tab is left out.
 */
export function SettingsForm(props: {
  readonly services: AppServices;
  readonly inRun?: boolean;
  readonly className?: string;
  /** The tab to open on; the first when unset. */
  readonly startTab?: string | undefined;
  /** More tabs (the in-game dialog adds Saves, Controls and Log). They have no Save buttons. */
  readonly extraTabs?: readonly TabSpec[];
}): JSX.Element {
  const { services } = props;
  const inRun = props.inRun ?? false;
  const saved = services.settings.settings.value;
  const [draft, setDraft] = useState<Settings>(() => structuredClone(saved));
  const [saving, setSaving] = useState(false);
  const validation = parseSettings(draft);
  const error = validation.ok ? undefined : validation.error.message;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useFollowPlayer(saved, setDraft);
  usePreview(services, draft, dirty);
  const update = (change: (next: Settings) => void): void => {
    const next = structuredClone(draft);
    change(next);
    setDraft(next);
  };
  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      await services.settings.save(draft);
      services.status.notify("success", "Settings saved.");
    } catch (e) {
      services.status.notify("error", `Settings were not saved: ${String(e)}`);
    } finally {
      setSaving(false);
    }
  };
  const extra = props.extraTabs ?? [];
  const data = { id: "data", label: "Data", content: <DataSection services={services} /> };
  const tabs = orderTabs([
    ...sectionTabs({ services, draft, update, error, inRun }),
    ...(inRun ? [] : [data]),
    ...extra,
  ]);
  const [tab, setTab] = useState(() => props.startTab ?? tabs[0]?.id ?? "graphics");
  const onSettingsTab =
    tab === "graphics" || tab === "ui" || tab === "audio" || tab === "llm" || tab === "game";
  return (
    <form
      class={props.className ?? ""}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Tabs label="Settings" tabs={tabs} selected={tab} onSelect={setTab} />
      <FormActions
        hidden={!onSettingsTab}
        saving={saving}
        saveable={dirty && validation.ok}
        dirty={dirty}
        volatile={services.storageVolatile}
        onDiscard={() => {
          setDraft(structuredClone(saved));
        }}
        onRestore={() => {
          void restoreAfterConfirm(services, tabs, tab, setDraft);
        }}
      />
    </form>
  );
}

/**
 * The music player saves its own toggles while Settings is open (SCR-910): the draft takes them,
 * so a later Save does not put the old ones back.
 */
function useFollowPlayer(saved: Settings, setDraft: (change: (d: Settings) => Settings) => void) {
  const { muted, menu } = saved.audio;
  useEffect(() => {
    setDraft((d) => ({ ...d, audio: { ...d.audio, muted, menu } }));
  }, [muted, menu.muted, menu.repeat, menu.shuffle]);
}

/** Previews an unsaved draft in the running game; closing without saving goes back. */
function usePreview(services: AppServices, draft: Settings, dirty: boolean): void {
  useEffect(() => {
    services.settings.preview(dirty ? draft : undefined);
  }, [draft, dirty]);
  useEffect(
    () => () => {
      services.settings.preview(undefined);
    },
    [],
  );
}

function FormActions(props: {
  readonly hidden: boolean;
  readonly saving: boolean;
  readonly saveable: boolean;
  readonly dirty: boolean;
  readonly volatile: boolean;
  readonly onDiscard: () => void;
  readonly onRestore: () => void;
}): JSX.Element {
  return (
    <div class="form-actions" hidden={props.hidden}>
      <Button
        type="submit"
        variant="primary"
        busy={props.saving}
        why={
          !props.saveable && (props.dirty ? "Fix the marked fields first." : "No changes to save.")
        }
      >
        Save settings
      </Button>
      <Button why={!props.dirty && "No changes to discard."} onClick={props.onDiscard}>
        Discard changes
      </Button>
      <Button onClick={props.onRestore}>Restore defaults</Button>
      {props.volatile ? (
        <StatusPill tone="warn">Browser storage unavailable: settings last until reload</StatusPill>
      ) : null}
    </div>
  );
}
