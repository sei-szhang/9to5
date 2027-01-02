import {
  LLM_CONFIG,
  LlmError,
  type LlmHealth,
  type LlmPort,
  type LlmRequest,
  type LlmResponse,
} from "../core";

/** Connection settings read on every call, so Settings changes apply immediately. */
export interface LlmConnection {
  readonly endpoint: string;
  readonly model: string;
  readonly apiKey: string;
  readonly timeoutMs: number;
}

/** Injected `fetch` and time source, for tests. */
export interface LlmClientDeps {
  readonly fetch: typeof fetch;
  readonly now: () => number;
}

const KNOWN_SUFFIXES = ["/chat/completions", "/models"];

/** Normalizes a base URL: trims, drops trailing slashes and a pasted endpoint path. */
export function normalizeBaseUrl(endpoint: string): string {
  let base = endpoint.trim().replace(/\/+$/, "");
  for (const suffix of KNOWN_SUFFIXES) {
    if (base.toLowerCase().endsWith(suffix)) {
      base = base.slice(0, -suffix.length);
    }
  }
  return base;
}

/** OpenAI-compatible chat completions client (FR-PLT-02), e.g. for Open WebUI. */
export class OpenAiLlmClient implements LlmPort {
  constructor(
    private readonly connection: () => LlmConnection,
    private readonly deps: LlmClientDeps = {
      fetch: (input, init) => fetch(input, init),
      now: () => performance.now(),
    },
  ) {}

  /** Lists models; falls back to a tiny completion when the endpoint has no model list. */
  async testConnection(signal?: AbortSignal): Promise<LlmHealth> {
    const conn = this.connection();
    if (conn.endpoint.trim() === "") {
      return { ok: false, kind: "not-configured", message: "No LLM endpoint is configured." };
    }
    const started = this.deps.now();
    try {
      const response = await this.request(conn, "/models", { method: "GET" }, signal);
      if (response.status === 404 || response.status === 405) {
        return await this.testWithCompletion(signal);
      }
      await assertOk(response);
      const models = parseModelIds(await readJson(response));
      return {
        ok: true,
        latencyMs: this.deps.now() - started,
        models,
        modelAvailable: models.length === 0 || conn.model === "" || models.includes(conn.model),
        method: "models",
      };
    } catch (error) {
      return toFailure(error);
    }
  }

  async listModels(signal?: AbortSignal): Promise<readonly string[]> {
    const conn = this.configured();
    const response = await this.request(conn, "/models", { method: "GET" }, signal);
    await assertOk(response);
    return parseModelIds(await readJson(response));
  }

  /** Sends a non-streaming chat completion request. Throws {@link LlmError} on failure. */
  async complete(request: LlmRequest, signal?: AbortSignal): Promise<LlmResponse> {
    const conn = this.configured();
    const started = this.deps.now();
    const body = completionBody(conn.model, request);
    const response = await this.request(
      conn,
      "/chat/completions",
      { method: "POST", body: JSON.stringify(body) },
      signal,
    );
    await assertOk(response);
    const text = parseCompletionText(await readJson(response));
    return { text, latencyMs: this.deps.now() - started };
  }

  /** The current connection. Throws when no endpoint is set. */
  private configured(): LlmConnection {
    const conn = this.connection();
    if (conn.endpoint.trim() === "") {
      throw new LlmError("not-configured", "No LLM endpoint is configured.");
    }
    return conn;
  }

  private async testWithCompletion(signal?: AbortSignal): Promise<LlmHealth> {
    const started = this.deps.now();
    await this.complete(
      {
        messages: [{ role: "user", content: LLM_CONFIG.probePrompt }],
        maxTokens: LLM_CONFIG.probeMaxTokens,
      },
      signal,
    );
    return {
      ok: true,
      latencyMs: this.deps.now() - started,
      models: [],
      modelAvailable: true,
      method: "completion",
    };
  }

  private async request(
    conn: LlmConnection,
    path: string,
    init: RequestInit,
    signal?: AbortSignal,
  ): Promise<Response> {
    const timeout = new AbortController();
    const timer = setTimeout(() => {
      timeout.abort();
    }, conn.timeoutMs);
    const signals = signal ? [timeout.signal, signal] : [timeout.signal];
    const headers = requestHeaders(conn.apiKey, init.body !== undefined);
    try {
      return await this.deps.fetch(normalizeBaseUrl(conn.endpoint) + path, {
        ...init,
        headers,
        credentials: "omit",
        signal: AbortSignal.any(signals),
      });
    } catch (error) {
      if (signal?.aborted) throw new LlmError("aborted", "The request was cancelled.");
      if (timeout.signal.aborted) {
        throw new LlmError("timeout", `No response within ${conn.timeoutMs} ms.`);
      }
      throw unreachable(error);
    } finally {
      clearTimeout(timer);
    }
  }
}

function requestHeaders(apiKey: string, hasBody: boolean): Record<string, string> {
  return {
    Accept: "application/json",
    ...(hasBody ? { "Content-Type": "application/json" } : {}),
    ...(apiKey === "" ? {} : { Authorization: `Bearer ${apiKey}` }),
  };
}

function completionBody(model: string, request: LlmRequest): Record<string, unknown> {
  return {
    model,
    messages: request.messages,
    stream: false,
    ...(request.temperature === undefined ? {} : { temperature: request.temperature }),
    ...(request.maxTokens === undefined ? {} : { max_tokens: request.maxTokens }),
  };
}

function unreachable(error: unknown): LlmError {
  return new LlmError(
    "network",
    "The endpoint could not be reached. Check the URL, that the server is running, and that it " +
      "allows cross-origin requests (CORS) from this page" +
      (error instanceof Error ? ` (${error.message}).` : "."),
  );
}

async function assertOk(response: Response): Promise<void> {
  if (response.ok) return;
  if (response.status === 401 || response.status === 403) {
    throw new LlmError(
      "auth",
      `The endpoint rejected the API key (HTTP ${response.status}).`,
      response.status,
    );
  }
  const detail = (await response.text().catch(() => "")).slice(0, 200);
  throw new LlmError(
    "http",
    `HTTP ${response.status}${detail ? `: ${detail}` : ""}`,
    response.status,
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new LlmError("bad-response", "The endpoint did not return JSON.");
  }
}

/** Extracts model ids from an OpenAI `/models` response (`{ data: [{ id }] }`). */
export function parseModelIds(json: unknown): string[] {
  if (!isRecord(json) || !Array.isArray(json.data)) {
    throw new LlmError("bad-response", "Unexpected /models response shape.");
  }
  return json.data
    .map((item: unknown) => (isRecord(item) && typeof item.id === "string" ? item.id : null))
    .filter((id): id is string => id !== null)
    .sort();
}

/** Extracts the first choice's message text from a chat completion response. */
export function parseCompletionText(json: unknown): string {
  if (isRecord(json) && Array.isArray(json.choices)) {
    const first: unknown = json.choices[0];
    if (isRecord(first) && isRecord(first.message) && typeof first.message.content === "string") {
      return first.message.content;
    }
  }
  throw new LlmError("bad-response", "Unexpected chat completion response shape.");
}

function toFailure(error: unknown): LlmHealth {
  if (error instanceof LlmError) {
    return {
      ok: false,
      kind: error.kind,
      message: error.message,
      ...(error.status === undefined ? {} : { status: error.status }),
    };
  }
  return { ok: false, kind: "bad-response", message: String(error) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
