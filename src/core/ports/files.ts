/** Saves and opens user files (doc 02 §4). */
export interface FilePort {
  /** Offers `data` as a download named `name`. */
  saveFile(name: string, data: Blob): Promise<void>;
  /** Lets the user pick a file; resolves undefined when cancelled. `accept` lists extensions or MIME types. */
  openFile(accept: readonly string[]): Promise<File | undefined>;
}
