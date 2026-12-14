import { COLLECTIONS, type ValidationContext } from "./context";

const KEBAB = /^[a-z0-9-]+$/;

/** Rule 2: IDs are unique across the pack, kebab-case and carry their type prefix. */
export function checkIds(ctx: ValidationContext): void {
  const seen = new Set<string>();
  for (const [collection, , prefix] of COLLECTIONS) {
    ctx.pack[collection].forEach((item, i) => {
      const where = `${collection}[${i}] (${item.id})`;
      if (!item.id.startsWith(prefix)) ctx.error(where, `id must start with '${prefix}'`);
      if (!KEBAB.test(item.id)) ctx.error(where, "id must be kebab-case");
      if (seen.has(item.id)) ctx.error(where, `duplicate id '${item.id}'`);
      seen.add(item.id);
    });
  }
}
