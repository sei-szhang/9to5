import { dayLengthFor } from "./day-length";
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { isLlmConfigured, type BuildingSpec, type LlmPort, type Logger } from "../../core";
import {
  LoadingScreen,
  PlayScreen,
  sessionScene,
  type ChatPort,
  type PlayGraphics,
  type PlayProgress,
  type RunSave,
  weekdayName,
  type SessionScene,
} from "../../game";
import type { Scenario } from "../../workweek";
import {
  folderById,
  loadBrowserFolders,
  openFolder,
  checkpointSave,
  loadProgress,
  applyDayEnd,
  clearCheckpoint,
  restoreUserFolder,
  markPlayed,
  updateProgress,
  type OpenedFolder,
} from "../scenarios";
import type { AppServices } from "../composition-root";
import { hrefFor, playStartOf, playVariantOf } from "../router";
import { loadPlayable } from "./building-catalog";
import type { TabSpec } from "../../ui";
import { SettingsForm } from "../settings/SettingsScreen";

type LoadState =
  | { readonly t: "loading" }
  | {
      readonly t: "ready";
      readonly spec: BuildingSpec;
      readonly scenario?: Scenario;
      readonly scene?: SessionScene;
      readonly progress?: PlayProgress;
      /** The seed the scene was built with (a continued checkpoint's, else the run's). */
      readonly seed?: number;
    }
  /** A morning checkpoint of this variant exists: continue from it or start over. */
  | { readonly t: "offer"; readonly save: RunSave; readonly seed: number }
  | { readonly t: "failed"; readonly message: string };

/** Turns an opened scenario folder into a load state (and its session scene for Work Week). */
function stateOf(opened: OpenedFolder, seed: number): LoadState {
  if (opened.kind === "failed") return { t: "failed", message: opened.message };
  if (opened.kind === "building") return { t: "ready", spec: opened.spec };
  const buffers = new Map([...opened.assets].map(([k, v]) => [k, v.slice().buffer] as const));
  const scene = sessionScene(opened.scenario, seed, buffers);
  if (!scene) return { t: "failed", message: "This scenario could not build its session." };
  return { t: "ready", spec: opened.scenario.world.spec, scenario: opened.scenario, scene };
}

/**
 * Opens a scenario folder (its variant from `?variant=`, SCR-050) or a plan saved in this
 * browser, once your scenarios (browser storage, the connected content/user folder) are read.
 */
async function loadState(
  services: AppServices,
  buildingId: string,
  seed: number,
  /** How to treat a morning checkpoint: ask (first load), continue from it or start over. */
  checkpoint: "ask" | "continue" | "fresh" = "fresh",
): Promise<LoadState> {
  await Promise.all([loadBrowserFolders(services.storage), restoreUserFolder()]);
  const folder = folderById(buildingId);
  if (folder) {
    const opened = openFolder(
      folder,
      { now: new Date().toISOString(), appVersion: __APP_VERSION__ },
      true,
      playVariantOf(location.hash),
    );
    const who = opened.kind === "scenario" ? opened.scenario.variant?.player.name : undefined;
    services.logger.info(
      "play",
      `Playing scenario ${buildingId}${who ? ` as ${who}` : ""} with seed ${String(seed)}.`,
    );
    return withProgress(services, buildingId, opened, seed, checkpoint);
  }
  try {
    const spec = await loadPlayable(services.storage, buildingId);
    services.logger.info("play", `Playing ${spec.id} with seed ${String(seed)}.`);
    return { t: "ready", spec };
  } catch (error) {
    return { t: "failed", message: error instanceof Error ? error.message : String(error) };
  }
}

/** The opened scenario as a load state with its progress, or an offer to continue a checkpoint. */
async function withProgress(
  services: AppServices,
  id: string,
  opened: OpenedFolder,
  seed: number,
  checkpoint: "ask" | "continue" | "fresh",
): Promise<LoadState> {
  const variant = opened.kind === "scenario" ? opened.scenario.variant?.id : undefined;
  if (variant === undefined) return stateOf(opened, seed);
  const saved = checkpoint === "fresh" ? undefined : await savedCheckpoint(services, id, variant);
  if (saved && checkpoint === "ask") {
    return { t: "offer", save: saved.save, seed: saved.seed };
  }
  const resume = checkpoint === "continue" ? saved : undefined;
  const useSeed = resume ? resume.seed : seed;
  const state = stateOf(opened, useSeed);
  return state.t === "ready"
    ? {
        ...state,
        seed: useSeed,
        progress: progressOf(services, id, variant, useSeed, resume?.save),
      }
    : state;
}

