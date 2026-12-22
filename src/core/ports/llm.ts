/** One chat message for an OpenAI-compatible endpoint. */
export interface LlmMessage {
  readonly role: "system" | "user" | "assistant";
  readonly content: string;
}

/** Chat completion request (FR-PLT-02). */
export interface LlmRequest {
  readonly messages: readonly LlmMessage[];
  readonly temperature?: number;
  readonly maxTokens?: number;
}

/** Chat completion result. */
export interface LlmResponse {
  readonly text: string;
  readonly latencyMs: number;
}

/** Why a connection test or request failed. */
export type LlmFailureKind =
  "not-configured" | "network" | "timeout" | "http" | "auth" | "bad-response" | "aborted";

/** Outcome of "test connection" (FR-PLT-01, spike SP-3). */
export type LlmHealth =
  | {
      readonly ok: true;
      readonly latencyMs: number;
      readonly models: readonly string[];
      /** True when the configured model is listed, or when the endpoint lists no models. */
      readonly modelAvailable: boolean;
      readonly method: "models" | "completion";
    }
  | {
      readonly ok: false;
      readonly kind: LlmFailureKind;
      readonly message: string;
      readonly status?: number;
    };

/** Thrown by {@link LlmPort.complete} for expected request failures. */
export class LlmError extends Error {
  constructor(
    readonly kind: LlmFailureKind,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

/** OpenAI-compatible chat completion client. Phase 1 uses `testConnection` only (doc 02 §4). */
export interface LlmPort {
  testConnection(signal?: AbortSignal): Promise<LlmHealth>;
  /** Model ids the endpoint offers, sorted. Throws {@link LlmError} when it can't list them. */
  listModels(signal?: AbortSignal): Promise<readonly string[]>;
  complete(request: LlmRequest, signal?: AbortSignal): Promise<LlmResponse>;
}
