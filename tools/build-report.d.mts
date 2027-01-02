/** Totals and failed test cases of a JUnit XML file as Vitest writes it. */
export function summarizeJunit(xml: string): {
  tests: number;
  failures: number;
  errors: number;
  skipped: number;
  seconds: number;
  files: number;
  failed: string[];
};
/** Component counts of a CycloneDX document; `runtime` leaves out development dependencies. */
export function summarizeSbom(sbom: object): { total: number; runtime: string[] };
/** Findings of SARIF documents, most severe first. */
export function summarizeSarif(
  documents: object[],
): { level: string; ruleId: string; where: string; message: string }[];
/** Totals, per-module rows and the least covered files of Vitest's coverage summary. */
export function summarizeCoverage(summary: object): {
  total: string[];
  modules: string[][];
  least: (string | number)[][];
};
