import { describe, expect, it, vi } from "vitest";
import { LlmError } from "../core";
import {
  OpenAiLlmClient,
  normalizeBaseUrl,
  parseCompletionText,
  parseModelIds,
  type LlmConnection,
} from "./llm-openai";

const CONN: LlmConnection = {
  endpoint: "http://llm.local:8080/api/",
  model: "gpt-oss-120b",
  apiKey: "sk-test-key",
  timeoutMs: 1_000,
};

/** Builds a client whose fetch returns the queued responses in order. */
function clientWith(responses: (Response | Error)[], conn: LlmConnection = CONN) {
  const fetchFn = vi.fn((..._args: [RequestInfo | URL, RequestInit?]) => {
    const next = responses.shift();
    if (next === undefined) throw new Error("unexpected fetch");
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
  });
  let t = 0;
  const client = new OpenAiLlmClient(() => conn, {
    fetch: fetchFn as unknown as typeof fetch,
    now: () => (t += 10),
  });
  return { client, fetchFn };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("OpenAiLlmClient (FR-PLT-02)", () => {
  it("normalizes base URLs", () => {
    expect(normalizeBaseUrl(" http://x/api/ ")).toBe("http://x/api");
    expect(normalizeBaseUrl("http://x/v1/chat/completions")).toBe("http://x/v1");
    expect(normalizeBaseUrl("http://x/v1/models")).toBe("http://x/v1");
  });

  it("FR-PLT-01 test connection lists models and checks the configured model", async () => {
    const { client, fetchFn } = clientWith([json({ data: [{ id: "b" }, { id: "gpt-oss-120b" }] })]);
    const health = await client.testConnection();
    expect(health).toEqual({
      ok: true,
      latencyMs: 10,
      models: ["b", "gpt-oss-120b"],
      modelAvailable: true,
      method: "models",
    });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe("http://llm.local:8080/api/models");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer sk-test-key");
    expect(init?.credentials).toBe("omit");
  });

  it("lists models, and throws rather than sending a completion when there is no list", async () => {
    const listed = clientWith([json({ data: [{ id: "b" }, { id: "a" }] })]);
    expect(await listed.client.listModels()).toEqual(["a", "b"]);
    const none = clientWith([new Response("", { status: 404 })]);
    await expect(none.client.listModels()).rejects.toBeInstanceOf(LlmError);
    expect(none.fetchFn).toHaveBeenCalledTimes(1);
  });

  it("reports a configured model that the endpoint does not list", async () => {
    const { client } = clientWith([json({ data: [{ id: "other" }] })]);
    const health = await client.testConnection();
    expect(health.ok && health.modelAvailable).toBe(false);
  });

  it("falls back to a completion probe when /models is missing", async () => {
    const { client, fetchFn } = clientWith([
      new Response("nope", { status: 404 }),
      json({ choices: [{ message: { content: "ready" } }] }),
    ]);
    const health = await client.testConnection();
    expect(health.ok && health.method).toBe("completion");
    expect(fetchFn.mock.calls[1]![0]).toBe("http://llm.local:8080/api/chat/completions");
  });

  it("does not call the network when no endpoint is configured", async () => {
    const { client, fetchFn } = clientWith([], { ...CONN, endpoint: "" });
    expect(await client.testConnection()).toMatchObject({ ok: false, kind: "not-configured" });
    await expect(client.complete({ messages: [] })).rejects.toMatchObject({
      kind: "not-configured",
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("SP-3 classifies network/CORS failures", async () => {
    const { client } = clientWith([new TypeError("Failed to fetch")]);
    const health = await client.testConnection();
    expect(health).toMatchObject({ ok: false, kind: "network" });
    expect(!health.ok && health.message).toContain("CORS");
  });

  it("classifies authentication and HTTP errors", async () => {
    const auth = await clientWith([new Response("", { status: 401 })]).client.testConnection();
    expect(auth).toMatchObject({ ok: false, kind: "auth", status: 401 });
    const http = await clientWith([new Response("boom", { status: 500 })]).client.testConnection();
    expect(http).toMatchObject({ ok: false, kind: "http", status: 500, message: "HTTP 500: boom" });
  });

  it("classifies non-JSON and malformed responses", async () => {
    const notJson = await clientWith([
      new Response("<html>", { status: 200 }),
    ]).client.testConnection();
    expect(notJson).toMatchObject({ ok: false, kind: "bad-response" });
    const shape = await clientWith([json({ models: [] })]).client.testConnection();
    expect(shape).toMatchObject({ ok: false, kind: "bad-response" });
  });

  it("times out slow endpoints", async () => {
    const fetchFn = (_: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("aborted", "AbortError"));
        });
      });
    const client = new OpenAiLlmClient(() => ({ ...CONN, timeoutMs: 20 }), {
      fetch: fetchFn,
      now: () => 0,
    });
    expect(await client.testConnection()).toMatchObject({ ok: false, kind: "timeout" });
  });

  it("honors a caller abort signal", async () => {
    const controller = new AbortController();
    const fetchFn = (_: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("aborted", "AbortError"));
        });
        controller.abort();
      });
    const client = new OpenAiLlmClient(() => CONN, {
      fetch: fetchFn,
      now: () => 0,
    });
    await expect(client.complete({ messages: [] }, controller.signal)).rejects.toMatchObject({
      kind: "aborted",
    });
  });

  it("sends a chat completion and returns the text", async () => {
    const { client, fetchFn } = clientWith([json({ choices: [{ message: { content: "hi" } }] })]);
    const result = await client.complete({
      messages: [{ role: "user", content: "hello" }],
      temperature: 0.2,
      maxTokens: 5,
    });
    expect(result).toEqual({ text: "hi", latencyMs: 10 });
    const body = JSON.parse(fetchFn.mock.calls[0]![1]!.body as string) as Record<string, unknown>;
    expect(body).toEqual({
      model: "gpt-oss-120b",
      messages: [{ role: "user", content: "hello" }],
      stream: false,
      temperature: 0.2,
      max_tokens: 5,
    });
  });

  it("parses model ids and completion text defensively", () => {
    expect(parseModelIds({ data: [{ id: "z" }, { nope: 1 }, { id: "a" }] })).toEqual(["a", "z"]);
    expect(() => parseModelIds([])).toThrow(LlmError);
    expect(() => parseCompletionText({ choices: [] })).toThrow(LlmError);
  });
});
