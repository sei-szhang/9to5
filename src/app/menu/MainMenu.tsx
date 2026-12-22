import type { JSX } from "preact";
import { hrefFor, type Route } from "../router";
import type { AppServices } from "../composition-root";
import { MiniPlayer } from "./MiniPlayer";
import { GITHUB_URL, qrModules, qrPath } from "./qr";

/** One row of the lobby directory. */
interface Destination {
  readonly route: Route;
  readonly name: string;
  readonly description: string;
  readonly location: string;
  readonly glyph: JSX.Element;
}

/** Badge glyphs drawn like the plan's POI badges: white mark on a purple disk. */
const GLYPHS = {
  play: <path d="M9 7.5v9l7.5-4.5z" />,
  plans: (
    <path
      d="M6 6.5h12v11H6zM6 11h6v6.5M12 6.5v2.5"
      stroke-width="1.6"
      fill="none"
      stroke="currentColor"
      stroke-linejoin="round"
    />
  ),
  manual: (
    <path
      d="M12 8c-1.6-1.3-3.6-1.6-6-1.2v10c2.4-.4 4.4-.1 6 1.2 1.6-1.3 3.6-1.6 6-1.2v-10c-2.4-.4-4.4-.1-6 1.2zM12 8v10"
      stroke-width="1.6"
      fill="none"
      stroke="currentColor"
      stroke-linejoin="round"
    />
  ),
  settings: (
    <g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
      <path d="M6 8h12M6 12h12M6 16h12" />
      <circle cx="9" cy="8" r="1.6" fill="currentColor" />
      <circle cx="15" cy="12" r="1.6" fill="currentColor" />
      <circle cx="11" cy="16" r="1.6" fill="currentColor" />
    </g>
  ),
  about: (
    <g>
      <rect x="11" y="10.5" width="2" height="6.5" rx="0.6" />
      <circle cx="12" cy="7.6" r="1.25" />
    </g>
  ),
} as const;

const DESTINATIONS: readonly Destination[] = [
  {
    route: "play",
    name: "Play",
    description: "Pick a scenario from the table and play it.",
    location: "All floors",
    glyph: GLYPHS.play,
  },
  {
    route: "plans",
    name: "Scenario Inspector",
    description: "Inspect a scenario and check its blueprint.",
    location: "Plan room",
    glyph: GLYPHS.plans,
  },
  {
    route: "manual",
    name: "Manual",
    description: "How to play, and how to build scenarios.",
    location: "HR office",
    glyph: GLYPHS.manual,
  },
  {
    route: "settings",
    name: "Settings",
    description: "Language model, graphics and units.",
    location: "Facilities",
    glyph: GLYPHS.settings,
  },
  {
    route: "about",
    name: "About",
    description: "Version, browser capabilities and diagnostics.",
    location: "Front desk",
    glyph: GLYPHS.about,
  },
];

/** Main menu styled as a lobby directory board (FR-APP-01). */
export function MainMenu({ services }: { readonly services: AppServices }): JSX.Element {
  return (
    <div class="lobby">
      <header class="lobby__header">
        <h1 class="lobby__wordmark">
          Nine <span class="lobby__to">to</span> Five
        </h1>
        <p class="lobby__tagline">Your office, as a place to play.</p>
      </header>
      <nav class="directory" aria-label="Main menu">
        <ul>
          {DESTINATIONS.map((d) => (
            <li key={d.route}>
              <a class="directory__row" href={hrefFor(d.route)}>
                <svg class="directory__badge" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="12" class="directory__disk" />
                  <g class="directory__glyph" fill="currentColor">
                    {d.glyph}
                  </g>
                </svg>
                <span class="directory__name">{d.name}</span>
                <span class="directory__description">{d.description}</span>
                <span class="directory__location">{d.location}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <GithubLink />
      <MiniPlayer services={services} />
    </div>
  );
}

/** Link to the GitHub page with its QR code, drawn locally. */
function GithubLink(): JSX.Element {
  const modules = qrModules(GITHUB_URL);
  const size = modules.length + 8;
  return (
    <footer class="lobby__github">
      <svg
        class="lobby__qr"
        viewBox={`0 0 ${String(size)} ${String(size)}`}
        role="img"
        aria-label={`QR code for ${GITHUB_URL}`}
        shape-rendering="crispEdges"
      >
        <rect width={size} height={size} fill="#fff" />
        <path d={qrPath(modules)} fill="#000" />
      </svg>
      <p>
        9to5 on GitHub:{" "}
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
          {GITHUB_URL.replace("https://", "")}
        </a>
      </p>
    </footer>
  );
}
