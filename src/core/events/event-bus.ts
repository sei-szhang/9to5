/** Handler for one event type. */
export type EventHandler<P> = (payload: P) => void;

/** Receives errors thrown by handlers so one failing listener cannot break the others. */
export type HandlerErrorSink = (eventName: string, error: unknown) => void;

/**
 * Typed synchronous event bus (doc 02 §8, FR-EXT-02). Handlers run in subscription order.
 * `Events` maps event names to payload types.
 */
export class EventBus<Events extends object> {
  private readonly handlers = new Map<keyof Events, EventHandler<never>[]>();

  constructor(private readonly onHandlerError: HandlerErrorSink = rethrow) {}

  /** Subscribes to an event; returns an unsubscribe function. */
  on<K extends keyof Events>(name: K, handler: EventHandler<Events[K]>): () => void {
    const list = this.handlers.get(name) ?? [];
    list.push(handler);
    this.handlers.set(name, list);
    return () => {
      this.off(name, handler);
    };
  }

  /** Subscribes for a single delivery. */
  once<K extends keyof Events>(name: K, handler: EventHandler<Events[K]>): () => void {
    const off = this.on(name, (payload) => {
      off();
      handler(payload);
    });
    return off;
  }

  /** Removes a handler. */
  off<K extends keyof Events>(name: K, handler: EventHandler<Events[K]>): void {
    const list = this.handlers.get(name);
    if (!list) return;
    const i = list.indexOf(handler);
    if (i >= 0) list.splice(i, 1);
  }

  /** Delivers an event to every current handler. */
  emit<K extends keyof Events>(name: K, payload: Events[K]): void {
    for (const handler of [...(this.handlers.get(name) ?? [])]) {
      try {
        (handler as EventHandler<Events[K]>)(payload);
      } catch (error) {
        this.onHandlerError(String(name), error);
      }
    }
  }

  /** Number of handlers for an event. */
  listenerCount(name: keyof Events): number {
    return this.handlers.get(name)?.length ?? 0;
  }
}

function rethrow(_name: string, error: unknown): void {
  throw error;
}
