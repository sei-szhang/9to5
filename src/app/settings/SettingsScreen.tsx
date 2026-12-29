import { useEffect, useState } from "preact/hooks";
import type { JSX } from "preact";
import {
  defaultSettings,
  parseSettings,
  STYLE_IDS,
  STYLE_NAMES,
  GAME_SPEEDS,
  GAME_SPEED_FACTORS,
  type GameSpeed,
  type LlmHealth,
  type Settings,
  type StyleId,
} from "../../core";
import {
  Button,
  HoldButton,
  Field,
  NumberInput,
  RangeInput,
  Section,
  SecretInput,
  Segmented,
  StatusPill,
  Switch,
  Tabs,
  TextInput,
  type TabSpec,
} from "../../ui";
import { clearPageData } from "../../platform";
import type { AppServices } from "../composition-root";
import {
  DATA_LABELS,
  describeData,
  disconnectUserFolder,
  resetData,
  resetEverything,
  userFolderState,
  type DataCategory,
  type DataEntry,
} from "../worlds";
import { ModelField } from "./ModelField";
import { UiSection } from "./UiSection";

/** Props for {@link SettingsScreen}. */
export interface SettingsScreenProps {
  readonly services: AppServices;
}

/** The tabs in the order shown, in the main menu and in game; each place has only some of them. */
const TAB_ORDER = ["saves", "controls", "graphics", "ui", "audio", "llm", "game", "log", "data"];

/** `tabs` in {@link TAB_ORDER}. */
export function orderTabs(tabs: readonly TabSpec[]): readonly TabSpec[] {
  return [...tabs].sort((a, b) => TAB_ORDER.indexOf(a.id) - TAB_ORDER.indexOf(b.id));
}

