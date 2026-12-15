import type { BlueprintFolderInfo, BlueprintFolderPort } from "../../src/core";

/** {@link BlueprintFolderPort} backed by an in-memory list of files. */
export class MemoryBlueprintFolder implements BlueprintFolderPort {
  readonly supported = true;
  folder: { info: BlueprintFolderInfo; files: File[] } | undefined;
  /** What the next `choose()` picks; undefined simulates a cancelled picker. */
  nextChoice: { info: BlueprintFolderInfo; files: File[] } | undefined;

  /** Returns the remembered folder. */
  current(): Promise<BlueprintFolderInfo | undefined> {
    return Promise.resolve(this.folder?.info);
  }

  /** Takes `nextChoice`. */
  choose(): Promise<BlueprintFolderInfo | undefined> {
    if (this.nextChoice) this.folder = this.nextChoice;
    this.nextChoice = undefined;
    return Promise.resolve(this.folder?.info);
  }

  /** Returns the folder's files when access is granted. */
  listImages(): Promise<File[]> {
    const granted = this.folder?.info.permission === "granted";
    return Promise.resolve(granted ? [...(this.folder?.files ?? [])] : []);
  }

  /** Clears the folder. */
  forget(): Promise<void> {
    this.folder = undefined;
    return Promise.resolve();
  }
}
