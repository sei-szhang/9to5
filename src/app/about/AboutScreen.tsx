import { useEffect, useState } from "preact/hooks";
import type { JSX } from "preact";
import type { CapabilityReport, CapabilityState, CapabilityStatus, LogEntry } from "../../core";
import {
  Button,
  KeyValue,
  Section,
  StatusPill,
  Table,
  type PillTone,
  logoUrl as logo,
} from "../../ui";
import type { AppServices } from "../composition-root";
import { downloadText } from "../download";
import { hrefFor } from "../router";
import { BUILD } from "../build-info";

/** Number of log lines shown on screen; the export contains the whole buffer. */
const VISIBLE_LOG_LINES = 40;

const STATE_TONE: Record<CapabilityState, PillTone> = {
  ok: "ok",
  degraded: "warn",
  missing: "danger",
};
const STATE_LABEL: Record<CapabilityState, string> = {
  ok: "Available",
  degraded: "Limited",
  missing: "Missing",
};

const ABOUT =
  "Turns office floor plan screenshots into a building you can walk through. Everything runs " +
  "in this browser; floor plans never leave this computer.";

/** Which AI made which assets (also in the README). */
const AI_CREDITS: readonly (readonly [string, string])[] = [
  [
    "Claude",
    "Code, worlds, 3D models, pictures, sound effects; Paper Trail, Window Seat and the world songs: Tiptoe Toy Parade, Six Turns of the Sail, Four Little Questions, Strictly Speaking, Heroic, Mostly, One More Coin, Late Edition, Departure Chime",
  ],
  [
    "ChatGPT",
    "Clock In, First Light, Coffee Before the Elevator and The Door Ajar; synthetic test floor plans",
  ],
  [
    "Gemini",
    "Desk Bell Routine, Before the First Cup, Ink and Morning Light, Arrival at Desk Four and Wind-up Waltz",
  ],
  ["ElevenLabs (elevenlabs.io)", "Greeting voices"],
];

/** Props for {@link AboutScreen}. */
export interface AboutScreenProps {
  readonly services: AppServices;
}

/** Version, build hash, capability probe and log (FR-APP-05, FR-PLT-04). */
export function AboutScreen({ services }: AboutScreenProps): JSX.Element {
  const [report, setReport] = useState<CapabilityReport | undefined>();
  const [probing, setProbing] = useState(false);
  const probe = async (): Promise<void> => {
    setProbing(true);
    const task = services.status.startTask("Checking browser capabilities");
    try {
      setReport(await services.probeCapabilities());
    } finally {
      task.done();
      setProbing(false);
    }
  };
  useEffect(() => {
    void probe();
  }, []);
  return (
    <div class="screen screen--narrow">
      <Section title="Nine to Five">
        <img src={logo} alt="Nine to Five logo" width="64" height="64" />
        <p>{ABOUT}</p>
        <ManualLink />
        <KeyValue
          items={[
            ["Version", BUILD.version],
            ["Build", buildCell()],
            ["Built", BUILD.date || "Unknown"],
            ["Opened from", report ? describeProtocol(report.protocol) : "…"],
            ["Browser", report?.userAgent ?? "…"],
          ]}
        />
      </Section>
      <Credits />
      <Section
        title="Browser capabilities"
        description="Checked at startup. Limited items have a fallback, listed with them."
        actions={
          <div class="button-row">
            <a class="ui-button ui-button--secondary" href={hrefFor("diagnostics")}>
              Open diagnostics
            </a>
            <Button busy={probing} onClick={() => void probe()}>
              Check again
            </Button>
          </div>
        }
      >
        <Table<CapabilityStatus>
          caption="Browser capabilities"
          rows={report?.items ?? []}
          rowKey={(r) => r.id}
          empty="Checking…"
          columns={[
            { key: "label", header: "Capability", cell: (r) => r.label, width: "11rem" },
            {
              key: "state",
              header: "Status",
              width: "8rem",
              cell: (r) => (
                <StatusPill tone={STATE_TONE[r.state]}>{STATE_LABEL[r.state]}</StatusPill>
              ),
            },
            {
              key: "detail",
              header: "Detail",
              cell: (r) => (
                <>
                  {r.detail}
                  {r.fallback ? <div class="muted">Fallback: {r.fallback}</div> : null}
                </>
              ),
            },
          ]}
        />
      </Section>
      <LogSection services={services} />
    </div>
  );
}

function Credits(): JSX.Element {
  return (
    <Section title="AI credits">
      <KeyValue items={AI_CREDITS} />
    </Section>
  );
}

function LogSection({ services }: { readonly services: AppServices }): JSX.Element {
  const [entries, setEntries] = useState<readonly LogEntry[]>(() => services.logger.snapshot());
  useEffect(
    () =>
      services.logger.subscribe(() => {
        setEntries(services.logger.snapshot());
      }),
    [],
  );
  return (
    <Section
      title="Log"
      description="Lifecycle events and warnings from this session. API keys are redacted."
      actions={
        <Button
          onClick={() => {
            downloadText("9to5-log.txt", services.logger.exportText());
          }}
        >
          Export log
        </Button>
      }
    >
      <pre class="log-view" tabIndex={0} aria-label="Log entries">
        {entries
          .slice(-VISIBLE_LOG_LINES)
          .map(
            (e) =>
              `${(e.atMs / 1000).toFixed(1).padStart(7)}s  ${e.level.padEnd(5)}  ${e.source}: ${e.message}`,
          )
          .join("\n") || "No entries yet."}
      </pre>
    </Section>
  );
}

function describeProtocol(protocol: CapabilityReport["protocol"]): string {
  if (protocol === "file") return "Local file (file://)";
  if (protocol === "http") return "Local server (http)";
  return "Other";
}

/** The build hash, or a note when the file was built without git (D-080). */
function buildCell(): JSX.Element | string {
  return BUILD.hash === "dev" ? "Development build (no git)" : <code>{BUILD.hash}</code>;
}

/** The About screen's way into the manual (doc 11). */
function ManualLink(): JSX.Element {
  return (
    <p>
      <a href={hrefFor("manual")}>Read the user manual</a>
    </p>
  );
}
