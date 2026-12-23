import { describe, expect, it } from "vitest";
import { colorName, hairName, skinName } from "./color-name";

describe("color names (SCR-983)", () => {
  it("names clothing colors in plain English", () => {
    const hex = ["#4C78B8", "#2b2f36", "#000000", "#F3E6CF", "#C2403A", "#7A4FA3", "#2F4B7C"];
    expect(hex.map(colorName)).toEqual([
      "Blue",
      "Dark gray",
      "Black",
      "Cream",
      "Red",
      "Purple",
      "Navy",
    ]);
  });

  it("uses skin and hair words", () => {
    expect(["#f9dcc4", "#c68642", "#6b4226"].map(skinName)).toEqual(["Fair", "Tan", "Dark brown"]);
    expect(["#2b1b12", "#d9b45a", "#1b1b1b", "#C4502B"].map(hairName)).toEqual([
      "Dark brown",
      "Blond",
      "Black",
      "Auburn",
    ]);
  });

  it("leaves a value that is not a hex color as it is", () => {
    expect(colorName("teal")).toBe("teal");
  });
});
