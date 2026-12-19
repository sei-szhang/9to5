import { describe, expect, it } from "vitest";
import { buildLabel } from "./build-info";

describe("build label (issue #24)", () => {
  it("shows the short hash and build time, not the version", () => {
    expect(buildLabel({ version: "0.1.0", hash: "a1b2c3d", date: "2026-12-15" })).toBe(
      "a1b2c3d · 2026-12-15",
    );
    expect(buildLabel({ version: "0.1.0", hash: "a1b2c3d-dirty", date: "2026-12-15" })).toBe(
      "a1b2c3d-dirty · 2026-12-15",
    );
  });

  it("falls back cleanly without git", () => {
    expect(buildLabel({ version: "0.1.0", hash: "dev", date: "" })).toBe("dev build");
    expect(buildLabel({ version: "0.1.0", hash: "a1b2c3d", date: "" })).toBe("a1b2c3d");
  });
});
