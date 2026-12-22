/** A folder name from a title: lower-case letters, digits, dash; "scenario" when nothing is left. */
export function folderName(title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^\w.-]+/g, "-")
    .replace(/[._]+/g, "-")
    .replace(/^[^a-z0-9]+|-+$/g, "");
  return slug || "scenario";
}

/** `name`, or `name-2`, `name-3`, ... when a scenario with that id already exists. */
export function freeName(name: string, taken: ReadonlySet<string>): string {
  if (!taken.has(`user/${name}`)) return name;
  let n = 2;
  while (taken.has(`user/${name}-${String(n)}`)) n += 1;
  return `${name}-${String(n)}`;
}
