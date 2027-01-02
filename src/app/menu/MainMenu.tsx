import { logoUrl as logo } from "../../ui";
import type { JSX } from "preact";
import { hrefFor, type Route } from "../router";
import { GITHUB_URL, qrModules, qrPath } from "./qr";

/** One row of the lobby directory. */
interface Destination {
  readonly route: Route;
  readonly name: string;
  readonly description: string;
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
  studio: (
    <g>
      <path d="M10 15.5V7.5l7-1.5v8" stroke="currentColor" stroke-width="1.6" fill="none" />
      <circle cx="8.6" cy="15.6" r="2" />
      <circle cx="15.6" cy="14.1" r="2" />
    </g>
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
    description: "Pick a world and play it.",
    glyph: GLYPHS.play,
  },
  {
    route: "plans",
    name: "Editor",
    description: "Inspect worlds or edit your own.",
    glyph: GLYPHS.plans,
  },
  {
    route: "studio",
    name: "Studio",
    description: "Listen to the music and sounds.",
    glyph: GLYPHS.studio,
  },
  {
    route: "manual",
    name: "Manual",
    description: "Learn how to play.",
    glyph: GLYPHS.manual,
  },
  {
    route: "settings",
    name: "Settings",
    description: "Adjust the game to your liking.",
    glyph: GLYPHS.settings,
  },
  {
    route: "about",
    name: "About",
    description: "See the version, credits and diagnostics.",
    glyph: GLYPHS.about,
  },
];

/** Main menu styled as a lobby directory board (FR-APP-01). */
export function MainMenu(): JSX.Element {
  return (
    <div class="lobby">
      <header class="lobby__header">
        <h1 class="lobby__wordmark">
          <img class="lobby__logo" src={logo} alt="" />
          Nine <span class="lobby__to">to</span> Five
        </h1>
        <GithubLink />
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
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/** The QR code of the GitHub page, drawn locally; a click opens the page. */
function GithubLink(): JSX.Element {
  const modules = qrModules(GITHUB_URL);
  const size = modules.length + 8;
  return (
    <a class="lobby__github" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
      <svg
        class="lobby__qr"
        viewBox={`0 0 ${String(size)} ${String(size)}`}
        role="img"
        aria-label="Project page on GitHub"
        shape-rendering="crispEdges"
      >
        <rect width={size} height={size} fill="#fff" />
        <path d={qrPath(modules)} fill="#000" />
      </svg>
    </a>
  );
}
