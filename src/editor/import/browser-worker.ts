import ImporterWorker from "../../importer/worker?worker&inline";
import type { WorkerLike } from "./import-service";

/** Starts the importer worker, inlined into the single HTML file (doc 02 §5, ADR-002). */
export function createImporterWorker(): WorkerLike {
  return new ImporterWorker();
}
