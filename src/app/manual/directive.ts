const OPEN = "<!-- ";
const CLOSE = " -->";

/** The name in a manual line that is only `<!-- name -->`, which pulls in shared text. */
export function directiveName(line: string): string | undefined {
  if (!line.startsWith(OPEN) || !line.endsWith(CLOSE)) return undefined;
  const name = line.slice(OPEN.length, -CLOSE.length);
  return /^\S+$/.test(name) ? name : undefined;
}
