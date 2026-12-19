import type { StoragePort } from "../../core";
import type { ScenarioFolder } from "./bundled";

/**
 * Scenarios read live from `content/user/` through the optional local server (`npm run serve`),
 * and the scenarios the player deleted. A built `9to5.html` embeds `content/` at build time, so
 * without the server a new folder shows up after a rebuild; with it, Refresh picks it up at once.
 */
const live = new Map<string, ScenarioFolder>();

/** Where the local server listens when the page is not served by it (`npm run serve`). */
const DEFAULT_SERVER = "http://localhost:5173";

/** The absolute path of `content/user/` on the machine that built the file. */
export function userFolderPath(): string {
  return __USER_CONTENT_DIR__;
}

/** Base URL of the local server: this page's own origin when served over http, else the default. */
export function serverBase(location_: Pick<Location, "protocol" | "origin"> = location): string {
  return location_.protocol === "http:" || location_.protocol === "https:"
    ? location_.origin
    : DEFAULT_SERVER;
}

/** Folders read from the local server, by id. */
export function liveFolders(): ScenarioFolder[] {
  return [...live.values()].sort((a, b) => a.id.localeCompare(b.id));
}

/** One live folder by id. */
export function liveFolder(id: string): ScenarioFolder | undefined {
  return live.get(id);
}

interface ServerFolder {
  readonly id: string;
  readonly files: Record<string, unknown>;
  readonly assets: Record<string, string>;
}

/** The result of a refresh, in words for the player. */
export interface RefreshResult {
  readonly server: boolean;
  readonly message: string;
}

const fromBase64 = (text: string): Uint8Array =>
  Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function call(
  path: string,
  init: RequestInit | undefined,
  fetcher: typeof fetch,
  base: string,
): Promise<Response | undefined> {
  try {
    const res = await fetcher(`${base}${path}`, {
      ...init,
      signal: AbortSignal.timeout(2500),
    });
    return res.ok ? res : undefined;
  } catch {
    return undefined;
  }
}

/** Re-reads `content/user/` from the local server, replacing the live folders. */
export async function refreshLive(
  fetcher: typeof fetch = fetch,
  base: string = serverBase(),
): Promise<RefreshResult> {
  const res = await call("/api/scenarios", undefined, fetcher, base);
  if (!res) {
    return {
      server: false,
      message:
        "The local server is not running, so only the scenarios built into this file are listed. " +
        "Run `npm run serve` for live refresh, or rebuild after adding a folder.",
    };
  }
  const body = (await res.json().catch(() => undefined)) as
    { folders?: ServerFolder[] } | undefined;
  live.clear();
  for (const f of body?.folders ?? []) {
    live.set(f.id, {
      id: f.id,
      files: new Map(Object.entries(f.files)),
      assets: new Map(Object.entries(f.assets).map(([k, v]) => [k, fromBase64(v)])),
    });
  }
  return {
    server: true,
    message: `Refreshed: ${String(live.size)} scenario${live.size === 1 ? "" : "s"} in content/user/.`,
  };
}

/**
 * Opens `content/user/` in the file explorer. A web page cannot do that on its own, so the local
 * server does it. Without the server the path is copied so it can be pasted into the explorer.
 */
export async function openUserFolder(
  fetcher: typeof fetch = fetch,
  base: string = serverBase(),
  clipboard: Pick<Clipboard, "writeText"> = navigator.clipboard,
): Promise<string> {
  const res = await call("/api/open-folder", { method: "POST" }, fetcher, base);
  if (res) return "Opened the scenarios folder in your file explorer.";
  const path = userFolderPath();
  const copied = await clipboard.writeText(path).then(
    () => true,
    () => false,
  );
  return `A web page cannot open the file explorer. ${copied ? "The folder path is copied: " : "The folder is at "}${path}`;
}

/** Deletes a live user scenario through the local server; false when the server is not there. */
export async function deleteLiveFolder(
  id: string,
  fetcher: typeof fetch = fetch,
  base: string = serverBase(),
): Promise<boolean> {
  const name = id.replace(/^user\//, "");
  const res = await call(
    `/api/scenarios/${encodeURIComponent(name)}`,
    { method: "DELETE" },
    fetcher,
    base,
  );
  if (res) live.delete(id);
  return res !== undefined;
}

const HIDDEN_KEY = "scenarios:hidden";

/** Ids of scenarios deleted while the server was not running; they stay hidden in this browser. */
export async function hiddenIds(storage: StoragePort): Promise<ReadonlySet<string>> {
  try {
    const text = await (await storage.getImage(HIDDEN_KEY))?.text();
    const ids: unknown = text ? JSON.parse(text) : [];
    return new Set(Array.isArray(ids) ? ids.filter((i): i is string => typeof i === "string") : []);
  } catch {
    return new Set();
  }
}

/** Hides a user scenario in this browser (its files stay on disk until the folder is removed). */
export async function hideScenario(storage: StoragePort, id: string): Promise<void> {
  const ids = new Set(await hiddenIds(storage)).add(id);
  await storage.putImage(
    HIDDEN_KEY,
    new Blob([JSON.stringify([...ids])], { type: "application/json" }),
  );
}
