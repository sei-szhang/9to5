/** Request to grade an open answer against a rubric (Phase 2, ADR-013). */
export interface GradeRequest {
  readonly rubricId: string;
  readonly question: string;
  readonly answer: string;
}

/** Grade on the 0–5 scale with per-criterion scores. */
export interface GradeResult {
  readonly overall: number;
  readonly criteria: Readonly<Record<string, number>>;
  readonly feedback: string;
  readonly source: "llm" | "cache" | "fallback";
}

/** Grades an open answer against a rubric, built on the LLM port (Phase 2). */
export interface GraderPort {
  grade(request: GradeRequest, signal?: AbortSignal): Promise<GradeResult>;
}
