// Which part of the project a file is in, for the size and metrics reports. No dependencies, so
// the CodeQL job can use it without installing any.
const IS_TEST = /\.(test|perf\.test|bench)\.tsx?$/;

/** The part of the project a file belongs to, by its path from the repository root. */
export function areaOf(path) {
  const top = path.split("/")[0];
  if (top === "test" || IS_TEST.test(path)) return "tests";
  if (top === "src") return "app";
  if (top === "tools" || top === "scripts") return "tools";
  if (top === "content") return "content";
  if (top === "docs") return "docs";
  return "other";
}
