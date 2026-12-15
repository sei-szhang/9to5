import type { BlueprintFolderInfo, BlueprintFolderPort, FolderPermission, Logger } from "../core";
import { compareBlueprintNames, isBlueprintImageName } from "./blueprint-rules";
import { idbGet, idbWrite, openDatabase } from "./idb";

/**
 * Separate database for browser-only handles. Handles are not app data: they are never exported,
 * validated or migrated, so they stay out of `StoragePort` (D-033).
 */
const HANDLE_DB = { name: "nine-to-five-handles", version: 1, store: "handles" } as const;
const FOLDER_KEY = "blueprint-folder";

/** The File System Access API members used here (not yet in TypeScript's DOM library). */
interface DirectoryHandle {
  readonly kind: "directory";
  readonly name: string;
  queryPermission(options: { mode: "read" }): Promise<PermissionState>;
  requestPermission(options: { mode: "read" }): Promise<PermissionState>;
  values(): AsyncIterable<{ kind: "file" | "directory"; name: string } & FileLike>;
}
interface FileLike {
  getFile?: () => Promise<File>;
}
type DirectoryPicker = (options: { id: string; mode: "read" }) => Promise<DirectoryHandle>;

/** Browser {@link BlueprintFolderPort}: a directory handle kept in IndexedDB. */
export class BrowserBlueprintFolder implements BlueprintFolderPort {
  readonly supported: boolean;
  private dbPromise: Promise<IDBDatabase> | undefined;

  constructor(private readonly logger: Logger) {
    this.supported = typeof picker() === "function";
  }

  /** Reads the remembered handle and its permission without prompting. */
  async current(): Promise<BlueprintFolderInfo | undefined> {
    const handle = await this.handle();
    if (!handle) return undefined;
    return { name: handle.name, permission: toPermission(await handle.queryPermission(READ)) };
  }

  /** Shows the directory picker and stores the handle. */
  async choose(): Promise<BlueprintFolderInfo | undefined> {
    const show = picker();
    if (!show) return undefined;
    let handle: DirectoryHandle;
    try {
      handle = await show({ id: "9to5-blueprints", mode: "read" });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return undefined;
      throw error;
    }
    const db = await this.db();
    await idbWrite(db, HANDLE_DB.store, (s) => s.put(handle, FOLDER_KEY));
    this.logger.info("files", `Blueprint folder set to "${handle.name}".`);
    return { name: handle.name, permission: toPermission(await handle.queryPermission(READ)) };
  }

  /** Lists screenshots in the folder, asking for read access again when needed. */
  async listImages(): Promise<File[]> {
    const handle = await this.handle();
    if (!handle) return [];
    let state = await handle.queryPermission(READ);
    if (state === "prompt") state = await handle.requestPermission(READ);
    if (state !== "granted") {
      this.logger.warn("files", `Read access to "${handle.name}" was not granted.`);
      return [];
    }
    const files: File[] = [];
    for await (const entry of handle.values()) {
      if (entry.kind === "file" && isBlueprintImageName(entry.name) && entry.getFile)
        files.push(await entry.getFile());
    }
    return files.sort((a, b) => compareBlueprintNames(a.name, b.name));
  }

  /** Removes the stored handle. */
  async forget(): Promise<void> {
    const db = await this.db();
    await idbWrite(db, HANDLE_DB.store, (s) => s.delete(FOLDER_KEY));
    this.logger.info("files", "Blueprint folder forgotten.");
  }

  private async handle(): Promise<DirectoryHandle | undefined> {
    if (!this.supported) return undefined;
    const value = await idbGet(await this.db(), HANDLE_DB.store, FOLDER_KEY);
    return isDirectoryHandle(value) ? value : undefined;
  }

  private db(): Promise<IDBDatabase> {
    this.dbPromise ??= openDatabase(HANDLE_DB.name, HANDLE_DB.version, (db) => {
      if (!db.objectStoreNames.contains(HANDLE_DB.store)) db.createObjectStore(HANDLE_DB.store);
    });
    return this.dbPromise;
  }
}

const READ = { mode: "read" } as const;

function picker(): DirectoryPicker | undefined {
  const candidate = (globalThis as { showDirectoryPicker?: DirectoryPicker }).showDirectoryPicker;
  return typeof candidate === "function" ? candidate : undefined;
}

function isDirectoryHandle(value: unknown): value is DirectoryHandle {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { kind?: unknown }).kind === "directory" &&
    typeof (value as { queryPermission?: unknown }).queryPermission === "function"
  );
}

function toPermission(state: PermissionState): FolderPermission {
  return state === "granted" ? "granted" : state === "denied" ? "denied" : "prompt";
}
