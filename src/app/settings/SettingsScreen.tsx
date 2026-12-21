import { useEffect, useState } from "preact/hooks";
import type { JSX } from "preact";
import { defaultSettings, parseSettings, type LlmHealth, type Settings } from "../../core";
import {
  Button,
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
import type { AppServices } from "../composition-root";
import {
  DATA_CATEGORIES,
  DATA_LABELS,
  describeData,
  disconnectUserFolder,
  resetData,
  userFolderState,
  type DataCategory,
  type DataEntry,
} from "../scenarios";

/** Props for {@link SettingsScreen}. */
export interface SettingsScreenProps {
  readonly services: AppServices;
}

/** The Settings screen of the main menu. */
export function SettingsScreen({ services }: SettingsScreenProps): JSX.Element {
  return <SettingsForm services={services} className="screen screen--narrow" />;
}

/**
 * Edits a draft of the settings; nothing is stored until "Save settings" (FR-PLT-01). Used by the
 * Settings screen and the pause menu (human feedback): during a run (`inRun`) settings that only
 * apply when a run starts, such as Day length, are shown but disabled.
 */
export function SettingsForm(props: {
  readonly services: AppServices;
  readonly inRun?: boolean;
  readonly className?: string;
  /** More tabs after the settings tabs (the in-game dialog adds Saves and Controls). They have no Save buttons. */
  readonly extraTabs?: readonly TabSpec[];
}): JSX.Element {
  const { services } = props;
  const inRun = props.inRun ?? false;
  const saved = services.settings.settings.value;
  const [draft, setDraft] = useState<Settings>(() => structuredClone(saved));
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<string>("llm");
  const validation = parseSettings(draft);
  const error = validation.ok ? undefined : validation.error.message;
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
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
  const onSettingsTab = !extra.some((t) => t.id === tab) && tab !== "data";
  const tabs: readonly TabSpec[] = [
    {
      id: "llm",
      label: "Language model",
      flagged: error !== undefined,
      content: <LlmSection services={services} draft={draft} update={update} error={error} />,
    },
    {
      id: "graphics",
      label: "Graphics and display",
      content: <GraphicsSection draft={draft} update={update} />,
    },
    {
      id: "game",
      label: "Game",
      content: <GameSection draft={draft} update={update} inRun={inRun} />,
    },
    { id: "data", label: "Data", content: <DataSection services={services} /> },
    ...extra,
  ];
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
          setDraft(restoreTab(draft, tab));
        }}
      />
    </form>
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
      title="Language model"
      description="Optional. Used for workstation Chat and in-task help; the game never depends on it."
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
      <Field id="llm-model" label="Model">
        <TextInput
          id="llm-model"
          value={draft.llm.model}
          onInput={(v) => {
            update((s) => (s.llm.model = v));
          }}
        />
      </Field>
      <Field
        id="llm-key"
        label="API key"
        hint="Stored only in this browser. Never exported or logged."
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

function GraphicsSection({ draft, update }: SectionProps): JSX.Element {
  return (
    <Section title="Graphics and display">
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
      </div>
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
      <div class="ui-field">
        <span class="ui-field__label">Units</span>
        <Segmented
          name="units"
          legend="Units"
          value={draft.ui.units}
          options={[
            { value: "imperial", label: "Feet and inches" },
            { value: "metric", label: "Meters" },
          ]}
          onChange={(v) => {
            update((s) => (s.ui.units = v));
          }}
        />
      </div>
    </Section>
  );
}

/** Restores the defaults of the settings the tab shows; the change stays a draft until saved. */
export function restoreTab(draft: Settings, tab: string): Settings {
  const defaults = defaultSettings();
  const next = structuredClone(draft);
  if (tab === "llm") next.llm = defaults.llm;
  else if (tab === "graphics") {
    next.graphics = defaults.graphics;
    next.ui = defaults.ui;
  } else if (tab === "game") next.game = defaults.game;
  return next;
}

function GameSection({
  draft,
  update,
  inRun,
}: SectionProps & { readonly inRun: boolean }): JSX.Element {
  return (
    <Section
      title="Gameplay"
      description={
        inRun ? "Work week length applies when the next run starts." : "Applies when a run starts."
      }
    >
      <Field
        id="day-length"
        label="Work week length"
        hint="Real minutes per workday. 6 minutes makes a 30-minute week."
      >
        <RangeInput
          id="day-length"
          value={draft.game.dayLengthMinutes}
          min={1}
          max={60}
          step={1}
          disabled={inRun}
          format={(v) => `${String(v)} min per day (${String(v * 5)} min week)`}
          describedBy="day-length-hint"
          onChange={(v) => {
            update((s) => (s.game.dayLengthMinutes = v));
          }}
        />
      </Field>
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
      <Button type="submit" variant="primary" busy={props.saving} disabled={!props.saveable}>
        Save settings
      </Button>
      <Button disabled={!props.dirty} onClick={props.onDiscard}>
        Discard changes
      </Button>
      <Button onClick={props.onRestore}>Restore defaults</Button>
      {props.volatile ? (
        <StatusPill tone="warn">Browser storage unavailable: settings last until reload</StatusPill>
      ) : null}
    </div>
  );
}

/**
 * Settings → Data (round-3b 19): what this browser has cached for 9to5, with a reset per category
 * or for all of it. Files on disk are never touched.
 */
function DataSection({ services }: { readonly services: AppServices }): JSX.Element {
  const [entries, setEntries] = useState<readonly DataEntry[]>([]);
  const [asking, setAsking] = useState<readonly DataCategory[] | undefined>(undefined);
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
    setAsking(undefined);
    setVersion((v) => v + 1);
  };
  const all = DATA_CATEGORIES.filter((c) => entries.find((e) => e.id === c)?.count);
  return (
    <Section
      title="Data"
      description="What 9to5 keeps in this browser. Scenarios saved to disk are not touched; the Scenario Inspector manages those."
    >
      <DataTable
        entries={entries}
        onReset={(c) => {
          setAsking([c]);
        }}
      />
      <div class="button-row">
        <Button
          variant="danger"
          disabled={all.length === 0}
          onClick={() => {
            setAsking(all);
          }}
        >
          Reset everything
        </Button>
      </div>
      {asking ? (
        <div class="button-row" role="alertdialog" aria-label="Confirm reset">
          <span>
            Reset {asking.map((c) => DATA_LABELS[c].label.toLowerCase()).join(", ")}? This cannot be
            undone.
          </span>
          <Button variant="danger" autoFocus onClick={() => void reset(asking)}>
            Yes, reset
          </Button>
          <Button
            onClick={() => {
              setAsking(undefined);
            }}
          >
            Cancel
          </Button>
        </div>
      ) : null}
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
              <Button
                disabled={e.count === 0}
                onClick={() => {
                  props.onReset(e.id);
                }}
              >
                Reset
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
