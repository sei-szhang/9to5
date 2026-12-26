import { useState } from "preact/hooks";
import type { JSX } from "preact";
import type { Settings } from "../../core";
import { Button, Field, TextInput } from "../../ui";
import type { AppServices } from "../composition-root";

function GetModels(props: {
  readonly busy: boolean;
  readonly endpoint: string;
  readonly onClick: () => void;
}): JSX.Element {
  return (
    <Button
      busy={props.busy}
      why={props.endpoint === "" && "Enter the endpoint first."}
      onClick={props.onClick}
    >
      Get models
    </Button>
  );
}

/** The dropdown entry that swaps the dropdown for a text box. */
const TYPE_A_NAME = "\u0000type";

/** Props for {@link ModelField}. */
export interface ModelFieldProps {
  readonly services: AppServices;
  readonly draft: Settings;
  readonly update: (change: (next: Settings) => void) => void;
}

/** What "Get models" last returned, and for which connection. */
interface Fetched {
  readonly connection: string;
  readonly models: readonly string[];
  readonly problem?: string;
}

/**
 * The model setting: a dropdown filled by "Get models". Not every endpoint can list its models, so a
 * failed or empty list switches to a text box, and the dropdown always offers to type a name.
 */
export function ModelField({ services, draft, update }: ModelFieldProps): JSX.Element {
  const [fetched, setFetched] = useState<Fetched | undefined>();
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const connection = `${draft.llm.endpoint}\n${draft.llm.apiKey}`;
  // A list from another endpoint or key is stale.
  const current = fetched?.connection === connection ? fetched : undefined;
  const model = draft.llm.model;
  const options = modelOptions(current?.models ?? [], model);
  const getModels = async (): Promise<void> => {
    setBusy(true);
    let next: Fetched;
    try {
      const models = await services.llmFor(draft.llm).listModels();
      next = {
        connection,
        models,
        ...(models.length === 0 ? { problem: "The endpoint listed no models." } : {}),
      };
    } catch (e) {
      next = { connection, models: [], problem: e instanceof Error ? e.message : String(e) };
    }
    setFetched(next);
    setTyping(next.problem !== undefined);
    setBusy(false);
  };
  const set = (value: string): void => {
    update((s) => (s.llm.model = value));
  };
  return (
    <>
      <Field id="llm-model" label="Model">
        {typing ? (
          <TextInput id="llm-model" value={model} onInput={set} />
        ) : (
          <select
            id="llm-model"
            class="ui-select"
            value={model}
            onChange={(e) => {
              const value = e.currentTarget.value;
              if (value === TYPE_A_NAME) setTyping(true);
              else set(value);
            }}
          >
            <option value="">Choose a model</option>
            {options.map((m) => (
              <option key={m} value={m} selected={m === model}>
                {m}
              </option>
            ))}
            <option value={TYPE_A_NAME}>Type a name…</option>
          </select>
        )}
      </Field>
      <div class="button-row">
        <GetModels busy={busy} endpoint={draft.llm.endpoint} onClick={() => void getModels()} />
        {typing ? (
          <Button
            variant="ghost"
            onClick={() => {
              setTyping(false);
            }}
          >
            Choose from list
          </Button>
        ) : null}
        <span class="health-line" role="status">
          {current === undefined
            ? ""
            : current.problem === undefined
              ? `${String(current.models.length)} models found.`
              : `${current.problem} Type the model name instead.`}
        </span>
      </div>
    </>
  );
}

/** The fetched models, plus the chosen one when the list does not have it. */
export function modelOptions(models: readonly string[], chosen: string): readonly string[] {
  return chosen === "" || models.includes(chosen) ? models : [chosen, ...models];
}