/** The Settings screen of the main menu. */
export function SettingsScreen({ services }: SettingsScreenProps): JSX.Element {
  return <SettingsForm services={services} className="screen screen--narrow" />;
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

/** Shared props of the settings sections. */
interface SectionProps {
  readonly draft: Settings;
  readonly update: (change: (next: Settings) => void) => void;
}

function LlmSection(
  props: SectionProps & { readonly services: AppServices; readonly error: string | undefined },
): JSX.Element {
  const { draft, update, services } = props;
  const endpointError = props.error?.startsWith("llm.endpoint") ? props.error : undefined;
  return (
    <Section
      title="LLM API"
      description="Optional. Used for workstation Chat and in-task hints; the game never depends on it."
    >
      <Switch
        id="llm-enabled"
        label="Enable LLM (off keeps these connection settings)"
        checked={draft.llm.enabled}
        onChange={(v) => {
          update((s) => (s.llm.enabled = v));
        }}
      />
      <Field
        id="llm-endpoint"
        label="Endpoint URL"
        hint="Base URL of an OpenAI-compatible API, e.g. http://host:8080/api for Open WebUI."
        error={endpointError}
      >
        <TextInput
          id="llm-endpoint"
          value={draft.llm.endpoint}
          placeholder="http://"
          describedBy="llm-endpoint-hint"
          invalid={endpointError !== undefined}
          onInput={(v) => {
            update((s) => (s.llm.endpoint = v));
          }}
        />
      </Field>
      <Field
        id="llm-key"
        label="API key"
        hint="Stays on this device and is sent only to your endpoint. Never exported or logged."
      >
        <SecretInput
          id="llm-key"
          value={draft.llm.apiKey}
          describedBy="llm-key-hint"
          onInput={(v) => {
            update((s) => (s.llm.apiKey = v));
          }}
        />
      </Field>
      <Switch
        id="llm-remember-key"
        label="Remember key on this device"
        checked={draft.llm.rememberKey}
        onChange={(v) => {
          update((s) => (s.llm.rememberKey = v));
        }}
      />
      <p class="muted">
        {draft.llm.rememberKey
          ? "Saved unencrypted in this browser. Other web pages or local files opened in it may be able to read it."
          : "Not saved: you type it again after closing or reloading the game."}
      </p>
      <ModelField services={services} draft={draft} update={update} />
      <TimeoutAndTest services={services} draft={draft} update={update} />
    </Section>
  );
}

function TimeoutAndTest(props: SectionProps & { readonly services: AppServices }): JSX.Element {
  const { draft, update, services } = props;
  const [health, setHealth] = useState<LlmHealth | undefined>();
  const [testing, setTesting] = useState(false);
  const test = async (): Promise<void> => {
    setTesting(true);
    setHealth(await services.llmFor(draft.llm).testConnection());
    setTesting(false);
  };
  return (
    <>
      <Field id="llm-timeout" label="Timeout (ms)">
        <NumberInput
          id="llm-timeout"
          value={draft.llm.timeoutMs}
          min={1_000}
          max={300_000}
          step={1_000}
          onChange={(v) => {
            update((s) => (s.llm.timeoutMs = v));
          }}
        />
      </Field>
      <div class="button-row">
        <Button busy={testing} disabled={draft.llm.endpoint === ""} onClick={() => void test()}>
          Test connection
        </Button>
        <HealthLine health={health} model={draft.llm.model} />
      </div>
    </>
  );
}

function HealthLine({
  health,
  model,
}: {
  readonly health: LlmHealth | undefined;
  readonly model: string;
}): JSX.Element | null {
  if (!health) return null;
  if (!health.ok) {
    return (
      <span class="health-line" role="status">
        <StatusPill tone="danger">Not connected</StatusPill> {health.message}
      </span>
    );
  }
  const modelNote =
    health.method === "completion"
      ? "Test completion succeeded."
      : health.modelAvailable
        ? `${health.models.length} models available.`
        : `Connected, but "${model}" is not in the model list.`;
  return (
    <span class="health-line" role="status">
      <StatusPill tone={health.modelAvailable ? "ok" : "warn"}>Connected</StatusPill>{" "}
      {Math.round(health.latencyMs)} ms. {modelNote}
    </span>
  );
}

/** What each quality preset changes (see `renderPixelRatio` and `setQuality`). */
const QUALITY_HINTS: Readonly<Record<Settings["graphics"]["quality"], string>> = {
  low: "Softer 3D picture at reduced resolution, no shadows. Fastest.",
  medium: "Sharp 3D picture, no shadows.",
  high: "Sharpest on high-resolution screens, with shadows. Slowest.",
};

/** The rendering style. Default is each world's own style (SCR-2431). */
function StyleAndRate({ draft, update }: SectionProps): JSX.Element {
  return (
    <>
      <div class="ui-field">
        <span class="ui-field__label">Style</span>
        <Segmented<StyleId | "default">
          name="style"
          legend="Style"
          wrap
          value={draft.graphics.styleChoice ?? "default"}
          options={[
            { value: "default", label: "Default" },
            ...STYLE_IDS.map((id) => ({ value: id, label: STYLE_NAMES[id] })),
          ]}
          onChange={(v) => {
            update((s) => (s.graphics.styleChoice = v === "default" ? undefined : v));
          }}
        />
      </div>
    </>
  );
}

function GraphicsSection({ draft, update }: SectionProps): JSX.Element {
  return (
    <Section title="Display">
      <div class="ui-field">
        <span class="ui-field__label" id="quality-label">
          Graphics quality
        </span>
        <Segmented
          name="quality"
          legend="Graphics quality"
          value={draft.graphics.quality}
          options={[
            { value: "low", label: "Low" },
            { value: "medium", label: "Medium" },
            { value: "high", label: "High" },
          ]}
          onChange={(v) => {
            update((s) => (s.graphics.quality = v));
          }}
        />
        <span class="muted">{QUALITY_HINTS[draft.graphics.quality]}</span>
      </div>
      <div class="ui-field">
        <span class="ui-field__label">Frame rate limit</span>
        <Segmented
          name="fps-cap"
          legend="Frame rate limit"
          value={draft.graphics.fpsCap}
          options={[
            { value: "off", label: "Off" },
            { value: "60", label: "60" },
            { value: "30", label: "30" },
            { value: "auto", label: "Auto" },
          ]}
          onChange={(v) => {
            update((s) => (s.graphics.fpsCap = v));
          }}
        />
      </div>
      <StyleAndRate draft={draft} update={update} />
      <Switch
        id="low-walls"
        label="Low walls: show every wall at knee height"
        checked={draft.graphics.lowWalls}
        onChange={(v) => {
          update((s) => (s.graphics.lowWalls = v));
        }}
      />
      <Field
        id="camera-speed"
        label="Camera rotation speed"
        hint="How fast a drag turns the camera (1 = normal)."
      >
        <RangeInput
          id="camera-speed"
          value={draft.graphics.cameraRotationSpeed}
          min={0.25}
          max={3}
          step={0.05}
          format={(v) => `${v.toFixed(2)}×`}
          describedBy="camera-speed-hint"
          onChange={(v) => {
            update((s) => (s.graphics.cameraRotationSpeed = v));
          }}
        />
      </Field>
      <Switch
        id="perf-stats"
        label="Show performance stats"
        checked={draft.graphics.perfStats}
        onChange={(v) => {
          update((s) => (s.graphics.perfStats = v));
        }}
      />
    </Section>
  );
}

/** "Restore defaults" for the open tab, once the player has confirmed it. */
async function restoreAfterConfirm(
  services: AppServices,
  tabs: readonly TabSpec[],
  tab: string,
  setDraft: (change: (draft: Settings) => Settings) => void,
): Promise<void> {
  const label = tabs.find((t) => t.id === tab)?.label ?? tab;
  if (await confirmRestore(services, label)) setDraft((d) => restoreTab(d, tab));
}

/** Asks before "Restore defaults" replaces what the player set on the open tab. */
function confirmRestore(services: AppServices, tabLabel: string): Promise<boolean> {
  return services.modals.open<boolean>({
    title: "Restore defaults?",
    dismissResult: false,
    render: (close) => (
      <>
        <p>
          The {tabLabel.toLowerCase()} settings go back to their defaults. Nothing is stored until
          you press Save settings.
        </p>
        <div class="button-row">
          <Button
            onClick={() => {
              close(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              close(true);
            }}
          >
            Restore
          </Button>
        </div>
      </>
    ),
  });
}

/** Restores the defaults of the settings the tab shows; the change stays a draft until saved. */
export function restoreTab(draft: Settings, tab: string): Settings {
  const defaults = defaultSettings();
  const next = structuredClone(draft);
  if (tab === "llm") next.llm = defaults.llm;
  else if (tab === "graphics") next.graphics = defaults.graphics;
  else if (tab === "ui") next.ui = defaults.ui;
  else if (tab === "audio") next.audio = defaults.audio;
  else if (tab === "game") next.game = defaults.game;
  return next;
}

const VOLUMES = [
  ["music", "Music"],
  ["effects", "Sound effects"],
  ["voices", "NPC voices"],
] as const;

function AudioSection({ draft, update }: SectionProps): JSX.Element {
  return (
    <Section
      title="Audio"
      description="Menu music, and the sounds of worlds that have audio files."
    >
      <Switch
        id="mute"
        label="Mute all sound"
        checked={draft.audio.muted}
        onChange={(v) => {
          update((s) => (s.audio.muted = v));
        }}
      />
      {VOLUMES.map(([key, label]) => (
        <Field key={key} id={`volume-${key}`} label={`${label} volume`}>
          <RangeInput
            id={`volume-${key}`}
            value={draft.audio[key]}
            min={0}
            max={1}
            step={0.05}
            disabled={draft.audio.muted}
            format={(v) => `${String(Math.round(v * 100))}%`}
            onChange={(v) => {
              update((s) => (s.audio[key] = v));
            }}
          />
        </Field>
      ))}
    </Section>
  );
}

const SPEED_LABELS: Readonly<Record<GameSpeed, string>> = {
  "very-slow": "Very slow",
  slow: "Slow",
  normal: "Normal",
  fast: "Fast",
  "very-fast": "Very fast",
};

function GameSection({ draft, update }: SectionProps): JSX.Element {
  return (
    <Section title="Gameplay" description="Applies as soon as you save, also during a run.">
      <Field
        id="game-speed"
        label="Game speed"
        hint="How fast the clock runs and everyone moves. Normal is 6 real minutes per workday."
      >
        <RangeInput
          id="game-speed"
          value={GAME_SPEEDS.indexOf(draft.game.speed)}
          min={0}
          max={GAME_SPEEDS.length - 1}
          step={1}
          format={() => {
            const speed = draft.game.speed;
            const percent = Math.round((GAME_SPEED_FACTORS[speed] - 1) * 100);
            const change =
              percent === 0 ? "" : ` (${percent > 0 ? "+" : "−"}${String(Math.abs(percent))}%)`;
            return `${SPEED_LABELS[speed]}${change}`;
          }}
          describedBy="game-speed-hint"
          onChange={(i) => {
            update((s) => (s.game.speed = GAME_SPEEDS[i] ?? "normal"));
          }}
        />
      </Field>
      <div class="ui-field">
        <span class="ui-field__label">Interaction text speed</span>
        <Segmented
          name="text-speed"
          legend="Interaction text speed"
          value={draft.game.textSpeed}
          options={[
            { value: "slow", label: "Slow" },
            { value: "normal", label: "Normal" },
            { value: "fast", label: "Fast" },
            { value: "instant", label: "Instant" },
          ]}
          onChange={(v) => {
            update((s) => (s.game.textSpeed = v));
          }}
        />
      </div>
      <Switch
        id="show-help"
        label="Show in-game help"
        checked={draft.game.inGameHelp}
        onChange={(v) => {
          update((s) => (s.game.inGameHelp = v));
        }}
      />
      {typeof navigator.vibrate === "function" ? (
        <Switch
          id="vibrate"
          label="Vibrate on rewards"
          checked={draft.game.vibrate}
          onChange={(v) => {
            update((s) => (s.game.vibrate = v));
          }}
        />
      ) : null}
    </Section>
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

/** Loads the game again from the welcome screen, as on its first run. */
function restartGame(): void {
  history.replaceState(null, "", location.pathname + location.search);
  location.reload();
}

/**
 * Settings → Data (round-3b 19): what this browser has cached for 9to5, with a reset per category
 * or for all of it. Files on disk are never touched.
 */
function DataSection({ services }: { readonly services: AppServices }): JSX.Element {
  const [entries, setEntries] = useState<readonly DataEntry[]>([]);
  const [version, setVersion] = useState(0);
  const folder = userFolderState.value;
  const changed =
    JSON.stringify(services.settings.settings.value) !== JSON.stringify(defaultSettings());
  const folderName = folder.kind === "browser" ? undefined : folder.name;
  useEffect(() => {
    let live = true;
    void describeData(services.storage, { settingsChanged: changed, folderName }).then((e) => {
      if (live) setEntries(e);
    });
    return () => {
      live = false;
    };
  }, [version, changed, folderName]);
  const reset = async (cats: readonly DataCategory[]): Promise<void> => {
    try {
      await resetData(services.storage, cats, {
        resetSettings: () => services.settings.save(defaultSettings()),
        forgetFolder: disconnectUserFolder,
      });
      services.status.notify("success", "Data reset.");
    } catch (e) {
      services.status.notify("error", `Data was not reset: ${String(e)}`);
    }
    setVersion((v) => v + 1);
  };
  const resetAll = async (): Promise<void> => {
    try {
      await resetEverything(services.storage, {
        forgetFolder: disconnectUserFolder,
        clearPage: clearPageData,
      });
      restartGame();
    } catch (e) {
      services.status.notify("error", `Data was not reset: ${String(e)}`);
      setVersion((v) => v + 1);
    }
  };
  return (
    <Section
      title="Data"
      description="What 9to5 keeps in this browser. Worlds saved to disk are not touched; the World Inspector manages those."
    >
      <DataTable entries={entries} onReset={(c) => void reset([c])} />
      <div class="button-row">
        <HoldButton class="ui-button ui-button--danger" onHold={() => void resetAll()}>
          Reset everything
        </HoldButton>
      </div>
    </Section>
  );
}

/** The categories of cached data with a Reset button each. */
function DataTable(props: {
  readonly entries: readonly DataEntry[];
  readonly onReset: (category: DataCategory) => void;
}): JSX.Element {
  const { entries } = props;
  return (
    <table class="data-table" aria-label="Cached data">
      <tbody>
        {entries.map((e) => (
          <tr key={e.id}>
            <th scope="row">
              {DATA_LABELS[e.id].label}
              <span class="muted"> {DATA_LABELS[e.id].what}</span>
            </th>
            <td>{e.summary}</td>
            <td>
              <HoldButton
                class="ui-button ui-button--secondary"
                why={e.count === 0 && "Nothing is stored."}
                onHold={() => {
                  props.onReset(e.id);
                }}
              >
                Reset
              </HoldButton>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
