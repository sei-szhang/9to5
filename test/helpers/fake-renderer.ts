/** A renderer that draws nothing and remembers what the session told it. */
import type { Vec2 } from "../../src/core";
import type { RenderHandle } from "../../src/render";

/** What a click on the canvas hits, as the next `pick` answers it. */
export interface Hit {
  readonly surface?: string;
  readonly floorPoint?: Vec2;
  readonly objectPoint?: Vec2;
}

export class FakeRenderer {
  /** The arguments of every call, by method name. */
  readonly calls = new Map<string, unknown[][]>();
  hit: Hit = {};

  /** The arguments of the last call of `name`. */
  last(name: string): unknown[] | undefined {
    return this.calls.get(name)?.at(-1);
  }

  /** As the handle the session holds. */
  handle(): RenderHandle {
    const answers: Record<string, () => unknown> = {
      pick: () => this.hit,
      viewDirection: () => [0, -1],
      yaw: () => 0,
      stats: () => ({ drawCalls: 1, triangles: 2, frameMs: 3 }),
      ready: () => Promise.resolve(),
      labelledNpcs: () => [],
      screenOf: () => [10, 20],
      windowCount: () => 0,
      pictureCount: () => 0,
    };
    return new Proxy(
      {},
      {
        get:
          (_, key) =>
          (...args: unknown[]) => {
            const name = String(key);
            this.calls.set(name, [...(this.calls.get(name) ?? []), args]);
            return answers[name]?.();
          },
      },
    ) as RenderHandle;
  }
}
