/** Tries of one download, with a short wait before each new one. */
const TRIES = 3;
const WAIT_MS = 500;

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

async function attempt(url: string): Promise<Uint8Array | undefined> {
  try {
    const response = await fetch(url);
    return response.ok ? new Uint8Array(await response.arrayBuffer()) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The bytes of a file beside the page (the hosted version, SCR-2550). A download that fails in the
 * middle of a visit is tried again; after the last try the error says what to do.
 */
export async function downloadBytes(url: string): Promise<Uint8Array> {
  for (let tries = 1; tries <= TRIES; tries += 1) {
    const bytes = await attempt(url);
    if (bytes) return bytes;
    if (tries < TRIES) await pause(WAIT_MS * tries);
  }
  throw new Error("Download failed. Check your connection, then reload the page.");
}
