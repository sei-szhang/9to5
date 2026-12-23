/**
 * The web version's songs (SCR-1280). The single file holds every sound as a data URL. In the web
 * build, the one published on GitHub Pages, a long one is a file beside the page instead, and its
 * "URL" is a relative path ending in `#<size in bytes>`.
 */
export function isSongUrl(url: string): boolean {
  return !url.startsWith("data:");
}

/** The size of a song file in bytes, as the build noted it. */
export function songSize(url: string): number {
  return Number(url.slice(url.indexOf("#") + 1)) || 0;
}

const loading = new Map<string, Promise<Uint8Array | undefined>>();
const ready = new Map<string, string>();

async function download(url: string): Promise<Uint8Array | undefined> {
  try {
    const response = await fetch(url);
    return response.ok ? new Uint8Array(await response.arrayBuffer()) : undefined;
  } catch {
    return undefined;
  }
}

/** A song's bytes, downloaded once; undefined when it cannot be, and then tried again next time. */
export function fetchSong(url: string): Promise<Uint8Array | undefined> {
  let found = loading.get(url);
  if (!found) {
    found = download(url).then((bytes) => {
      if (!bytes) loading.delete(url);
      else if (typeof URL.createObjectURL === "function")
        ready.set(url, URL.createObjectURL(new Blob([bytes.slice()], { type: "audio/mpeg" })));
      return bytes;
    });
    loading.set(url, found);
  }
  return found;
}

/** What an audio element should play: the downloaded copy when there is one, else the URL. */
export function songSource(url: string): string {
  return ready.get(url) ?? url;
}
