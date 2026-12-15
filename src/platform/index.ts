/** Public API of `platform`: browser adapters implementing core ports (doc 02 §3). */
export { SystemClock } from "./clock";
export { OpenAiLlmClient, normalizeBaseUrl, type LlmConnection } from "./llm-openai";
export { IdbStorage } from "./storage-idb";
export { MemoryStorage } from "./storage-memory";
export { BrowserFiles } from "./files";
export { BrowserBlueprintFolder } from "./blueprint-folder";
export { WorkerCodeRunner } from "./code-runner";
export { probeCapabilities } from "./capabilities";
export { classifyRenderer } from "./capability-rules";
export { TesseractRecognizer } from "./ocr-tesseract";
export { openDatabase, requestToPromise } from "./idb";
