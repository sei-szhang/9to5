import { assertNever } from "../core";
import { useEffect, useMemo } from "preact/hooks";
import type { JSX } from "preact";
import { PreviewVolumes, useUiScaleStyle } from "../game";
import { ModalHost, StatusArea, watchOff } from "../ui";
import { EditorRefresh, WorldStorage } from "./worlds";
import { AboutScreen } from "./about/AboutScreen";
import type { AppServices } from "./composition-root";
import { DiagnosticsScreen } from "./diagnostics/DiagnosticsScreen";
import type { SpikeRunner } from "./diagnostics/spike-runner";
import { ManualScreen } from "./manual/ManualScreen";
import { MainMenu } from "./menu/MainMenu";
import { useMenuMusic } from "./menu/menu-player";
import { MiniPlayer } from "./menu/MiniPlayer";
import { hrefFor, type Route } from "./router";
import { useWelcome } from "./welcome/use-welcome";
import { WelcomeScreen } from "./welcome/WelcomeScreen";
import { PlayLobby } from "./play/PlayLobby";
import { PlayRoute } from "./play/PlayRoute";
import { PlanViewerScreen } from "./plans/PlanViewerScreen";
import { SettingsScreen } from "./settings/SettingsScreen";
import { StudioScreen } from "./studio/StudioScreen";
import { buildLabel } from "./build-info";

const TITLES: Record<Route, string> = {
  menu: "Directory",
  play: "Play",
  plans: "Editor",
  studio: "Studio",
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
  useEffect(() => watchOff(), []);
  const screen = useMemo(() => renderScreen(route, param, services, spikes), [route, param]);
  // Play mode is fullscreen, with its own pause menu instead of the header.
  const fullscreen = route === "play" && param !== undefined;
  // Phones show everything smaller, by the UI scale setting (SCR-861). One world in the inspector
  // keeps its size: its maps and editors are for a desktop. The list of worlds shrinks like Play's,
  // so that the two tables stay level (SCR-1956).
  const uiStyle = useUiScaleStyle(services.settings.shown.value.ui);
  const start = useWelcome(route);
  if (start) return <WelcomeScreen onStart={start} />;
  return (
    <div
      class={route === "plans" && param !== undefined ? "app" : "app app--scaled"}
      style={uiStyle}
    >
      {route === "menu" || fullscreen ? null : <Header route={route} param={param} />}
      <main class="app-main" id="main">
        {screen}
      </main>
      <MiniPlayer services={services} hidden={fullscreen} />
      <StatusArea store={services.status} context={buildLabel()} />
      <ModalHost store={services.modals} />
    </div>
  );
}

/** The screen's name with one world open in the Editor: only your own worlds can be edited. */
function openWorldTitle(route: Route, param: string | undefined): string | undefined {
  if (route !== "plans" || param === undefined) return undefined;
  return param.startsWith("user/") ? "World Editor" : "World Inspector";
}

/** The bar over every screen but the menu and a run: a link back and the screen's name. */
function Header({ route, param }: Pick<AppProps, "route" | "param">): JSX.Element {
  const parent = PARENT[route] ?? "menu";
  const openWorld = openWorldTitle(route, param);
  return (
    <header class="app-header">
      <a class="app-header__back" href={hrefFor(openWorld === undefined ? parent : "plans")}>
        <span aria-hidden="true">‹</span> {openWorld === undefined ? TITLES[parent] : TITLES.plans}
      </a>
      <h1 class="app-header__title">{openWorld ?? TITLES[route]}</h1>
      {(route === "play" || route === "plans") && param === undefined ? <WorldStorage /> : null}
      {route === "plans" && param !== undefined ? <EditorRefresh /> : null}
    </header>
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
          styleChoice={() => services.settings.shown.value.graphics.styleChoice}
        />
      ) : (
        <PlayRoute key={param} services={services} buildingId={param} />
      );
    case "plans":
      return (
        // The editor's game previews sound as the game does, at Settings' volumes.
        <PreviewVolumes.Provider value={services.settings.shown.value.audio}>
          <PlanViewerScreen key={param ?? ""} services={services} buildingId={param} />
        </PreviewVolumes.Provider>
      );
    case "studio":
      return <StudioScreen storage={services.storage} />;
    case "manual":
      return <ManualScreen chapter={param} />;
    case "settings":
      return <SettingsScreen services={services} />;
    case "about":
      return <AboutScreen services={services} />;
    case "diagnostics":
      return <DiagnosticsScreen runner={spikes} />;
  }
  return assertNever(route);
}
