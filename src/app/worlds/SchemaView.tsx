import type { JSX } from "preact";
import { schemaDocsFor } from "./schema-docs";

/** The Schema sub-tab: the schema file (or files) this JSON must match, read-only. */
export function SchemaView(props: {
  readonly format: string;
  readonly text: string | undefined;
}): JSX.Element {
  let doc: unknown;
  try {
    doc = JSON.parse(props.text ?? "null");
  } catch {
    doc = null;
  }
  const schemas = schemaDocsFor(props.format, doc);
  if (schemas.length === 0) return <p class="muted">There is no schema for this file.</p>;
  return (
    <div class="scn-pane">
      {schemas.map((s) => (
        <section key={s.name}>
          <strong>{s.name}</strong>
          <span class="muted"> · read-only</span>
          <textarea class="fp-json__text" readOnly wrap="off" aria-label={s.name} value={s.text} />
        </section>
      ))}
    </div>
  );
}
