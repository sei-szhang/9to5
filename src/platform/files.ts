import type { FilePort } from "../core";

/** Browser {@link FilePort}: downloads through an anchor, opens through a file input. */
export class BrowserFiles implements FilePort {
  /** Offers the data as a download. */
  saveFile(name: string, data: Blob): Promise<void> {
    const url = URL.createObjectURL(data);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 0);
    return Promise.resolve();
  }

  /** Shows the file picker; resolves undefined when the user cancels. */
  openFile(accept: readonly string[]): Promise<File | undefined> {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = accept.join(",");
      input.addEventListener("change", () => {
        resolve(input.files?.[0]);
      });
      input.addEventListener("cancel", () => {
        resolve(undefined);
      });
      input.click();
    });
  }
}
