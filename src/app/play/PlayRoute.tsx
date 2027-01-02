import { savePerf } from "./perf-store";
import { stationWords } from "../../workweek";
import { editorHashFor } from "../plans/test-return";
import { DAY_MINUTES } from "./day-length";
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import {
  GAME_SPEED_FACTORS,
  isLlmConfigured,
  styleInForce,
  type StyleId,
  type BuildingSpec,
  type LlmPort,
  type Logger,
} from "../../core";
import {
  loadBuiltinProps,
  LoadingScreen,
  PlayScreen,
  sessionScene,
  type ChatPort,
  type PlayGraphics,
  type SessionScene,
} from "../../game";
import {
  activePerks,
  epCap,
  finishBonusOf,
  lockedPerks,
  offeredPerks,
  type World,
} from "../../workweek";
import {
  folderById,
  isUnlocked,
  loadProgress,
  loadBrowserFolders,
  loadFolder,
  modelKeysOf,
  openFolder,
  ownedPerks,
  packageOf,
  restoreUserFolder,
  type OpenedFolder,
  type WorldProgress,
} from "../worlds";
import type { AppServices } from "../composition-root";
import { navGuard } from "../leave-guard";
import { hrefFor, playCharacterOf, playStartOf, playScenarioOf, playTestOf } from "../router";
import { loadPlayable } from "./building-catalog";
import { usePlayedTime } from "./played-time";
import { runProgress } from "./run-progress";
import type { TabSpec } from "../../ui";
import { SettingsForm } from "../settings/SettingsForm";

type LoadState =
  | { readonly t: "loading" }
  | {
      readonly t: "ready";
      readonly spec: BuildingSpec;
      /** The world's name, shown in Settings and the start popup. */
      readonly title?: string;
      /** The world's default rendering style, when it names one. */
      readonly style?: StyleId;
      readonly world?: World;
      readonly scene?: SessionScene;
      readonly progress?: ReturnType<typeof runProgress>;
    }
  | { readonly t: "failed"; readonly message: string };

/** Turns an opened world folder into a load state (and its session scene for Work Week). */
function stateOf(opened: OpenedFolder, seed: number): LoadState {
  if (opened.kind === "failed") return { t: "failed", message: opened.message };
  if (opened.kind === "building") return { t: "ready", spec: opened.spec };
  const buffers = new Map([...opened.assets].map(([k, v]) => [k, v.slice().buffer] as const));
  const scene = sessionScene(opened.world, seed, buffers);
  if (!scene) return { t: "failed", message: "This world could not build its session." };
  return { t: "ready", spec: opened.world.office.spec, world: opened.world, scene };
}

/**
 * Opens a world folder (its scenario from `?scenario=`, SCR-050) or a plan saved in this
 * browser, once your worlds (browser storage, the connected content/user folder) are read.
 */
async function loadState(
  services: AppServices,
  buildingId: string,
  seed: number,
): Promise<LoadState> {
  await Promise.all([loadBrowserFolders(services.storage), restoreUserFolder()]);
  let folder: ReturnType<typeof folderById>;
  try {
    // A blueprint test plays the raw blueprint, whatever world folder shares its id.
    folder = playTestOf(location.hash) ? undefined : await downloaded(buildingId);
  } catch (error) {
    return { t: "failed", message: error instanceof Error ? error.message : String(error) };
  }
  if (folder) {
    const opened = openFolder(
      folder,
      { now: new Date().toISOString(), appVersion: __APP_VERSION__ },
      true,
      playScenarioOf(location.hash),
      playCharacterOf(location.hash),
    );
    const who = opened.kind === "world" ? opened.world.scenario?.player.name : undefined;
    services.logger.info(
      "play",
      `Playing world ${buildingId}${who ? ` as ${who}` : ""} with seed ${String(seed)}.`,
    );
    const progress = await loadProgress(services.storage, buildingId);
    const locked = lockedText(opened, progress);
    if (locked !== undefined) return { t: "failed", message: locked };
    const state = withProgress(services, buildingId, withPerks(opened, progress), seed, progress);
    const pkg = packageOf(folder);
    if (state.t !== "ready" || !pkg) return state;
    return { ...state, title: pkg.name, ...(pkg.style ? { style: pkg.style } : {}) };
  }
  try {
    const spec = await loadPlayable(services.storage, buildingId);
    services.logger.info("play", `Playing ${spec.id} with seed ${String(seed)}.`);
    return { t: "ready", spec };
  } catch (error) {
    return { t: "failed", message: error instanceof Error ? error.message : String(error) };
  }
}

