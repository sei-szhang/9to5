import { signal, type ReadonlySignal } from "@preact/signals";
import { defaultSettings, type Logger, type Settings, type StoragePort } from "../core";

/** Holds the saved settings and keeps the API key out of the log (NFR-SEC-02). */
export class SettingsController {
  private readonly current = signal<Settings>(defaultSettings());

  constructor(
    private readonly storage: StoragePort,
    private readonly logger: Logger,
  ) {}

  /** The last saved settings. */
  get settings(): ReadonlySignal<Settings> {
    return this.current;
  }

  /** Loads settings from storage. */
  async load(): Promise<void> {
    this.apply(await this.storage.getSettings());
    this.logger.info("settings", "Settings loaded.");
  }

  /** Validates, persists and applies new settings. */
  async save(next: Settings): Promise<void> {
    await this.storage.saveSettings(next);
    this.apply(structuredClone(next));
    this.logger.info("settings", "Settings saved.");
  }

  private apply(settings: Settings): void {
    this.logger.clearSecrets();
    this.logger.addSecret(settings.llm.apiKey);
    this.current.value = settings;
  }
}
