import type { JSX } from "preact";
import type { ReputationGate, WorkWeekRun } from "../../workweek";

/**
 * A Reputation requirement (SCR-302): the bar with the accepted side colored, a YOU tick above
 * it and a REQ tick below it for each limit.
 */
export function ReputationBar(props: {
  readonly run: WorkWeekRun;
  readonly gate: ReputationGate;
}): JSX.Element {
  const { gate, run } = props;
  const { min: lo, max: hi } = run.files.rules.reputation;
  const at = (v: number): number => Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100));
  const you = Math.round(run.reputation);
  const reqs = [
    ...(gate.min !== undefined ? [{ v: gate.min, word: "or more" }] : []),
    ...(gate.max !== undefined ? [{ v: gate.max, word: "or less" }] : []),
  ];
  const from = at(gate.min ?? lo);
  const to = at(gate.max ?? hi);
  // Shifting a label by its own share of the bar keeps it inside at both ends.
  const place = (v: number): { left: string; transform: string } => ({
    left: `${String(at(v))}%`,
    transform: `translateX(-${String(at(v))}%)`,
  });
  return (
    <div class="ww-repgate" data-testid="rep-gate" data-met={gate.met ? "yes" : "no"}>
      <p class="ww-repgate__title">
        <strong>
          Reputation needed for {gate.day === "Today" ? "today's" : `${gate.day}'s`} {gate.what}
        </strong>{" "}
        <span class={gate.met ? "ww-repgate__met" : "ww-repgate__unmet"}>
          {gate.met ? "✓ You qualify" : "✗ Not yet"}
        </span>
      </p>
      <div class="ww-repgate__marks">
        <span class="ww-repgate__label" style={place(you)} data-testid="rep-you">
          YOU {you}
        </span>
      </div>
      <div class="ww-repgate__track">
        <span
          class="ww-repgate__zone"
          style={{ left: `${String(from)}%`, width: `${String(Math.max(0, to - from))}%` }}
        />
        {reqs.map((r) => (
          <span key={r.word} class="ww-repgate__tick ww-repgate__tick--req" style={place(r.v)} />
        ))}
        <span class="ww-repgate__tick ww-repgate__tick--you" style={place(you)} />
        <span
          class="statbar__min"
          title={`Minimum ${String(run.minReputation)}`}
          style={{ left: `${String(at(run.minReputation))}%` }}
        />
      </div>
      <div class="ww-repgate__marks">
        {reqs.map((r) => (
          <span key={r.word} class="ww-repgate__label" style={place(r.v)} data-testid="rep-req">
            REQ {r.v} {r.word}
          </span>
        ))}
      </div>
    </div>
  );
}
