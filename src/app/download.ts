/** Saves text as a download. Replaced by `FilePort` in M2. */
export function downloadText(fileName: string, text: string, type = "text/plain"): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}

/** Saves bytes as a download (a zip of a scenario folder). */
export function downloadBytes(fileName: string, data: Uint8Array, type: string): void {
  const url = URL.createObjectURL(new Blob([data.slice().buffer], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}
