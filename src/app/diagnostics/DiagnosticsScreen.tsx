import type { JSX } from "preact";
import { Button, KeyValue, Section, StatusPill } from "../../ui";
import type { SpikeRunner } from "./spike-runner";
import { SPIKES, type SpikeInfo, type SpikeResult } from "./spike-types";

/** Props for {@link DiagnosticsScreen}. */
export interface DiagnosticsScreenProps {
  readonly runner: SpikeRunner;
}

/** Runs the feasibility spikes on this machine and shows their results (doc 01 §8). */
export function DiagnosticsScreen({ runner }: DiagnosticsScreenProps): JSX.Element {
  const results = runner.results.value;
  const active = runner.active.value;
  return (
    <div class="screen screen--narrow">
      <p class="screen__lead">
        Each check answers one question about this computer and browser. Run them on the work laptop
        from the file you will demo. Results also appear in the log on the About page. To check the
        language model connection, use Test connection in Settings.
      </p>
      <div class="button-row">
        <Button
          variant="primary"
          busy={active !== null}
          disabled={active !== null}
          onClick={() => {
            void runner.runAll(SPIKES.map((s) => s.id));
          }}
        >
          Run all
        </Button>
      </div>
      {SPIKES.map((spike) => (
        <SpikeSection
          key={spike.id}
          spike={spike}
          result={results[spike.id]}
          busy={active === spike.id}
          disabled={active !== null}
          runner={runner}
        />
      ))}
    </div>
  );
}

interface SpikeSectionProps {
  readonly spike: SpikeInfo;
  readonly result: SpikeResult | undefined;
  readonly busy: boolean;
  readonly disabled: boolean;
  readonly runner: SpikeRunner;
}

function SpikeSection({ spike, result, busy, disabled, runner }: SpikeSectionProps): JSX.Element {
  const run = (reset = false): void => {
    void runner.run(spike.id, { reset });
  };
  return (
    <Section
      title={spike.title}
      description={spike.question}
      actions={
        <div class="button-row">
          {spike.id === "sp2" ? (
            <Button
              disabled={disabled}
              onClick={() => {
                run(true);
              }}
            >
              Reset marker
            </Button>
          ) : null}
          <Button
            variant="primary"
            busy={busy}
            disabled={disabled}
            onClick={() => {
              run();
            }}
          >
            Run
          </Button>
        </div>
      }
    >
      <p class="muted">Pass: {spike.passCondition}</p>
      {result ? <SpikeOutcome result={result} /> : null}
    </Section>
  );
}

function SpikeOutcome({ result }: { readonly result: SpikeResult }): JSX.Element {
  const tone = result.pass === null ? "neutral" : result.pass ? "ok" : "danger";
  const label = result.pass === null ? "Next step needed" : result.pass ? "Passed" : "Failed";
  return (
    <div class="spike-outcome">
      <p>
        <StatusPill tone={tone}>{label}</StatusPill> {result.summary}
      </p>
      <KeyValue
        items={[
          ...Object.entries(result.details).map(([k, v]) => [k, String(v)] as const),
          ["duration", `${Math.round(result.durationMs)} ms`],
        ]}
      />
    </div>
  );
}
