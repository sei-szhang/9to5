import { useState } from "preact/hooks";
import type { JSX } from "preact";
import type { LlmHealth } from "../../core";
import {
  Button,
  Field,
  NumberInput,
  Section,
  SecretInput,
  StatusPill,
  Switch,
  TextInput,
} from "../../ui";
import type { AppServices } from "../composition-root";
import { ModelField } from "./ModelField";
import type { SectionProps } from "./section-props";

/** Settings → LLM API. */
export function LlmSection(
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
