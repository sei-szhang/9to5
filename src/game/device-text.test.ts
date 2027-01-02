import { describe, expect, it } from "vitest";
import { chaptersFor } from "../app/manual/chapters";
import { forDevice } from "./device-text";
import { helpPages, pointLines } from "./help-pages";
import { CONTROLS } from "./play-screen/settings";

/** Words only a PC player needs, and words only a phone player needs. */
const PC =
  /\b(WASD|right-drag|wheel|mouse|Esc|Space|Enter|arrows|key [A-Z])\b|← →|\*\*[FHMTRX]\*\*/i;
const PHONE = /\b(tap|pinch|joystick|swipe|touchscreen)\b/i;

const helpText = (kind: "mouse" | "touch"): string =>
  helpPages(kind)
    .flatMap((p) => [p.lead, ...p.points.flatMap(pointLines)])
    .join("\n");

/** The manual's own text; the page for both is GitHub's. */
const manualText = (kind: "mouse" | "touch"): string =>
  chaptersFor(kind)
    .map((c) => c.text)
    .join("\n");

describe("controls by device (SCR-2440)", () => {
  it("keeps only the device's own parts", () => {
    const text = "Click or tap it<!--pc--> or **F**<!--/pc--><!--phone--> twice<!--/phone-->.";
    expect(forDevice(text, "mouse")).toBe("Click it or **F**.");
    expect(forDevice(text, "touch")).toBe("Tap it twice.");
  });

  it.each([
    ["Help!", helpText],
    ["the manual", manualText],
    ["Settings", (kind: "mouse" | "touch") => CONTROLS[kind].flat().join("\n")],
  ] as const)("%s names one set of controls", (_, textOf) => {
    expect(textOf("touch")).not.toMatch(PC);
    expect(textOf("mouse")).not.toMatch(PHONE);
  });
});
