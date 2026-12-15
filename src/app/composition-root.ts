import {
  APP_CONFIG,
  Logger,
  type BlueprintFolderPort,
  type CapabilityReport,
  type CodeRunnerPort,
  type FilePort,
  type LlmPort,
  type StoragePort,
} from "../core";
import {
  BrowserBlueprintFolder,
  BrowserFiles,
  IdbStorage,
  type LlmConnection,
  MemoryStorage,
  OpenAiLlmClient,
  SystemClock,
  TesseractRecognizer,
  WorkerCodeRunner,
  probeCapabilities,
} from "../platform";
import { ModalStore, StatusStore } from "../ui";
import { PackCatalog } from "./pack-catalog";
import { SettingsController } from "./settings-controller";

/** Everything the screens need, created once and injected (doc 02 §3, ADR-005). */
export interface AppServices {
  readonly logger: Logger;
  readonly storage: StoragePort;
  readonly settings: SettingsController;
  readonly llm: LlmPort;
  /** Client for unsaved connection values, used by "Test connection" in Settings. */
  readonly llmFor: (connection: LlmConnection) => LlmPort;
  /** Created on first use: OCR is heavy and only the importer and SP-1 need it. */
  readonly ocr: () => TesseractRecognizer;
  readonly probeCapabilities: () => Promise<CapabilityReport>;
  readonly files: FilePort;
  /** Remembered folder of floor plan screenshots outside the app (SCR-013). */
  readonly blueprints: BlueprintFolderPort;
  /** Sandboxed JavaScript runner (ADR-014), used by the content validator. */
  readonly codeRunner: CodeRunnerPort;
  /** Bundled and imported content packs (FR-CNT-02). */
  readonly packs: PackCatalog;
  readonly status: StatusStore;
  readonly modals: ModalStore;
  /** True when IndexedDB failed and settings live only in memory (SP-2 fallback). */
  readonly storageVolatile: boolean;
}

/** Creates adapters and stores. The only place that knows concrete implementations. */
export async function createServices(): Promise<AppServices> {
  const logger = new Logger(new SystemClock(), APP_CONFIG.logRingSize);
  logger.info(
    "app",
    `9to5 ${__APP_VERSION__} (${__BUILD_HASH__}) starting from ${location.protocol}`,
  );
  const { storage, volatile } = await openStorage(logger);
  const settings = new SettingsController(storage, logger);
  await settings.load();
  const llm = new OpenAiLlmClient(() => settings.settings.value.llm);
  const codeRunner = new WorkerCodeRunner();
  const packs = new PackCatalog(storage, codeRunner, logger);
  await packs.refresh();
  let recognizer: TesseractRecognizer | undefined;
  return {
    logger,
    storage,
    settings,
    llm,
    llmFor: (connection) => new OpenAiLlmClient(() => connection),
    ocr: () => (recognizer ??= new TesseractRecognizer(logger)),
    probeCapabilities,
    files: new BrowserFiles(),
    blueprints: new BrowserBlueprintFolder(logger),
    codeRunner,
    packs,
    status: new StatusStore(APP_CONFIG),
    modals: new ModalStore(),
    storageVolatile: volatile,
  };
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
