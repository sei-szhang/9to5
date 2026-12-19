import { loadScenario, type ScenarioLoad } from "../../workweek";

/** Play-lobby id of the bundled Work Week Demo (docs/workweek/requirements.md WW1.1-01). */
export const WORKWEEK_DEMO_ID = "workweek-demo";

/** The bundled synthetic Work Week example (setup, banks, plan, finishes). */
const JSON_FILES = import.meta.glob<unknown>("../../../docs/workweek/example/*.json", {
  eager: true,
  import: "default",
});

/** Its GLB furnishings, as data URLs (embedded in the single HTML file). */
const GLB_FILES = import.meta.glob<string>(
  "../../../docs/workweek/example/furnishing-assets/*.glb",
  { eager: true, import: "default", query: "?inline" },
);

function byName<T>(files: Record<string, T>, suffix: string): T | undefined {
  return Object.entries(files).find(([path]) => path.endsWith(`/${suffix}`))?.[1];
}

function decodeDataUrl(url: string): Uint8Array {
  const base64 = url.slice(url.indexOf(",") + 1);
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** The demo's GLBs by their path relative to the furnishing bank. */
export function demoAssets(): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  for (const [path, url] of Object.entries(GLB_FILES)) {
    out.set(`furnishing-assets/${path.slice(path.lastIndexOf("/") + 1)}`, decodeDataUrl(url));
  }
  return out;
}

/** Loads and validates the bundled Work Week Demo (structuredClone keeps the bundle pristine). */
export function loadDemoScenario(
  assets: ReadonlyMap<string, Uint8Array> = demoAssets(),
): ScenarioLoad {
  return loadScenario(
    (name) => {
      const doc = byName(JSON_FILES, name);
      return doc === undefined ? undefined : structuredClone(doc);
    },
    "setup.json",
    {
      finishes: "building-finishes.json",
      asset: (path) => assets.get(path),
      now: new Date().toISOString(),
      appVersion: __APP_VERSION__,
    },
  );
}
