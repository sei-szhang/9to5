export type Tuple = [
  {
    url: {
      uri: string;
      startLine: number;
      startColumn: number;
      endLine: number;
      endColumn: number;
    };
  },
  number,
];
export interface FileRow {
  path: string;
  area: string;
  [column: string]: string | number;
}
export interface FunctionRow {
  path: string;
  area: string;
  line: number;
  complexity?: number;
  lines?: number;
}
export interface DependencyRow {
  path: string;
  name: string;
  version: string;
  uses: number;
}
export interface Totals {
  files: number;
  lines: number;
  code: number;
  comments: number;
  statements: number;
  functions: number;
  tests: number;
  complexity: number;
  averageComplexity: number;
  overLimit: number;
}
export interface MetricsSummary {
  limit: number;
  total: Totals;
  areas: (Totals & { name: string })[];
  folders: (Totals & { name: string })[];
  mostComplex: FunctionRow[];
  longest: FunctionRow[];
  packages: { name: string; version: string; files: number; uses: number }[];
}
export function fileRows(results: Record<string, unknown[]>, root: string): FileRow[];
export function functionRows(results: Record<string, unknown[]>, root: string): FunctionRow[];
export function dependencyRows(results: Record<string, unknown[]>): DependencyRow[];
export function summarizeMetrics(
  files: FileRow[],
  functions: FunctionRow[],
  dependencies: DependencyRow[],
): MetricsSummary;
export function toCsv(columns: string[], rows: object[]): string;
