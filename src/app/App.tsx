import { useMemo } from "preact/hooks";
import type { JSX } from "preact";
import { ModalHost, StatusArea } from "../ui";
import { AboutScreen } from "./about/AboutScreen";
import type { AppServices } from "./composition-root";
import { DiagnosticsScreen } from "./diagnostics/DiagnosticsScreen";
import type { SpikeRunner } from "./diagnostics/spike-runner";
import { MainMenu } from "./menu/MainMenu";
import { hrefFor, type Route } from "./router";
import { EditorPlaceholder, PlayPlaceholder } from "./screens/Placeholders";
import { SettingsScreen } from "./settings/SettingsScreen";

const TITLES: Record<Route, string> = {
  menu: "Directory",
  play: "Play",
  editor: "Building Editor",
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
  readonly spikes: SpikeRunner;
}

/** App shell: screen header, the routed screen, status area and modal host. */
export function App({ services, route, spikes }: AppProps): JSX.Element {
  const screen = useMemo(() => renderScreen(route, services, spikes), [route]);
  const parent = PARENT[route] ?? "menu";
  return (
    <div class="app">
      {route === "menu" ? null : (
        <header class="app-header">
          <a class="app-header__back" href={hrefFor(parent)}>
            <span aria-hidden="true">‹</span> {TITLES[parent]}
          </a>
          <h1 class="app-header__title">{TITLES[route]}</h1>
        </header>
      )}
      <main class="app-main" id="main">
        {screen}
      </main>
      <StatusArea store={services.status} context={`9to5 ${__APP_VERSION__}`} />
      <ModalHost store={services.modals} />
    </div>
  );
}

function renderScreen(route: Route, services: AppServices, spikes: SpikeRunner): JSX.Element {
  switch (route) {
    case "menu":
      return <MainMenu />;
    case "play":
      return <PlayPlaceholder />;
    case "editor":
      return <EditorPlaceholder />;
    case "settings":
      return <SettingsScreen services={services} />;
    case "about":
      return <AboutScreen services={services} />;
    case "diagnostics":
      return <DiagnosticsScreen runner={spikes} />;
  }
}
