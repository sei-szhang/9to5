import type { JSX } from "preact";
import type { FileVerdict } from "./validate-file";

/** What Validate JSON found: a line, then each thing to fix. */
export function Verdict(props: { readonly verdict: FileVerdict | undefined }): JSX.Element {
  const v = props.verdict;
  return (
    <div class="scn-verdict" aria-live="polite">
      {v ? <p class={v.ok ? "muted" : "scn-detail__missing"}>{v.summary}</p> : null}
      {v && v.problems.length > 0 ? (
        <ul class="scn-detail__missing">
          {v.problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
