import { describe, expect, it } from "vitest";
import { validateBlueprintText } from "../../plan";
import { newBlueprintText } from "./template";
import { checkVersions } from "./versions";

describe("the blueprint a new scenario starts from", () => {
  it("is a current blueprint without problems", () => {
    const text = newBlueprintText("Office");
    expect(checkVersions(new Map([["bp/blueprint.json", text]]))).toEqual([]);
    expect(validateBlueprintText(text).problems).toEqual([]);
  });
});
