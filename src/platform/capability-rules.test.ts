import { describe, expect, it } from "vitest";
import { classifyRenderer, protocolOf } from "./capability-rules";

describe("capability probe helpers (FR-PLT-04)", () => {
  it("flags software renderers as degraded", () => {
    expect(classifyRenderer("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))").state).toBe(
      "degraded",
    );
    expect(classifyRenderer("llvmpipe (LLVM 15.0.7, 256 bits)").state).toBe("degraded");
    expect(classifyRenderer("Microsoft Basic Render Driver").state).toBe("degraded");
  });

  it("accepts hardware renderers", () => {
    const status = classifyRenderer("ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)");
    expect(status).toMatchObject({
      state: "ok",
      detail: expect.stringContaining("Intel") as string,
    });
  });

  it("maps page protocols", () => {
    expect(protocolOf("file:")).toBe("file");
    expect(protocolOf("https:")).toBe("http");
    expect(protocolOf("blob:")).toBe("other");
  });
});
