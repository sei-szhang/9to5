import { describe, expect, it } from "vitest";
import type { DialogueLine } from "../types";
import { linesToday } from "./people";

const lines: DialogueLine[] = [
  { id: "plain", text: "Hello." },
  { id: "monday", text: "Monday.", days: ["mon"] },
  { id: "earned", text: "You did it.", after: ["a", "b"] },
  { id: "late", text: "Still proud of you.", days: ["fri"], after: ["a"] },
];
const said = (day: number, ...done: string[]): string[] =>
  linesToday(lines, day, new Set(done)).map((l) => l.id);

describe("which lines can be said (SCR-2510)", () => {
  it("keeps to the plain lines until a day or a task calls for another", () => {
    expect(said(1)).toEqual(["plain"]);
    expect(said(0)).toEqual(["monday"]);
  });

  it("says a line about finished work only once every task of it is finished", () => {
    expect(said(1, "a")).toEqual(["plain"]);
    expect(said(1, "a", "b")).toEqual(["earned"]);
    expect(said(0, "a", "b")).toEqual(["monday", "earned"]);
  });

  it("asks for both when a line names a day and a task", () => {
    expect(said(4, "a")).toEqual(["late"]);
    expect(said(4)).toEqual(["plain"]);
  });
});
