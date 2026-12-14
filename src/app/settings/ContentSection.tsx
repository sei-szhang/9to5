import { useState } from "preact/hooks";
import type { JSX } from "preact";
import type { PackSummary, Settings } from "../../core";
import { formatIssue, type ValidationResult } from "../../content";
import { Button, Section, StatusPill, Table } from "../../ui";
import type { AppServices } from "../composition-root";

/** Issues shown in the report modal; the log has the rest. */
const MAX_LISTED_ISSUES = 25;

/** Props for {@link ContentSection}. */
export interface ContentSectionProps {
  readonly services: AppServices;
  readonly draft: Settings;
  readonly update: (change: (next: Settings) => void) => void;
}

/** Settings → Content: lists packs, imports `.9to5pack.json` files with a validation report (FR-CNT-02). */
export function ContentSection({ services, draft, update }: ContentSectionProps): JSX.Element {
  const packs = services.packs.packs.value;
  const [importing, setImporting] = useState(false);
  const activeMissing = !packs.some((p) => p.id === draft.content.activePackId);
  const importPack = async (): Promise<void> => {
    const file = await services.files.openFile([".json"]);
    if (!file) return;
    setImporting(true);
    const task = services.status.startTask(`Checking ${file.name}`);
    try {
      const result = await services.packs.importText(await file.text(), new Date().toISOString());
      if (result.stored)
        services.status.notify(
          "success",
          `Imported ${result.validation.pack?.title ?? file.name}.`,
        );
      void showReport(services, file.name, result.validation, result.refusal);
    } finally {
      task.done();
      setImporting(false);
    }
  };
  return (
    <Section
      title="Content"
      description="Content packs hold the people, quests and lessons of the work week. The active pack is used when Phase 2 gameplay arrives."
      actions={
        <Button busy={importing} onClick={() => void importPack()}>
          Import pack…
        </Button>
      }
    >
      <Table<PackSummary>
        caption="Content packs"
        rows={packs}
        rowKey={(p) => p.id}
        columns={[
          {
            key: "active",
            header: "Active",
            width: "5rem",
            cell: (p) => (
              <input
                type="radio"
                name="active-pack"
                aria-label={`Use ${p.title}`}
                checked={draft.content.activePackId === p.id}
                onChange={() => {
                  update((s) => (s.content.activePackId = p.id));
                }}
              />
            ),
          },
          { key: "title", header: "Pack", cell: (p) => <PackName pack={p} /> },
          { key: "version", header: "Version", width: "6rem", cell: (p) => p.version },
          {
            key: "actions",
            header: "",
            width: "7rem",
            cell: (p) =>
              p.bundled ? (
                <StatusPill tone="neutral">Bundled</StatusPill>
              ) : (
                <Button small variant="ghost" onClick={() => void services.packs.remove(p.id)}>
                  Remove
                </Button>
              ),
          },
        ]}
      />
      {activeMissing ? (
        <p class="muted">
          <StatusPill tone="warn">Missing</StatusPill> The active pack "{draft.content.activePackId}
          " is not installed. Choose another pack.
        </p>
      ) : null}
    </Section>
  );
}

function PackName({ pack }: { readonly pack: PackSummary }): JSX.Element {
  return (
    <>
      {pack.title}
      <div class="muted">
        <code>{pack.id}</code>
      </div>
    </>
  );
}

/** Shows the validator's findings for an imported file. */
function showReport(
  services: AppServices,
  fileName: string,
  result: ValidationResult,
  refusal: string | undefined,
): Promise<unknown> {
  const accepted = result.errors.length === 0 && refusal === undefined;
  for (const issue of [...result.errors, ...result.warnings]) {
    services.logger.info("content", `${issue.severity}: ${formatIssue(issue)}`);
  }
  return services.modals.open({
    title: accepted ? "Content pack imported" : "Content pack not imported",
    render: (close) => (
      <>
        <p>
          <StatusPill tone={accepted ? "ok" : "danger"}>
            {accepted ? "Valid" : "Rejected"}
          </StatusPill>{" "}
          {fileName}: {result.errors.length} errors, {result.warnings.length} warnings
          {result.codeChecked ? ", all challenge code run" : ""}.
        </p>
        {refusal ? <p>{refusal}</p> : null}
        <IssueList title="Errors" issues={result.errors.map(formatIssue)} />
        <IssueList title="Warnings" issues={result.warnings.map(formatIssue)} />
        {result.report ? (
          <p class="muted">
            Quests: {result.report.counts.quests ?? 0}. Estimated content:{" "}
            {result.report.estimatedContentGameMinutes} game minutes for{" "}
            {result.report.availableGameMinutesAfterOverhead} available (ratio{" "}
            {result.report.contentToTimeRatio}).
          </p>
        ) : null}
        <div class="ui-modal__actions">
          <Button
            variant="primary"
            onClick={() => {
              close(undefined);
            }}
          >
            Close
          </Button>
        </div>
      </>
    ),
  });
}

function IssueList({
  title,
  issues,
}: {
  readonly title: string;
  readonly issues: readonly string[];
}): JSX.Element | null {
  if (issues.length === 0) return null;
  const shown = issues.slice(0, MAX_LISTED_ISSUES);
  return (
    <div>
      <h3 class="issue-list__title">{title}</h3>
      <ul class="issue-list">
        {shown.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      {issues.length > shown.length ? (
        <p class="muted">…and {issues.length - shown.length} more in the log.</p>
      ) : null}
    </div>
  );
}
