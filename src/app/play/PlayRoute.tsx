import { dayLengthFor } from "./day-length";
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { isLlmConfigured, type BuildingSpec, type LlmPort } from "../../core";
import {
  LoadingScreen,
  PlayScreen,
  sessionScene,
  type ChatPort,
  type PlayGraphics,
  type SessionScene,
} from "../../game";
import { formatScenarioProblem, type Scenario } from "../../workweek";
import { demoAssets, loadDemoScenario, WORKWEEK_DEMO_ID } from "./workweek-bundle";
import type { AppServices } from "../composition-root";
import { hrefFor, playModeOf, playStartOf } from "../router";
import { loadPlayable } from "./building-catalog";
import { buildLabel } from "../build-info";
import { SettingsForm } from "../settings/SettingsScreen";

type LoadState =
  | { readonly t: "loading" }
  | {
      readonly t: "ready";
      readonly spec: BuildingSpec;
      readonly scenario?: Scenario;
      readonly scene?: SessionScene;
    }
  | { readonly t: "failed"; readonly message: string };

/** Loads the bundled Work Week Demo: the scenario and its session scene (WW1.1-01). */
function loadDemo(seed: number): LoadState {
  const assets = demoAssets();
  const load = loadDemoScenario(assets);
  const scenario = load.scenario;
  const buffers = new Map([...assets].map(([k, v]) => [k, v.slice().buffer] as const));
  const scene = scenario ? sessionScene(scenario, seed, buffers) : undefined;
  if (!scenario || !scene) {
    return {
      t: "failed",
      message: `The Work Week Demo has problems: ${load.problems.map(formatScenarioProblem).join(" ")}`,
    };
  }
  return { t: "ready", spec: scenario.world.spec, scenario, scene };
}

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
    if (buildingId === WORKWEEK_DEMO_ID) {
      setState(loadDemo(seed));
      return;
    }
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
      scene={state.scene}
      scenario={state.scenario}
      dayLengthMinutes={dayLengthFor(
        state.scenario,
        settings.game.dayLengthMinutes,
        !state.scenario && playModeOf(location.hash) === "free",
      )}
      chat={chatPort(
        services.llm,
        isLlmConfigured(settings),
        settings.llm.endpoint,
        settings.llm.model,
      )}
      settingsPanel={<SettingsForm services={services} inRun className="play-settings" />}
      version={buildLabel()}
      onQuit={() => {
        location.hash = hrefFor("play");
      }}
      onNotify={(kind, text) => {
        services.status.notify(kind, text);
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
function chatPort(llm: LlmPort, available: boolean, endpoint: string, model: string): ChatPort {
  return {
    available,
    endpoint,
    model,
    send: async (messages, signal) => (await llm.complete({ messages }, signal)).text,
  };
}
