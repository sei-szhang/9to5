import type { FilePort } from "../../src/core";

/** {@link FilePort} that records saved files and returns a queued file on open. */
export class MemoryFiles implements FilePort {
  readonly saved: { name: string; data: Blob }[] = [];
  next: File | undefined;

  /** Records the file. */
  saveFile(name: string, data: Blob): Promise<void> {
    this.saved.push({ name, data });
    return Promise.resolve();
  }

  /** Returns the queued file once. */
  openFile(): Promise<File | undefined> {
    const file = this.next;
    this.next = undefined;
    return Promise.resolve(file);
  }
}
