import { describe, expect, it } from "vitest";
import { MemoryStorage } from "../../platform";
import {
  deleteLiveFolder,
  hiddenIds,
  hideScenario,
  liveFolders,
  openUserFolder,
  refreshLive,
  serverBase,
} from "./live";

const reply =
  (body: unknown): typeof fetch =>
  () =>
    Promise.resolve(new Response(JSON.stringify(body)));
const down: typeof fetch = () => Promise.reject(new Error("offline"));

describe("live scenarios from the local server (SCR-042)", () => {
  it("uses the page's own origin over http and the default server from a file", () => {
    expect(serverBase({ protocol: "http:", origin: "http://localhost:9" })).toBe(
      "http://localhost:9",
    );
    expect(serverBase({ protocol: "file:", origin: "null" })).toBe("http://localhost:5173");
  });

  it("refresh reads folders when the server answers and explains when it does not", async () => {
    const ok = await refreshLive(
      reply({
        folders: [{ id: "user/mine", files: { "a.json": {} }, assets: { "x.glb": "AQID" } }],
      }),
      "http://x",
    );
    expect(ok.server).toBe(true);
    expect(liveFolders().map((f) => f.id)).toEqual(["user/mine"]);
    expect([...(liveFolders()[0]?.assets.get("x.glb") ?? [])]).toEqual([1, 2, 3]);
    const none = await refreshLive(down, "http://x");
    expect(none.server).toBe(false);
    expect(none.message).toMatch(/npm run serve/);
    expect(liveFolders()).toHaveLength(1);
  });

  it("opens the folder through the server, or copies its path", async () => {
    expect(await openUserFolder(reply({ ok: true }), "http://x")).toMatch(/Opened/);
    let copied = "";
    const message = await openUserFolder(down, "http://x", {
      writeText: (t: string) => {
        copied = t;
        return Promise.resolve();
      },
    });
    expect(copied).toBe("/repo/content/user");
    expect(message).toMatch(/cannot open the file explorer/);
  });

  it("deletes through the server and hides a scenario when it is not there", async () => {
    expect(await deleteLiveFolder("user/mine", reply({ ok: true }), "http://x")).toBe(true);
    expect(liveFolders()).toHaveLength(0);
    expect(await deleteLiveFolder("user/mine", down, "http://x")).toBe(false);
    const storage = new MemoryStorage();
    await hideScenario(storage, "user/mine");
    expect([...(await hiddenIds(storage))]).toEqual(["user/mine"]);
  });
});
