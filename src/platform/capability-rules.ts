import type { CapabilityReport, CapabilityStatus } from "../core";

/** Renderer strings that indicate CPU rendering (NFR-PERF-01 software fallback). */
const SOFTWARE_RENDERER_PATTERN = /swiftshader|llvmpipe|software|basic render driver|softpipe/i;

/** Classifies a WebGL renderer string (FR-PLT-04). */
export function classifyRenderer(renderer: string): CapabilityStatus {
  if (SOFTWARE_RENDERER_PATTERN.test(renderer)) {
    return {
      id: "webgl2",
      label: "WebGL 2",
      state: "degraded",
      detail: `Software renderer: ${renderer}`,
      fallback: "Runs at a reduced frame rate. Use the Low graphics preset.",
    };
  }
  return { id: "webgl2", label: "WebGL 2", state: "ok", detail: renderer || "Available" };
}

/** Maps `location.protocol` to the report's protocol field. */
export function protocolOf(protocol: string): CapabilityReport["protocol"] {
  if (protocol === "file:") return "file";
  if (protocol === "http:" || protocol === "https:") return "http";
  return "other";
}
