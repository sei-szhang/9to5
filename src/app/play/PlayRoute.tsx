import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { isLlmConfigured, type BuildingSpec, type LlmPort } from "../../core";
import { LoadingScreen, PlayScreen, type ChatPort, type PlayGraphics } from "../../game";
import type { AppServices } from "../composition-root";
import { hrefFor, playModeOf, playStartOf } from "../router";
import { loadPlayable } from "./building-catalog";
import { buildLabel } from "../build-info";
import { SettingsForm } from "../settings/SettingsScreen";

type LoadState =
  | { readonly t: "loading" }
  | { readonly t: "ready"; readonly spec: BuildingSpec }
  | { readonly t: "failed"; readonly message: string };

/** Loads a building by id and starts Play mode (FR-APP-02). */
export function PlayRoute(props: {
  readonly services: AppServices;
  readonly buildingId: string;
}): JSX.Element {
  const { services, buildingId } = props;
  const [state, setState] = useState<LoadState>({ t: "loading" });
  const [seed] = useState(() => services.settings.settings.value.game.seed ?? randomSeed());
  useEffect(() => {
    setState({ t: "loading" });
    loadPlayable(services.storage, buildingId).then(
      (spec) => {
        services.logger.info("play", `Playing ${spec.id} with seed ${String(seed)}.`);
        setState({ t: "ready", spec });
      },
      (error: unknown) => {
        setState({ t: "failed", message: error instanceof Error ? error.message : String(error) });
      },
    );
  }, [buildingId]);

  if (state.t === "loading")
    return (
      <LoadingScreen name="9to5" loading={{ fraction: 0.05, label: "Loading the building…" }} />
    );
  if (state.t === "failed") {
    return (
      <div class="screen screen--narrow empty-state">
        <h2>This building could not be opened</h2>
        <p>{state.message}</p>
        <a class="ui-button ui-button--primary" href={hrefFor("play")}>
          Back to the building list
        </a>
      </div>
    );
  }
  const settings = services.settings.settings.value;
  return (
    <PlayScreen
      spec={state.spec}
      graphics={settings.graphics satisfies PlayGraphics}
      seed={seed}
      start={playStartOf(location.hash) ?? "random"}
      dayLengthMinutes={
        playModeOf(location.hash) === "free" ? undefined : settings.game.dayLengthMinutes
      }
      chat={chatPort(services.llm, isLlmConfigured(settings))}
      settingsPanel={<SettingsForm services={services} inRun className="play-settings" />}
      version={buildLabel()}
      onQuit={() => {
        location.hash = hrefFor("play");
      }}
      onNotice={(text) => {
        services.status.notify("info", text);
      }}
    />
  );
}

/** A fresh seed when the settings do not fix one (doc 08 §1). */
function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

/** The AI Chat app's view of the LLM endpoint (issue #40). */
function chatPort(llm: LlmPort, available: boolean): ChatPort {
  return {
    available,
    send: async (messages, signal) => (await llm.complete({ messages }, signal)).text,
  };
}
