import {
  APP_CONFIG,
  Logger,
  logLine,
  type CapabilityReport,
  type FilePort,
  type LlmPort,
  type StoragePort,
} from "../core";
import {
  BrowserFiles,
  PageRecord,
  IdbStorage,
  type LlmConnection,
  MemoryStorage,
  OpenAiLlmClient,
  SystemClock,
  probeCapabilities,
  watchPage,
} from "../platform";
import { ModalStore, StatusStore } from "../ui";
import { SettingsController } from "./settings-controller";

/** Everything the screens need, created once and injected (doc 02 §3, ADR-005). */
export interface AppServices {
  readonly logger: Logger;
  readonly storage: StoragePort;
  readonly settings: SettingsController;
  readonly llm: LlmPort;
  /** Client for unsaved connection values, used by "Test connection" in Settings. */
  readonly llmFor: (connection: LlmConnection) => LlmPort;
  readonly probeCapabilities: () => Promise<CapabilityReport>;
  readonly files: FilePort;
  readonly status: StatusStore;
  readonly modals: ModalStore;
  /** True when IndexedDB failed and settings live only in memory (SP-2 fallback). */
  readonly storageVolatile: boolean;
  /** What the next page would find if this one crashed. */
  readonly page: PageRecord;
  /** The page before this one stopped while the office loaded, so quality was put on Low. */
  readonly loweredQuality: boolean;
}

/** Creates adapters and stores. The only place that knows concrete implementations. */
export async function createServices(): Promise<AppServices> {
  const logger = new Logger(
    new SystemClock(),
    APP_CONFIG.logRingSize,
    () => performance.timeOrigin + performance.now(),
  );
  const page = keepRecord(logger);
  logger.info(
    "app",
    `9to5 ${__APP_VERSION__} (${__BUILD_HASH__}) starting from ${location.protocol}`,
  );
  const { storage, volatile } = await openStorage(logger);
  const settings = new SettingsController(storage, logger);
  await settings.load();
  const loweredQuality = await lowerAfterCrash(page, settings, logger);
  const llm = new OpenAiLlmClient(() => settings.settings.value.llm);
  return {
    logger,
    storage,
    settings,
    llm,
    llmFor: (connection) => new OpenAiLlmClient(() => connection),
    probeCapabilities,
    files: new BrowserFiles(),
    status: new StatusStore(APP_CONFIG),
    modals: new ModalStore(),
    storageVolatile: volatile,
    page,
    loweredQuality,
  };
}

/**
 * Copies the log to where a crash of the page cannot take it, and puts the end of the log of a page
 * that crashed at the start of this one (SCR-2380). Debug lines hold chat texts and stay out.
 */
function keepRecord(logger: Logger): PageRecord {
  const page = new PageRecord();
  watchPage(page);
  logger.subscribe((entry) => {
    if (entry.level !== "debug") page.add(logLine(entry));
  });
  if (page.stopped) {
    const { lines, loading } = page.stopped;
    const when = loading === undefined ? "" : ` while loading the office, at "${loading}"`;
    logger.warn("app", `The page stopped without closing${when}. The end of its log:`);
    // Its own lines only: what it had copied from the page before it is left behind.
    const own = lines.filter((line) => !line.includes(`] ${EARLIER}`));
    for (const line of own) logger.info("app", `${EARLIER}${line}`);
  }
  return page;
}

/** Marks a log line copied from the page before. */
const EARLIER = "| ";

/**
 * A phone that ran out of memory while the office loaded would do so again, and after the second
 * time its browser gives up on the page. So the next page loads on Low (SCR-2381).
 */
async function lowerAfterCrash(
  page: PageRecord,
  settings: SettingsController,
  logger: Logger,
): Promise<boolean> {
  const now = settings.settings.value;
  if (page.stopped?.loading === undefined || now.graphics.quality === "low") return false;
  logger.warn("app", `Graphics quality goes from ${now.graphics.quality} to low.`);
  await settings
    .save({ ...now, graphics: { ...now.graphics, quality: "low" } })
    .catch((error: unknown) => {
      logger.warn("app", `The quality was not saved: ${String(error)}`);
    });
  return true;
}

/** Uses IndexedDB when it works; otherwise memory, with a warning (FR-PLT-04). */
async function openStorage(logger: Logger): Promise<{ storage: StoragePort; volatile: boolean }> {
  const idb = new IdbStorage(logger);
  try {
    await idb.getSettings();
    return { storage: idb, volatile: false };
  } catch (error) {
    logger.warn("storage", `IndexedDB unavailable, using memory only: ${String(error)}`);
    return { storage: new MemoryStorage(), volatile: true };
  }
}
