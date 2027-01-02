export interface Counts {
  files: number;
  lines: number;
  sloc: number;
}
export interface MeasuredFile {
  path: string;
  area: string;
  language: string;
  kind: "code" | "data" | "docs";
  lines: number;
  sloc: number;
}
export interface SlocSummary {
  total: Counts;
  areas: (Counts & { name: string })[];
  languages: (Counts & { name: string; kind: string })[];
  folders: (Counts & { name: string })[];
  files: MeasuredFile[];
}
/** Lines of a script file that hold code (not blank, not only comments). */
export function countScriptSloc(text: string): number;
/** Lines of a style sheet that hold rules (not blank, not only comments). */
export function countStyleSloc(text: string): number;
export function measureFile(path: string, text: string): MeasuredFile | undefined;
export function summarizeSloc(rows: MeasuredFile[]): SlocSummary;
export function formatSloc(summary: SlocSummary, options?: { allFiles?: boolean }): string;
export function measureRepo(root?: string): MeasuredFile[];