/** The world folder with all it needs to be played; the hosted version downloads it (SCR-2550). */
async function downloaded(id: string): Promise<ReturnType<typeof folderById>> {
  await loadFolder(id);
  const folder = folderById(id);
  await loadBuiltinProps(folder ? modelKeysOf(folder) : undefined);
  return folder;
}

/** Why an address that names a locked scenario cannot be played (SCR-1511). */
function lockedText(opened: OpenedFolder, progress: WorldProgress): string | undefined {
  if (opened.kind !== "world") return undefined;
  const requires = opened.world.scenario?.requires;
  if (isUnlocked(progress, requires)) return undefined;
  return "This scenario is still locked. Finish the week it requires first, without auto play.";
}

/** The opened world with the perks this run has, from what is owned and equipped (SCR-1291). */
function withPerks(opened: OpenedFolder, progress: WorldProgress): OpenedFolder {
  if (opened.kind !== "world" || !opened.world.scenario) return opened;
  const config = opened.world.files.perks;
  const perks = activePerks(config, ownedPerks(progress), progress.perks?.equipped ?? []);
  const scenario = {
    ...opened.world.scenario,
    perks,
    lockedPerks: lockedPerks(config, perks),
    finishBonus: finishBonusOf(config),
  };
  return { ...opened, world: { ...opened.world, scenario } };
}

/** The opened world as a load state that records the run's EP and PP. */
/** The names of the run's perks, as the world calls them. */
function perkNames(opened: OpenedFolder): string[] {
  if (opened.kind !== "world") return [];
  const has: readonly string[] = opened.world.scenario?.perks ?? [];
  return offeredPerks(opened.world.files.perks, stationWords(opened.world.files.startingPoint))
    .filter((p) => has.includes(p.id))
    .map((p) => p.name);
}

function withProgress(
  services: AppServices,
  id: string,
  opened: OpenedFolder,
  seed: number,
  had: WorldProgress,
): LoadState {
  const state = stateOf(opened, seed);
  const scenario = opened.kind === "world" ? opened.world.scenario?.id : undefined;
  if (scenario === undefined || state.t !== "ready") return state;
  const warn = (text: string): void => {
    services.status.notify("warning", text);
  };
  const perks = perkNames(opened);
  const cap = opened.kind === "world" ? epCap(opened.world.files.perks) : undefined;
  const character = opened.kind === "world" ? opened.world.scenario?.player.name : undefined;
  const offered =
    opened.kind === "world"
      ? offeredPerks(opened.world.files.perks, stationWords(opened.world.files.startingPoint))
      : [];
  const run = { id, scenario, perks, offered, cap, character };
  return {
    ...state,
    progress: runProgress(services.storage, warn, run, had.found, had.networked),
  };
}

/**
 * A run is not saved, so Back (and a phone's back gesture) asks before leaving it, and closing or
 * reloading the tab gets the browser's own question (SCR-1130). True while the question is up.
 */
function useRunLeaveGuard(services: AppServices, running: boolean): boolean {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!running) return undefined;
    navGuard.set({
      dirty: () => true,
      keepHistory: true,
      confirm: () => {
        setAsking(true);
        return services.modals
          .open<boolean>({
            title: "Leave this run?",
            dismissResult: false,
            render: (close) => (
              <>
                <p>
                  This run is not saved. EP and PP are banked when a day ends, so leaving now drops
                  what you earned since.
                </p>
                <div class="ui-modal__actions">
                  <button
                    type="button"
                    class="ui-button ui-button--danger"
                    onClick={() => {
                      close(true);
                    }}
                  >
                    Leave anyway
                  </button>
                  <button
                    type="button"
                    class="ui-button ui-button--ghost"
                    onClick={() => {
                      close(false);
                    }}
                  >
                    Stay
                  </button>
                </div>
              </>
            ),
          })
          .finally(() => {
            setAsking(false);
          });
      },
    });
    const warn = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      navGuard.set(undefined);
      window.removeEventListener("beforeunload", warn);
    };
  }, [running]);
  return asking;
}

