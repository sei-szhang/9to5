/** Public API of `platform`: browser adapters implementing core ports (doc 02 §3). */
export { SystemClock } from "./clock";
export { OpenAiLlmClient, normalizeBaseUrl, type LlmConnection } from "./llm-openai";
export { IdbStorage } from "./storage-idb";
export { MemoryStorage } from "./storage-memory";
export { probeCapabilities } from "./capabilities";
export { classifyRenderer } from "./capability-rules";
export { TesseractRecognizer } from "./ocr-tesseract";
export { openDatabase, requestToPromise } from "./idb";
