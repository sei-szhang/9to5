import { signal } from "@preact/signals";
import type { StoragePort } from "../../../core";
import { userRoot, type DirEntry } from "../user-folder";
import { PROGRESS_FILE, type WorldProgress, emptyProgress, parseProgress } from "./record";

/** Counts the saves, so that a list showing progress reads it again after a late one. */
export const progressSaved = signal(0);

/** Key prefix of a world's progress in the blob store. */
export const PROGRESS_PREFIX = "progress:";
const key = (id: string): string => `${PROGRESS_PREFIX}${id}`;

/** Where progress of world `id` is kept: the folder on disk, or this browser. */
async function onDisk(id: string): Promise<{ root: DirEntry; name: string } | undefined> {
  const root = userRoot();
  if (!root || !id.startsWith("user/")) return undefined;
  const name = id.slice("user/".length);
  try {
    await root.getDirectoryHandle(name);
    return { root, name };
  } catch {
    return undefined;
  }
}

/** Reads the progress of world `id` (empty when none was saved or storage fails). */
export async function loadProgress(storage: StoragePort, id: string): Promise<WorldProgress> {
  try {
    const disk = await onDisk(id);
    if (disk) {
      const dir = await disk.root.getDirectoryHandle(disk.name);
      try {
        const file = await (await dir.getFileHandle(PROGRESS_FILE)).getFile();
        return parseProgress(await file.text());
      } catch {
        return emptyProgress();
      }
    }
    return parseProgress(await (await storage.getImage(key(id)))?.text());
  } catch {
    return emptyProgress();
  }
}

/** Saves progress; returns false when nothing could be written (the play goes on without it). */
export async function saveProgress(
  storage: StoragePort,
  id: string,
  p: WorldProgress,
): Promise<boolean> {
  const text = JSON.stringify(p);
  try {
    const disk = await onDisk(id);
    if (disk) {
      const dir = await disk.root.getDirectoryHandle(disk.name);
      const out = await (await dir.getFileHandle(PROGRESS_FILE, { create: true })).createWritable();
      await out.write(text);
      await out.close();
    } else {
      await storage.putImage(key(id), new Blob([text], { type: "application/json" }));
    }
    progressSaved.value = progressSaved.peek() + 1;
    return true;
  } catch {
    return false;
  }
}

/** Reads, changes and saves progress in one step; returns the new progress. */
export async function updateProgress(
  storage: StoragePort,
  id: string,
  change: (p: WorldProgress) => WorldProgress,
): Promise<{ readonly progress: WorldProgress; readonly saved: boolean }> {
  const progress = change(await loadProgress(storage, id));
  return { progress, saved: await saveProgress(storage, id, progress) };
}

/**
 * Removes the run checkpoints that older versions left in browser storage (SCR-310), and the
 * whole record when nothing else is in it. Files on disk drop theirs the next time they are saved.
 */
export async function dropOldCheckpoints(storage: StoragePort): Promise<void> {
  for (const k of await storage.listImageKeys()) {
    if (!k.startsWith(PROGRESS_PREFIX)) continue;
    const text = await (await storage.getImage(k))?.text();
    if (!text?.includes('"checkpoint":')) continue;
    const next = JSON.stringify(parseProgress(text));
    if (next === JSON.stringify(emptyProgress())) await storage.deleteImage(k);
    else await storage.putImage(k, new Blob([next], { type: "application/json" }));
  }
}