/** Loads the building, noting that the page is at it (SCR-2380). */
function useLoadedState(services: AppServices, buildingId: string, seed: number): LoadState {
  const [state, setState] = useState<LoadState>({ t: "loading" });
  useEffect(() => {
    setState({ t: "loading" });
    logDevice(services);
    services.page.loading("Opening the world…");
    void loadState(services, buildingId, seed).then((next) => {
      if (next.t === "failed") services.page.loading(undefined);
      setState(next);
    });
    return () => {
      services.page.loading(undefined);
    };
  }, [buildingId]);
  return state;
}

/** Loads a building by id and starts Play mode (FR-APP-02). */
export function PlayRoute(props: {
  readonly services: AppServices;
  readonly buildingId: string;
}): JSX.Element {
  const { services, buildingId } = props;
  const [seed] = useState(() => services.settings.settings.value.game.seed ?? randomSeed());
  const state = useLoadedState(services, buildingId, seed);
  const asking = useRunLeaveGuard(services, state.t === "ready" && state.world !== undefined);
  usePlayedTime(state.t === "ready" ? state.progress?.onPlayed : undefined);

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
  // Display settings follow the Settings dialog's draft, so a change shows before it is saved.
  const look = services.settings.shown.value;
  return (
    <PlayScreen
      spec={state.spec}
      title={state.title}
      graphics={
        {
          ...look.graphics,
          style: styleInForce(look.graphics.styleChoice, state.style),
          ui: look.ui,
        } satisfies PlayGraphics
      }
      volumes={look.audio}
      seed={seed}
      start={playStartOf(location.hash) ?? "random"}
      testing={playTestOf(location.hash)}
      scene={state.scene}
      world={state.world}
      progress={state.progress}
      dayLengthMinutes={DAY_MINUTES}
      speed={GAME_SPEED_FACTORS[settings.game.speed]}
      textSpeed={settings.game.textSpeed}
      help={helpSetting(services)}
      vibrate={settings.game.vibrate}
      chat={chatPort(
        services.llm,
        isLlmConfigured(settings),
        settings.llm.endpoint,
        settings.llm.model,
        services.logger,
      )}
      renderSettings={settingsRenderer(services)}
      log={services.logger}
      held={asking}
      onPerf={(record) => void savePerf(services.storage, record)}
      onDiagnostic={(text) => {
        services.logger.info("play", text);
      }}
      onLoadStep={(step) => {
        services.page.loading(step);
        if (step === undefined) tellLowered(services);
      }}
      onQuit={() => {
        // Quit has asked already.
        navGuard.set(undefined);
        location.hash = editorHashFor(buildingId) ?? hrefFor("play");
      }}
      onNotify={(kind, text, action) => {
        services.status.notify(kind, text, action);
      }}
      onNotice={(text) => {
        services.status.notify("info", text);
      }}
    />
  );
}

/** "Show in-game help", saved as soon as a help dialog's switch changes it. */
function helpSetting(services: AppServices): { on: boolean; set: (on: boolean) => void } {
  const settings = services.settings.settings.value;
  return {
    on: settings.game.inGameHelp,
    set: (on) => {
      const next = structuredClone(services.settings.settings.value);
      next.game.inGameHelp = on;
      void services.settings.save(next).catch((e: unknown) => {
        services.status.notify("error", `Settings were not saved: ${String(e)}`);
      });
    },
  };
}

/** Notes the screen and the quality a load starts with, for finding out why one failed. */
function logDevice(services: AppServices): void {
  const { quality, styleChoice } = services.settings.settings.value.graphics;
  const screen = `${String(innerWidth)} x ${String(innerHeight)} at ${devicePixelRatio.toFixed(1)}`;
  services.logger.info(
    "play",
    `Loading at ${quality} quality, ${styleChoice ?? "the world's"} style, on ${screen}.`,
  );
}

let toldLowered = false;

/** Says once that the quality was put on Low after a crash (SCR-2381). */
function tellLowered(services: AppServices): void {
  if (!services.loweredQuality || toldLowered) return;
  toldLowered = true;
  services.status.notify(
    "warning",
    "Loading stopped last time, so Graphics quality is now Low. Settings > Display changes it.",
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
function settingsRenderer(
  services: AppServices,
): (extra: readonly TabSpec[], tab?: string) => JSX.Element {
  return (extraTabs, tab) => (
    <SettingsForm
      startTab={tab}
      services={services}
      inRun
      className="play-settings"
      extraTabs={extraTabs}
    />
  );
}
