import type { LlmPort, Settings } from "../../../core";
import type { SpikeResult } from "../spike-types";

/** SP-3: runs "test connection" against the saved endpoint from this page's origin. */
export async function runSp3(llm: LlmPort, settings: Settings): Promise<SpikeResult> {
  const started = performance.now();
  const details = {
    pageOrigin: location.origin,
    endpoint: settings.llm.endpoint || "(not set)",
    model: settings.llm.model || "(not set)",
  };
  if (settings.llm.endpoint === "") {
    return {
      id: "sp3",
      pass: null,
      summary: "No endpoint configured. Set it in Settings, save, then run SP-3 again.",
      details,
      durationMs: 0,
    };
  }
  const health = await llm.testConnection();
  const durationMs = performance.now() - started;
  if (health.ok) {
    return {
      id: "sp3",
      pass: true,
      summary: `Connected in ${Math.round(health.latencyMs)} ms using ${health.method === "models" ? "the model list" : "a test completion"}.`,
      details: {
        ...details,
        modelsListed: health.models.length,
        modelAvailable: health.modelAvailable,
      },
      durationMs,
    };
  }
  return {
    id: "sp3",
    pass: false,
    summary: health.message,
    details: {
      ...details,
      failure: health.kind,
      ...(health.status ? { status: health.status } : {}),
    },
    durationMs,
  };
}
