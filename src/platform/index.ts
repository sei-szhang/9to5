/** Public API of `platform`: browser adapters implementing core ports (doc 02 §3). */
export { SystemClock } from "./clock";
export { randomUnit } from "./random";
export { OpenAiLlmClient, type LlmConnection } from "./llm-openai";
export { IdbStorage } from "./storage-idb";
export { MemoryStorage } from "./storage-memory";
export { BrowserFiles } from "./files";
export { PageRecord, watchPage } from "./page-record";
export { probeCapabilities } from "./capabilities";

export { openDatabase, requestToPromise } from "./idb";
export { clearPageData, SPIKES_DB } from "./local-data";
export { downloadBytes } from "./asset-download";
