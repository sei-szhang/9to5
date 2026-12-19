import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { LogEntry, LogLevel } from "../core";
import { Button } from "../ui";

/** What the log window needs from the app's logger. */
export interface LogPort {
  snapshot(): readonly LogEntry[];
  subscribe(listener: (entry: LogEntry) => void): () => void;
  exportText(): string;
  info(source: string, message: string): void;
}

const LEVELS: readonly LogLevel[] = ["debug", "info", "warn", "error"];

/** Local time of day with milliseconds for a log line; the full date is in the exported text. */
export function logTime(entry: LogEntry): string {
  if (entry.atWallMs === undefined) return `${(entry.atMs / 1000).toFixed(3)}s`;
  const d = new Date(entry.atWallMs);
  const p = (n: number, w = 2): string => String(n).padStart(w, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

/** Lines at `level` or more severe, as text, for the copy and export buttons. */
export function logText(port: LogPort, level: LogLevel): string {
  const min = LEVELS.indexOf(level);
  const all = port.exportText().split("\n");
  const entries = port.snapshot();
  // exportText has one line per entry in the same order.
  return entries
    .map((e, i) => [e, all[i] ?? ""] as const)
    .filter(([e]) => LEVELS.indexOf(e.level) >= min)
    .map(([, line]) => line)
    .join("\n");
}

/** The in-game log (key L): 9to5's log events with real time and level; copy or export for troubleshooting. */
export function LogWindow(props: {
  readonly log: LogPort;
  readonly onClose: () => void;
}): JSX.Element {
  const { log } = props;
  const [, bump] = useState(0);
  const [level, setLevel] = useState<LogLevel>("debug");
  const [note, setNote] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      log.subscribe(() => {
        bump((n) => n + 1);
      }),
    [log],
  );
  const min = LEVELS.indexOf(level);
  const shown = log.snapshot().filter((e) => LEVELS.indexOf(e.level) >= min);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [shown.length]);
  const copy = (): void => {
    void navigator.clipboard.writeText(logText(log, level)).then(
      () => {
        setNote("Copied.");
      },
      () => {
        setNote("Copy was blocked by the browser. Use Export.");
      },
    );
  };
  const exportFile = (): void => {
    const blob = new Blob([logText(log, level)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `9to5-log-${new Date().toISOString().replaceAll(":", "-").slice(0, 19)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setNote("Exported.");
  };
  return (
    <div class="play__scrim">
      <div class="play__dialog play__dialog--pause logwin" role="dialog" aria-label="Log">
        <h2>Log</h2>
        <div class="logwin__bar">
          <label>
            Level{" "}
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.currentTarget.value as LogLevel);
              }}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l} and above
                </option>
              ))}
            </select>
          </label>
          <Button onClick={copy}>Copy</Button>
          <Button onClick={exportFile}>Export</Button>
          <span class="muted" role="status">
            {note}
          </span>
        </div>
        <LogLines entries={shown} end={end} />
        <div class="play__pause-actions">
          <Button variant="primary" onClick={props.onClose} autoFocus>
            Close <kbd>Esc</kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}

function LogLines(props: {
  readonly entries: readonly LogEntry[];
  readonly end: { current: HTMLDivElement | null };
}): JSX.Element {
  return (
    <div class="logwin__lines" tabIndex={0} aria-label="Log lines">
      {props.entries.length === 0 ? <p class="muted">Nothing logged yet.</p> : null}
      {props.entries.map((e) => (
        <div key={e.seq} class={`logwin__line logwin__line--${e.level}`}>
          <span class="logwin__time">{logTime(e)}</span>
          <span class="logwin__level">{e.level.toUpperCase()}</span>
          <span class="logwin__source">[{e.source}]</span>
          <span>{e.message}</span>
        </div>
      ))}
      <div ref={props.end} />
    </div>
  );
}
