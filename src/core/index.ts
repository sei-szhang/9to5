/** Public API of `core`: shared types, schemas, config, logging and ports (doc 02 §3). */
export * from "./result";
export * from "./config/app-config";
export * from "./schema/settings";
export * from "./log/logger";
export type * from "./ports/clock";
export * from "./ports/llm";
export type * from "./ports/storage";
export type * from "./ports/text-recognizer";
export type * from "./types/capabilities";
