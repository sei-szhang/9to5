import { describe, expect, it } from "vitest";
import { StorageError, defaultSettings, type StoragePort } from "../../src/core";
import { clone, makeBuilding } from "./building";

/** Behavior every {@link StoragePort} implementation must have (FR-PLT-03, FR-EXT-06). */
export function storageContract(name: string, make: () => StoragePort): void {
  describe(`${name} storage contract`, () => {
    it("FR-BLD-01 saves, lists, loads and deletes buildings", async () => {
      const s = make();
      const older = { ...makeBuilding(), id: "b-old", updatedAt: "2026-01-01T00:00:00.000Z" };
      await s.saveBuilding(older);
      await s.saveBuilding(makeBuilding());
      expect((await s.listBuildings()).map((b) => b.id)).toEqual([makeBuilding().id, "b-old"]);
      expect(await s.loadBuilding("b-old")).toEqual(older);
      await s.deleteBuilding("b-old");
      await expect(s.loadBuilding("b-old")).rejects.toBeInstanceOf(StorageError);
    });

    it("FR-BLD-03 refuses to store an invalid building", async () => {
      const bad = clone(makeBuilding());
      bad.floors[0]!.doors[0]!.center = [250, 150];
      await expect(make().saveBuilding(bad)).rejects.toMatchObject({ code: "INVALID" });
    });

    it("returns copies, so callers cannot change stored data", async () => {
      const s = make();
      const b = makeBuilding();
      await s.saveBuilding(b);
      b.name = "changed";
      const loaded = await s.loadBuilding(b.id);
      loaded.floors = [];
      expect((await s.loadBuilding(b.id)).name).toBe("Test Building");
    });

    it("stores images and settings", async () => {
      const s = make();
      const blob = new Blob(["png"], { type: "image/png" });
      await s.putImage("sha256:x", blob);
      expect(await (await s.getImage("sha256:x"))?.text()).toBe("png");
      expect(await s.getImage("missing")).toBeUndefined();
      expect(await s.getSettings()).toEqual(defaultSettings());
      const settings = defaultSettings();
      settings.ui.scale = "110";
      await s.saveSettings(settings);
      expect((await s.getSettings()).ui.scale).toBe("110");
    });
  });
}
