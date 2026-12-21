import { describe, expect, it, vi } from "vitest";
import { ChatController, NO_ONE_IN_FRONT, type ChatPerson } from "../../src/game/chat";
import { FIRST_PERSON_CONFIG, inViewCone, planVector } from "../../src/game/first-person";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 30_000 });

const FLOOR = "f1-floor";
const ROOM = "f1-kitchen";

/** A chat for the player's present place and facing, with one person `along` meters ahead. */
function chatWith(g: Playtest, facing: number, along: number) {
  const pos = g.position();
  const d = planVector(facing);
  const person: ChatPerson = {
    id: "npc",
    name: "Dev",
    personality: "Chatty",
    floorId: g.floorId(),
    roomId: ROOM,
    position: [pos[0] + d[0] * along, pos[1] + d[1] * along],
  };
  const send = vi.fn(() => Promise.resolve("Hello there"));
  const chat = new ChatController({
    llm: { available: true, send },
    people: [person],
    spot: () => ({ floorId: g.floorId(), roomId: ROOM, pos: g.position() }),
    cone: () => ({
      floorId: g.floorId(),
      origin: g.position(),
      contains: (p) => inViewCone(g.position(), facing, p),
    }),
    speak: () => undefined,
    onAiMessage: () => undefined,
  });
  return { chat, send };
}

describe("Chat cone (round-3 item 17)", () => {
  it("a coworker in front answers; one behind does not", async () => {
    const g = new Playtest(demoScenario());
    expect(g.walkToRoom(FLOOR, ROOM)).toBe(true);
    const facing = g.sim.playerTransform().facing;

    const front = chatWith(g, facing, FIRST_PERSON_CONFIG.coneRangeM / 2);
    await front.chat.say("hi");
    expect(front.chat.log.at(-1)).toMatchObject({ from: "npc", name: "Dev" });

    const behind = chatWith(g, facing, -FIRST_PERSON_CONFIG.coneRangeM / 2);
    await behind.chat.say("hi");
    expect(behind.send).not.toHaveBeenCalled();
    expect(behind.chat.log.at(-1)).toMatchObject({ from: "system", text: NO_ONE_IN_FRONT });
  });
});
