import type { ClockPort } from "../ports/clock";

/** Log severity. Lifecycle events and warnings only; no per-frame logging (doc 02 §8). */
export type LogLevel = "debug" | "info" | "warn" | "error";

/** One entry in the log ring buffer. */
export interface LogEntry {
  readonly seq: number;
  readonly atMs: number;
  /** Real (wall clock) time in epoch ms, when the logger has a wall clock. */
  readonly atWallMs?: number;
  readonly level: LogLevel;
  readonly source: string;
  readonly message: string;
}

/** Receives entries as they are logged. */
export type LogListener = (entry: LogEntry) => void;

const REDACTED = "[redacted]";
const MIN_SECRET_LENGTH = 4;

/** An entry as one line of text. */
export function logLine(e: LogEntry): string {
  const at =
    e.atWallMs === undefined ? e.atMs.toFixed(0).padStart(8) : new Date(e.atWallMs).toISOString();
  return `${at} ${e.level.toUpperCase().padEnd(5)} [${e.source}] ${e.message}`;
}

/** Leveled logger with an in-memory ring buffer and secret redaction (NFR-SEC-02). */
export class Logger {
  private readonly entries: LogEntry[] = [];
  private readonly listeners = new Set<LogListener>();
  private readonly secrets = new Set<string>();
  private seq = 0;

  constructor(
    private readonly clock: ClockPort,
    private readonly capacity: number,
    /** Real time in epoch ms for readable timestamps; omit in tests. */
    private readonly wall?: () => number,
  ) {}

  /** Logs a debug message. */
  debug(source: string, message: string): void {
    this.log("debug", source, message);
  }

  /** Logs an informational lifecycle message. */
  info(source: string, message: string): void {
    this.log("info", source, message);
  }

  /** Logs a warning. */
  warn(source: string, message: string): void {
    this.log("warn", source, message);
  }

  /** Logs an error. */
  error(source: string, message: string): void {
    this.log("error", source, message);
  }

  /** Registers a value that must never appear in the log, such as an API key. */
  addSecret(secret: string): void {
    if (secret.length >= MIN_SECRET_LENGTH) {
      this.secrets.add(secret);
    }
  }

  /** Forgets all registered secrets (e.g., before re-registering changed settings). */
  clearSecrets(): void {
    this.secrets.clear();
  }

  /** Returns the buffered entries, oldest first. */
  snapshot(): readonly LogEntry[] {
    return [...this.entries];
  }

  /** Subscribes to new entries; returns an unsubscribe function. */
  subscribe(listener: LogListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Formats the buffer as plain text for export. */
  exportText(): string {
    return this.entries.map(logLine).join("\n");
  }

  private log(level: LogLevel, source: string, message: string): void {
    this.seq += 1;
    const entry: LogEntry = {
      seq: this.seq,
      atMs: this.clock.now(),
      ...(this.wall ? { atWallMs: this.wall() } : {}),
      level,
      source,
      message: this.redact(message),
    };
    this.entries.push(entry);
    if (this.entries.length > this.capacity) {
      this.entries.splice(0, this.entries.length - this.capacity);
    }
    for (const listener of this.listeners) {
      listener(entry);
    }
  }

  private redact(message: string): string {
    let text = message;
    for (const secret of this.secrets) {
      text = text.split(secret).join(REDACTED);
    }
    return text;
  }
}
