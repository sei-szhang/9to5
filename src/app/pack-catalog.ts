import { signal, type ReadonlySignal } from "@preact/signals";
import type { CodeRunnerPort, Logger, PackSummary, StoragePort } from "../core";
import { loadPackText, toStoredPack, type ContentPack, type ValidationResult } from "../content";
import samplePackJson from "../../content/sample-engineering.9to5pack.json";

/** The pack shipped inside 9to5.html (FR-CNT-02). Validated in CI by the content tests. */
const BUNDLED: readonly ContentPack[] = [samplePackJson as ContentPack];

/** Outcome of importing a pack file. */
export interface PackImportResult {
  readonly validation: ValidationResult;
  /** True when the pack was valid and stored. */
  readonly stored: boolean;
  /** Set when a valid pack could not be stored (e.g. its ID belongs to a bundled pack). */
  readonly refusal?: string;
}

/** Lists bundled and imported content packs and imports new ones after validation. */
export class PackCatalog {
  private readonly list = signal<readonly PackSummary[]>([]);

  constructor(
    private readonly storage: StoragePort,
    private readonly codeRunner: CodeRunnerPort,
    private readonly logger: Logger,
  ) {}

  /** Bundled packs first, then imported packs by ID. */
  get packs(): ReadonlySignal<readonly PackSummary[]> {
    return this.list;
  }

  /** Reloads the imported packs from storage. */
  async refresh(): Promise<void> {
    const bundled = BUNDLED.map((p) => ({
      id: p.id,
      version: p.version,
      title: p.title,
      bundled: true,
    }));
    this.list.value = [...bundled, ...(await this.storage.listPacks())];
  }

  /** Validates pack text (running its code in the sandbox) and stores it when valid. */
  async importText(text: string, importedAt: string): Promise<PackImportResult> {
    const validation = await loadPackText(text, { codeRunner: this.codeRunner });
    const pack = validation.pack;
    if (!pack || validation.errors.length > 0) {
      this.logger.warn("content", `Pack rejected with ${validation.errors.length} errors.`);
      return { validation, stored: false };
    }
    if (BUNDLED.some((b) => b.id === pack.id)) {
      return {
        validation,
        stored: false,
        refusal: `The ID "${pack.id}" belongs to a bundled pack.`,
      };
    }
    await this.storage.savePack(toStoredPack(validation, importedAt));
    this.logger.info("content", `Imported pack ${pack.id} ${pack.version}.`);
    await this.refresh();
    return { validation, stored: true };
  }

  /** Removes an imported pack. Bundled packs cannot be removed. */
  async remove(id: string): Promise<void> {
    if (BUNDLED.some((b) => b.id === id)) return;
    await this.storage.deletePack(id);
    this.logger.info("content", `Removed pack ${id}.`);
    await this.refresh();
  }

  /** Loads a pack by ID from the bundle or storage. */
  async get(id: string): Promise<ContentPack | undefined> {
    const bundled = BUNDLED.find((b) => b.id === id);
    if (bundled) return bundled;
    try {
      return (await this.storage.loadPack(id)).data as ContentPack;
    } catch {
      return undefined;
    }
  }
}
