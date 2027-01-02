import { describe, expect, it } from "vitest";
import { defaultSettings } from "../../core";
import { orderTabs } from "./SettingsForm";
import { restoreTab } from "./restore";

describe("restoreTab (Restore defaults)", () => {
  const changed = () => {
    const s = defaultSettings();
    s.llm.endpoint = "http://example.test";
    s.graphics.quality = "low";
    s.ui.scale = "110";
    s.game.speed = "fast";
    return s;
  };

  it("restores only the settings of the open tab", () => {
    const llm = restoreTab(changed(), "llm");
    expect(llm.llm).toEqual(defaultSettings().llm);
    expect(llm.graphics.quality).toBe("low");
    expect(llm.game.speed).toBe("fast");

    const game = restoreTab(changed(), "game");
    expect(game.game.speed).toBe("normal");
    expect(game.llm.endpoint).toBe("http://example.test");

    const gfx = restoreTab(changed(), "graphics");
    expect(gfx.graphics).toEqual(defaultSettings().graphics);
    expect(gfx.ui.scale).toBe("110");
    expect(restoreTab(changed(), "ui").ui).toEqual(defaultSettings().ui);
  });

  it("does not change the draft it is given", () => {
    const draft = changed();
    restoreTab(draft, "game");
    expect(draft.game.speed).toBe("fast");
  });
});

describe("orderTabs", () => {
  it("shows Saves, Controls, Display, LLM API, Game, Log", () => {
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
