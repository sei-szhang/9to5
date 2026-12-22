import { computed, signal, type ReadonlySignal } from "@preact/signals";
import { defaultSettings, type Logger, type Settings, type StoragePort } from "../core";

/** Holds the saved settings and keeps the API key out of the log (NFR-SEC-02). */
export class SettingsController {
  private readonly current = signal<Settings>(defaultSettings());

  private readonly draft = signal<Settings | undefined>(undefined);
  private readonly display = computed(() => this.draft.value ?? this.current.value);

  constructor(
    private readonly storage: StoragePort,
    private readonly logger: Logger,
  ) {}

  /** The last saved settings. */
  get settings(): ReadonlySignal<Settings> {
    return this.current;
  }

  /** What the screen shows: the draft being previewed, or else the saved settings. */
  get shown(): ReadonlySignal<Settings> {
    return this.display;
  }

  /** Shows an unsaved draft's display settings; `undefined` goes back to the saved ones. */
  preview(draft: Settings | undefined): void {
    this.draft.value = draft;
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