/** The stored morning checkpoint of a variant, with the seed it was made under. */
async function savedCheckpoint(
  services: AppServices,
  id: string,
  variant: string,
): Promise<{ readonly save: RunSave; readonly seed: number } | undefined> {
  const progress = await loadProgress(services.storage, id);
  const save = checkpointSave(progress, variant);
  return save && progress.checkpoint ? { save, seed: progress.checkpoint.seed } : undefined;
}

/**
 * What Play keeps of this run: each day's EP goes to the scenario bank once (a high-water mark,
 * so replaying a day after loading a save does not bank it twice), the best PP and furthest day of
 * the variant, and the morning checkpoint, all saved by themselves when a day ends (round-3 15,
 * 23, #98; round-3b 12).
 */
function progressOf(
  services: AppServices,
  id: string,
  variant: string,
  seed: number,
  resume: RunSave | undefined,
): PlayProgress {
  let banked = resume?.run?.earnings.reduce((n, e) => n + e.ep, 0) ?? 0;
  const failed = (saved: boolean): void => {
    if (!saved) {
      services.status.notify("warning", "Scores could not be saved; they last until you leave.");
    }
  };
  void updateProgress(services.storage, id, (p) => markPlayed(p, new Date().toISOString())).then(
    (r) => {
      failed(r.saved);
    },
  );
  return {
    resume,
    onDayEnd: ({ day, ep, pp, save }) => {
      const gain = Math.max(0, ep - banked);
      banked = Math.max(banked, ep);
      void updateProgress(services.storage, id, (p) =>
        applyDayEnd(p, {
          variant,
          seed,
          day,
          pp,
          epGain: gain,
          at: new Date().toISOString(),
          save,
        }),
      ).then((r) => {
        failed(r.saved);
      });
    },
    onEndRun: () => {
      void updateProgress(services.storage, id, clearCheckpoint).then((r) => {
        failed(r.saved);
      });
    },
  };
}

/** Asks whether to continue from the saved morning or start the week over. */
function ContinueOffer(props: {
  readonly day: number;
  readonly onChoose: (how: "continue" | "fresh") => void;
}): JSX.Element {
  const name = weekdayName(props.day);
  return (
    <div class="screen screen--narrow empty-state">
      <h2>Continue where you left off?</h2>
      <p>
        You saved the morning of {name}. Continue from it, or start the week over (your saved
        morning stays until you save another).
      </p>
      <button
        type="button"
        class="ui-button ui-button--primary"
        onClick={() => {
          props.onChoose("continue");
        }}
      >
        Continue from {name} morning
      </button>{" "}
      <button
        type="button"
        class="ui-button"
        onClick={() => {
          props.onChoose("fresh");
        }}
      >
        Start over
      </button>
    </div>
  );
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
    void loadState(services, buildingId, seed, "ask").then(setState);
  }, [buildingId]);

  if (state.t === "loading")
    return (
      <LoadingScreen name="9to5" loading={{ fraction: 0.05, label: "Loading the building…" }} />
    );
  if (state.t === "offer") {
    const go = (how: "continue" | "fresh"): void => {
      setState({ t: "loading" });
      void loadState(services, buildingId, seed, how).then(setState);
    };
    return <ContinueOffer day={state.save.day} onChoose={go} />;
  }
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
      seed={state.seed ?? seed}
      start={playStartOf(location.hash) ?? "random"}
      scene={state.scene}
      scenario={state.scenario}
      progress={state.progress}
      dayLengthMinutes={dayLengthFor(settings.game.dayLengthMinutes)}
      chat={chatPort(
        services.llm,
        isLlmConfigured(settings),
        settings.llm.endpoint,
        settings.llm.model,
        services.logger,
      )}
      renderSettings={settingsRenderer(services)}
      log={services.logger}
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

/** The LLM endpoint as chat sees it; every send and receive goes to the game log at debug level. */
function chatPort(
  llm: LlmPort,
  available: boolean,
  endpoint: string,
  model: string,
  logger?: Pick<Logger, "debug">,
): ChatPort {
  return {
    available,
    endpoint,
    model,
    send: async (messages, signal) => {
      logger?.debug("llm", `send: ${clip(JSON.stringify(messages))}`);
      try {
        const text = (await llm.complete({ messages }, signal)).text;
        logger?.debug("llm", `recv: ${clip(text)}`);
        return text;
      } catch (e) {
        logger?.debug("llm", `error: ${e instanceof Error ? e.message : String(e)}`);
        throw e;
      }
    },
  };
}

/** Keeps one log entry readable. */
function clip(text: string, max = 4000): string {
  return text.length <= max ? text : `${text.slice(0, max)}… (${String(text.length)} chars)`;
}

/** The in-game Settings form, with the dialog's own tabs after its tabs. */
function settingsRenderer(services: AppServices): (extra: readonly TabSpec[]) => JSX.Element {
  return (extraTabs) => (
    <SettingsForm services={services} inRun className="play-settings" extraTabs={extraTabs} />
  );
}
