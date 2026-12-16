import { describe, expect, it } from "vitest";
import { createDraft, newFloor, sanitizedExport, type BuildingDraft } from "../../src/editor";

describe("sanitized geometry export (issue #2 feedback)", () => {
  it("keeps geometry and drops every name, label, text and file name", () => {
    const d0 = createDraft("b-secret", "Secret Corp HQ", "2026-12-16T00:00:00.000Z");
    const base = newFloor(d0, "f1", {
      imageHash: "sha256:secrethash",
      widthPx: 400,
      heightPx: 300,
      fileName: "secret-plan.png",
    });
    const floor = {
      ...base,
      name: "Secret floor",
      walls: [
        {
          id: "f1-wall-1",
          origin: "auto" as const,
          confidence: 0.9,
          a: [0, 0] as [number, number],
          b: [100, 0] as [number, number],
          thicknessPx: 4,
          kind: "exterior" as const,
        },
      ],
      rooms: [
        {
          id: "f1-room-1",
          origin: "auto" as const,
          confidence: 0.8,
          polygon: [
            [0, 0],
            [100, 0],
            [100, 50],
          ] as [number, number][],
          label: "S101",
          name: "Secret lab",
          type: "office" as const,
          bookable: false,
          restricted: true,
          labelSource: "ocr" as const,
        },
      ],
      texts: [
        {
          id: "f1-text-1",
          origin: "auto" as const,
          confidence: 0.9,
          bbox: { x: 10, y: 10, width: 30, height: 8 },
          style: "base" as const,
          text: "SECRET LAB",
          rawText: "SECRET LAB",
          ocrConfidence: 0.9,
        },
      ],
    };
    const draft: BuildingDraft = { ...d0, floors: [floor] };
    const out = sanitizedExport(draft, "1.0.0");
    expect(out.toLowerCase()).not.toContain("secret");
    expect(out).not.toContain("S101");
    expect(out).not.toContain("restricted");
    expect(out).not.toContain("office");
    const parsed = JSON.parse(out) as {
      floors: { walls: unknown[]; rooms: unknown[]; textBoxes: unknown[] }[];
    };
    expect(parsed.floors[0]?.walls).toHaveLength(1);
    expect(parsed.floors[0]?.rooms).toHaveLength(1);
    expect(parsed.floors[0]?.textBoxes).toHaveLength(1);
  });
});
