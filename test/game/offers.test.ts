/** What a task offer says it pays, which button it shows, and how a task reads in words. */
import { describe, expect, it, vi } from "vitest";
import { offerChoice, offerRewards, type OfferChoice } from "../../src/game/tasks/offers";
import { attemptStatus, objective } from "../../src/game/tasks/task-text";
import { SOCIAL_AXES, type Offer, type TaskAttempt, type WorkWeekRun } from "../../src/workweek";

function offer(over: Record<string, unknown> = {}, task: Record<string, unknown> = {}): Offer {
  return {
    id: "o1",
    npcId: "devon",
    status: "open",
    task: {
      title: "Fix it",
      activity: { type: "minigame", gameType: "sudoku" },
      ...task,
      reward: { ep: 5, ppMin: 2, ppMax: 8, ...(task.reward as object) },
    },
    ...over,
  } as unknown as Offer;
}

/** A run that answers just what the offer asks. */
function run(over: Record<string, unknown> = {}): WorkWeekRun {
  return {
    earnsEp: true,
    access: { rewardNames: (ids: string[] | undefined) => ids ?? [] },
    socialColors: () => [SOCIAL_AXES[0]],
    attempts: new Map(),
    canReplay: () => false,
    underway: () => false,
    canAccept: () => true,
    missingRequirements: () => [],
    accept: vi.fn(() => ({ id: "o1" })),
    replay: vi.fn(),
    ...over,
  } as unknown as WorkWeekRun;
}

const press = (choice: OfferChoice): string => {
  if ("status" in choice) throw new Error(`No button: ${choice.status}`);
  choice.onPick();
  return choice.label;
};

describe("what an offer pays", () => {
  const reward = { ep: 5, ppMin: 2, ppMax: 8, reputation: 4, capital: 3, unlock: ["Lab"] };

  it("names EP, PP, standing and what it unlocks", () => {
    const text = offerRewards(run(), offer({}, { reward }));

    expect(text).toMatch(
      /^5 EP · PP 2 to 8 · \+4 Reputation · \+3 \S+ · Unlocks Lab \(only when solved\)$/,
    );
  });

  it("leaves out EP where none is paid, and all points for a favor", () => {
    expect(offerRewards(run({ earnsEp: false }), offer())).toBe("PP 2 to 8");
    expect(offerRewards(run(), offer({ favor: true }, { reward }))).toMatch(/^\+4 Reputation/);
  });

  it("gives no social capital without a person to give it to", () => {
    const text = offerRewards(run(), offer({ npcId: undefined }, { reward: { capital: 3 } }));

    expect(text).toBe("5 EP · PP 2 to 8");
  });
});

describe("an offer's button", () => {
  it("accepts once, and reports it", () => {
    const accept = vi.fn(() => ({ id: "o1" }));
    const r = run({ accept });
    const accepted = vi.fn();

    const label = press(offerChoice({ run: r, offer: offer(), onAccepted: accepted }));

    expect(label).toBe("Accept");
    expect(accept).toHaveBeenCalledWith("o1");
    expect(accepted).toHaveBeenCalledTimes(1);
  });

  it("says why there is no button", () => {
    const why = (r: WorkWeekRun, o = offer()) => offerChoice({ run: r, offer: o });

    expect(why(run(), offer({ status: "accepted" }))).toEqual({ status: "Accepted" });
    expect(why(run(), offer({ status: "expired" }))).toEqual({ status: "Expired" });
    const expired = new Map([["o1", { status: "expired" }]]);
    expect(why(run({ attempts: expired }), offer({ status: "accepted" }))).toEqual({
      status: "Expired",
    });
    const waiting = run({ canAccept: () => false, missingRequirements: () => ["A", "B"] });
    expect(why(waiting)).toEqual({ status: "Requires A, B" });
    expect(why(run({ canAccept: () => false }))).toEqual({ status: "Not available now" });
  });

  const quick = () => offer({}, { activity: { type: "minigame", repeatable: true } });

  it("plays a repeatable minigame at once, and again once finished", () => {
    const opened = vi.fn();
    expect(press(offerChoice({ run: run(), offer: quick(), onPlay: opened }))).toBe("Play");

    const replay = vi.fn();
    const finished = run({ canReplay: () => true, replay });
    expect(press(offerChoice({ run: finished, offer: quick(), onPlay: opened }))).toBe(
      "Play again",
    );
    expect(replay).toHaveBeenCalledWith("o1");
    expect(opened).toHaveBeenCalledTimes(2);
  });

  it("reopens one under way without accepting or restarting it", () => {
    const attempts = new Map([["o1", { status: "active" }]]);
    const opened = vi.fn();
    for (const [underway, label] of [
      [true, "Resume"],
      [false, "Open"],
    ] as const) {
      const accept = vi.fn();
      const replay = vi.fn();
      const r = run({ attempts, underway: () => underway, accept, replay });
      expect(press(offerChoice({ run: r, offer: quick(), onPlay: opened }))).toBe(label);
      expect(accept).not.toHaveBeenCalled();
      expect(replay).not.toHaveBeenCalled();
    }
    expect(opened).toHaveBeenCalledTimes(2);
  });

  it("does nothing more when the run refuses the accept", () => {
    const accepted = vi.fn();
    const r = run({ accept: () => undefined });

    press(offerChoice({ run: r, offer: offer(), onAccepted: accepted }));

    expect(accepted).not.toHaveBeenCalled();
  });
});

describe("a task in words", () => {
  const words = run({
    files: {
      setup: {
        roomBindings: [{ key: "lab", floorId: "f1", spaceId: "r1" }],
        personBindings: [{ key: "boss", npcId: "devon" }],
        npcPlacements: [{ id: "devon", personId: "p1" }],
      },
      peopleBank: { people: [{ id: "p1", name: "Devon Hale" }] },
    },
    roomLabel: () => "101",
    roomOf: () => "204",
    pickupLabel: () => "Parcel shelf",
  });
  const attempt = (activity: object, over: object = {}) =>
    ({ status: "active", offer: { task: { activity } }, ...over }) as unknown as TaskAttempt;
  const fetch = { type: "fetch", itemLabel: "parcel", pickupKey: "shelf", recipientKey: "lab" };

  it("says where to go, to a person or a room", () => {
    expect(objective(attempt({ type: "talk", personKey: "boss" }), words)).toBe(
      "Find Devon Hale in room 204 and confirm.",
    );
    expect(objective(attempt(fetch), words)).toBe(
      "Find the parcel (Parcel shelf). Take it to room 101.",
    );
    expect(objective(attempt(fetch, { carrying: true }), words)).toBe(
      "You have the parcel. Take it to room 101.",
    );
  });

  it("says what to do with a question or a puzzle", () => {
    expect(objective(attempt({ type: "trivia" }), words)).toBe("Answer the question.");
    expect(objective(attempt({ type: "minigame", gameType: "sudoku" }), words)).toBe(
      "Solve the Sudoku.",
    );
  });

  it("names a task open, done or expired", () => {
    const of = (status: string) => attemptStatus({ status } as TaskAttempt);

    expect(["active", "completed", "expired"].map(of)).toEqual(["Open", "Done", "Expired"]);
  });
});
