/** Public API of `core`: shared types, schemas, math, config, logging and ports (doc 02 §3). */
export * from "./result";
export * from "./config/app-config";
export * from "./schema";
export * from "./geometry";
export * from "./grid";
export * from "./path";
export * from "./rng";
export * from "./events";
export * from "./log/logger";
export type * from "./ports/clock";
export * from "./ports/llm";
export * from "./ports/storage";
export type * from "./ports/files";
export type * from "./ports/blueprint-folder";
export * from "./ports/code-runner";
export type * from "./ports/grader";
export type * from "./ports/text-recognizer";
export type * from "./types/capabilities";
