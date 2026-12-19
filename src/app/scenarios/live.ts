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

/** Calls the local server; undefined when it cannot be reached (any HTTP answer is returned). */
async function call(
  path: string,
  init: RequestInit | undefined,
  fetcher: typeof fetch,
  base: string,
  timeoutMs = 2500,
): Promise<Response | undefined> {
  try {
    return await fetcher(`${base}${path}`, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch {
    return undefined;
  }
}

/** True once a refresh reached the local server: it then knows which user folders exist. */
let serverSeen = false;

/** Whether the local server answered the last refresh (its folder list is then authoritative). */
export function serverAnswered(): boolean {
  return serverSeen;
}

/** Re-reads `content/user/` from the local server, replacing the live folders. */
export async function refreshLive(
  fetcher: typeof fetch = fetch,
  base: string = serverBase(),
): Promise<RefreshResult> {
  const res = await call("/api/scenarios", undefined, fetcher, base);
  if (!res?.ok) {
    serverSeen = false;
    return {
      server: false,
      message:
        "The local server is not running, so only the scenarios built into this file and the ones " +
        "saved in this browser are listed. Run `npm run dev` (hot reload) or `npm run serve` to " +
        "read and write content/user/ directly; no rebuild is needed for scenario files.",
    };
  }
  const body = (await res.json().catch(() => undefined)) as
    { folders?: ServerFolder[] } | undefined;
  serverSeen = true;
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

/** Bytes as base64 (for the local server's JSON body). */
export function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

/**
 * Writes files into `content/user/<name>/` through the local server and re-reads the folder list.
 * False when the server is not running or refuses.
 */
export async function writeLiveFolder(
  id: string,
  files: Readonly<Record<string, string>>,
  assets: Readonly<Record<string, string>> = {},
  fetcher: typeof fetch = fetch,
  base: string = serverBase(),
): Promise<boolean> {
  const name = id.replace(/^user\//, "");
  const res = await call(
    `/api/scenarios/${encodeURIComponent(name)}`,
    {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ files, assets }),
    },
    fetcher,
    base,
    30_000,
  );
  if (!res?.ok) return false;
  await refreshLive(fetcher, base);
  return true;
}

/** How a delete went: done, no server to ask, or the server could not remove everything. */
export type DeleteResult =
  | { readonly status: "deleted" | "no-server" }
  | { readonly status: "failed"; readonly message: string };

/** Deletes a user scenario folder, with everything in it, through the local server. */
export async function deleteLiveFolder(
  id: string,
  fetcher: typeof fetch = fetch,
  base: string = serverBase(),
): Promise<DeleteResult> {
  const name = id.replace(/^user\//, "");
  const res = await call(
    `/api/scenarios/${encodeURIComponent(name)}`,
    { method: "DELETE" },
    fetcher,
    base,
  );
  if (!res) return { status: "no-server" };
  if (!res.ok) {
    const body = (await res.json().catch(() => undefined)) as { error?: string } | undefined;
    return { status: "failed", message: body?.error ?? `The server refused to delete ${name}.` };
  }
  live.delete(id);
  return { status: "deleted" };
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
