import { useMemo } from "preact/hooks";
import type { JSX } from "preact";
import { useUiScale } from "../game";
import { ModalHost, StatusArea } from "../ui";
import { ScenarioStorage } from "./scenarios";
import { AboutScreen } from "./about/AboutScreen";
import type { AppServices } from "./composition-root";
import { DiagnosticsScreen } from "./diagnostics/DiagnosticsScreen";
import type { SpikeRunner } from "./diagnostics/spike-runner";
import { ManualScreen } from "./manual/ManualScreen";
import { MainMenu } from "./menu/MainMenu";
import { useMenuMusic } from "./menu/menu-player";
import { MiniPlayer } from "./menu/MiniPlayer";
import { hrefFor, type Route } from "./router";
import { PlayLobby } from "./play/PlayLobby";
import { PlayRoute } from "./play/PlayRoute";
import { PlanViewerScreen } from "./plans/PlanViewerScreen";
import { SettingsScreen } from "./settings/SettingsScreen";
import { buildLabel } from "./build-info";

const TITLES: Record<Route, string> = {
  menu: "Directory",
  play: "Play",
  plans: "Scenario Inspector",
  manual: "Manual",
  settings: "Settings",
  about: "About",
  diagnostics: "Diagnostics",
};

/** Where the back link of each screen leads. */
const PARENT: Partial<Record<Route, Route>> = { diagnostics: "about" };

/** Props for {@link App}. */
export interface AppProps {
  readonly services: AppServices;
  readonly route: Route;
  /** Route parameter, such as the building id in `#/play/<id>`. */
  readonly param?: string | undefined;
  readonly spikes: SpikeRunner;
}

/** App shell: screen header, the routed screen, status area and modal host. */
export function App({ services, route, param, spikes }: AppProps): JSX.Element {
  useMenuMusic(services, route, param);
  const screen = useMemo(() => renderScreen(route, param, services, spikes), [route, param]);
  const parent = PARENT[route] ?? "menu";
  // Play mode is fullscreen, with its own pause menu instead of the header.
  const fullscreen = route === "play" && param !== undefined;
  // Phones show everything smaller, by the UI scale setting (SCR-861). The inspector and the
  // editor keep their size: their maps and editors are for a desktop.
  const uiScale = useUiScale(services.settings.shown.value.ui.scale);
  return (
    <div class={route === "plans" ? "app" : "app app--scaled"} style={{ "--ui-scale": uiScale }}>
      {route === "menu" || fullscreen ? null : (
        <header class="app-header">
          <a
            class="app-header__back"
            href={hrefFor(route === "plans" && param !== undefined ? "plans" : parent)}
          >
            <span aria-hidden="true">‹</span>{" "}
            {route === "plans" && param !== undefined ? TITLES.plans : TITLES[parent]}
          </a>
          <h1 class="app-header__title">
            {route === "plans" && param !== undefined ? "Scenario Editor" : TITLES[route]}
          </h1>
          {(route === "play" || route === "plans") && param === undefined ? (
            <ScenarioStorage />
          ) : null}
        </header>
      )}
      <main class="app-main" id="main">
        {screen}
      </main>
      <MiniPlayer services={services} hidden={fullscreen} />
      <StatusArea store={services.status} context={buildLabel()} />
      <ModalHost store={services.modals} />
    </div>
  );
}

function renderScreen(
  route: Route,
  param: string | undefined,
  services: AppServices,
  spikes: SpikeRunner,
): JSX.Element {
  switch (route) {
    case "menu":
      return <MainMenu />;
    case "play":
      return param === undefined ? (
        <PlayLobby
          storage={services.storage}
          modals={services.modals}
          volumes={() => services.settings.shown.value.audio}
        />
      ) : (
        <PlayRoute key={param} services={services} buildingId={param} />
      );
    case "plans":
      return <PlanViewerScreen key={param ?? ""} services={services} buildingId={param} />;
    case "manual":
      return <ManualScreen chapter={param} />;
    case "settings":
      return <SettingsScreen services={services} />;
    case "about":
      return <AboutScreen services={services} />;
    case "diagnostics":
      return <DiagnosticsScreen runner={spikes} />;
  }
}
