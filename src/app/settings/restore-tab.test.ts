import { describe, expect, it } from "vitest";
import { defaultSettings } from "../../core";
import { orderTabs, restoreTab } from "./SettingsScreen";

describe("restoreTab (Restore defaults)", () => {
  const changed = () => {
    const s = defaultSettings();
    s.llm.endpoint = "http://example.test";
    s.graphics.quality = "low";
    s.ui.units = "metric";
    s.game.dayLengthMinutes = 20;
    return s;
  };

  it("restores only the settings of the open tab", () => {
    const llm = restoreTab(changed(), "llm");
    expect(llm.llm).toEqual(defaultSettings().llm);
    expect(llm.graphics.quality).toBe("low");
    expect(llm.game.dayLengthMinutes).toBe(20);

    const game = restoreTab(changed(), "game");
    expect(game.game.dayLengthMinutes).toBe(6);
    expect(game.llm.endpoint).toBe("http://example.test");

    const gfx = restoreTab(changed(), "graphics");
    expect(gfx.graphics).toEqual(defaultSettings().graphics);
    expect(gfx.ui.units).toBe(defaultSettings().ui.units);
  });

  it("does not change the draft it is given", () => {
    const draft = changed();
    restoreTab(draft, "game");
    expect(draft.game.dayLengthMinutes).toBe(20);
  });
});

describe("orderTabs", () => {
  it("shows Saves, Controls, Graphics, Language model, Game, Log", () => {
    const tabs = ["llm", "graphics", "game", "saves", "controls", "log"].map((id) => ({
      id,
      label: id,
      content: null,
    }));
    expect(orderTabs(tabs).map((t) => t.id)).toEqual([
      "saves",
      "controls",
      "graphics",
      "llm",
      "game",
      "log",
    ]);
  });
});
