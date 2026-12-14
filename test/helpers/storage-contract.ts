import { describe, expect, it } from "vitest";
import { StorageError, defaultSettings, type SaveGame, type StoragePort } from "../../src/core";
import { clone, makeBuilding, makeProfile } from "./building";

/** A valid save game. */
export function makeSave(slot: SaveGame["slot"] = "auto"): SaveGame {
  return {
    schemaVersion: 1,
    slot,
    savedAt: "2026-12-14T15:00:00.000Z",
    label: "Mon 09:00 — 0 PP",
    buildingId: makeBuilding().id,
    buildingUpdatedAt: makeBuilding().updatedAt,
    pack: { id: "sample-engineering", version: "1.0.0" },
    seed: 1,
    rngState: [1],
    day: 1,
    gameMinute: 0,
    player: { floorId: "f1", pos: [0, 0], facing: 0, startDeskIndex: 0 },
    meters: { thirst: 100, hunger: 100, bladder: 100, happiness: 100 },
    ep: 0,
    pp: 0,
    skills: [],
    items: {},
    buffs: [],
    talkingPoints: [],
    quests: {},
    flags: [],
    trainings: {},
    inbox: [],
    npcs: {},
    history: [],
    dailyOffers: {},
  };
}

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

    it("stores profiles, images and settings", async () => {
      const s = make();
      expect(await s.loadProfile("default")).toBeUndefined();
      await s.saveProfile(makeProfile());
      expect(await s.loadProfile("default")).toEqual(makeProfile());
      const blob = new Blob(["png"], { type: "image/png" });
      await s.putImage("sha256:x", blob);
      expect(await (await s.getImage("sha256:x"))?.text()).toBe("png");
      expect(await s.getImage("missing")).toBeUndefined();
      expect(await s.getSettings()).toEqual(defaultSettings());
      const settings = defaultSettings();
      settings.ui.units = "metric";
      await s.saveSettings(settings);
      expect((await s.getSettings()).ui.units).toBe("metric");
    });

    it("FR-CNT-02 stores, lists and deletes content packs", async () => {
      const s = make();
      const pack = {
        id: "acme",
        version: "1.0.0",
        title: "Acme",
        importedAt: "2026-12-14T15:00:00.000Z",
        data: { id: "acme" },
      };
      await s.savePack(pack);
      expect(await s.listPacks()).toEqual([
        { id: "acme", version: "1.0.0", title: "Acme", bundled: false },
      ]);
      expect(await s.loadPack("acme")).toEqual(pack);
      await expect(s.savePack({ ...pack, id: "" })).rejects.toMatchObject({ code: "INVALID" });
      await s.deletePack("acme");
      await expect(s.loadPack("acme")).rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("FR-EXT-06 stores save slots", async () => {
      const s = make();
      await s.saveGame(makeSave("m2"));
      await s.saveGame(makeSave("auto"));
      expect((await s.listSaves()).map((x) => x.slot)).toEqual(["auto", "m2"]);
      expect((await s.loadGame("m2"))?.slot).toBe("m2");
      expect(await s.loadGame("m6")).toBeUndefined();
      await expect(
        s.saveGame({ ...makeSave(), day: 9 } as unknown as SaveGame),
      ).rejects.toMatchObject({
        code: "INVALID",
      });
    });
  });
}
