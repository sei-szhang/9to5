import {
  LlmError,
  type LlmHealth,
  type LlmPort,
  type LlmRequest,
  type LlmResponse,
} from "../../src/core";

/** Scripted reply: text, an error, or a never-resolving request (until aborted). */
export type FakeReply = { text: string } | { error: LlmError } | { hang: true };

/** {@link LlmPort} with scripted replies, for tests (doc 10 §3). */
export class FakeLlm implements LlmPort {
  readonly requests: LlmRequest[] = [];
  private readonly replies: FakeReply[];

  constructor(
    replies: FakeReply[] = [],
    private readonly health: LlmHealth = {
      ok: true,
      latencyMs: 1,
      models: ["fake"],
      modelAvailable: true,
      method: "models",
    },
  ) {
    this.replies = [...replies];
  }

  /** Returns the scripted health. */
  testConnection(): Promise<LlmHealth> {
    return Promise.resolve(this.health);
  }

  /** Returns the scripted health's models, or fails like it. */
  listModels(): Promise<readonly string[]> {
    return this.health.ok
      ? Promise.resolve(this.health.models)
      : Promise.reject(new LlmError(this.health.kind, this.health.message));
  }

  /** Returns the next scripted reply. */
  complete(request: LlmRequest, signal?: AbortSignal): Promise<LlmResponse> {
    this.requests.push(request);
    const reply = this.replies.shift() ?? { text: "" };
    if ("text" in reply) return Promise.resolve({ text: reply.text, latencyMs: 1 });
    if ("error" in reply) return Promise.reject(reply.error);
    return new Promise((_resolve, reject) => {
      signal?.addEventListener("abort", () => {
        reject(new LlmError("aborted", "aborted"));
      });
    });
  }
}
