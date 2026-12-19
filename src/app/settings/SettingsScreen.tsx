import { useState } from "preact/hooks";
import type { JSX } from "preact";
import { parseSettings, type LlmHealth, type Settings } from "../../core";
import {
  Button,
  Field,
  NumberInput,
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

/** Settings tabs, in display order. */
const TAB_IDS = ["llm", "graphics", "week"] as const;
type TabId = (typeof TAB_IDS)[number];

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
}): JSX.Element {
  const { services } = props;
  const inRun = props.inRun ?? false;
  const saved = services.settings.settings.value;
  const [draft, setDraft] = useState<Settings>(() => structuredClone(saved));
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<TabId>("llm");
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
  return (
    <form
      class={props.className ?? ""}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Tabs
        label="Settings"
        selected={tab}
        onSelect={(id) => {
          setTab(TAB_IDS.find((t) => t === id) ?? "llm");
        }}
        tabs={settingsTabs({ services, draft, update, error, inRun })}
      />
      <div class="form-actions">
        <Button type="submit" variant="primary" busy={saving} disabled={!dirty || !validation.ok}>
          Save settings
        </Button>
        <Button
          disabled={!dirty}
          onClick={() => {
            setDraft(structuredClone(saved));
          }}
        >
          Discard changes
        </Button>
        {services.storageVolatile ? (
          <StatusPill tone="warn">
            Browser storage unavailable: settings last until reload
          </StatusPill>
        ) : null}
      </div>
    </form>
  );
}

/** The settings tabs; `flagged` marks a tab whose fields fail validation (D-032). */
function settingsTabs(
  props: SectionProps & {
    readonly services: AppServices;
    readonly error: string | undefined;
    readonly inRun: boolean;
  },
): TabSpec[] {
  const { services, draft, update, error, inRun } = props;
  const failsAt = (...prefixes: string[]): boolean =>
    prefixes.some((p) => error?.startsWith(p) ?? false);
  return [
    {
      id: "llm",
      label: "Language model",
      flagged: failsAt("llm."),
      content: <LlmSection services={services} draft={draft} update={update} error={error} />,
    },
    {
      id: "graphics",
      label: "Graphics and display",
      flagged: failsAt("graphics.", "ui."),
      content: <GraphicsSection draft={draft} update={update} />,
    },
    {
      id: "week",
      label: "Work week",
      flagged: failsAt("game."),
      content: <WorkWeekSection draft={draft} update={update} inRun={inRun} />,
    },
  ];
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
        <NumberInput
          id="camera-speed"
          value={draft.graphics.cameraRotationSpeed}
          min={0.25}
          max={3}
          step={0.25}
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
      <Switch
        id="minimap"
        label="Show the minimap"
        checked={draft.graphics.minimap}
        onChange={(v) => {
          update((s) => (s.graphics.minimap = v));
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

function WorkWeekSection({
  draft,
  update,
  inRun,
}: SectionProps & { readonly inRun: boolean }): JSX.Element {
  return (
    <Section
      title="Work week"
      description={
        inRun ? "Day length applies when the next run starts." : "Applies when a run starts."
      }
    >
      <Field
        id="day-length"
        label="Day length (real minutes)"
        hint="6 minutes makes a 30-minute week."
      >
        <NumberInput
          id="day-length"
          value={draft.game.dayLengthMinutes}
          min={1}
          max={60}
          disabled={inRun}
          describedBy="day-length-hint"
          onChange={(v) => {
            update((s) => (s.game.dayLengthMinutes = v));
          }}
        />
      </Field>
    </Section>
  );
}
