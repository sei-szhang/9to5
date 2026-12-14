import type { ComponentChildren, JSX } from "preact";

/** Props for {@link KeyValue}. */
export interface KeyValueProps {
  readonly items: readonly (readonly [string, ComponentChildren])[];
}

/** Two-column term/description list. */
export function KeyValue({ items }: KeyValueProps): JSX.Element {
  return (
    <dl class="ui-kv">
      {items.map(([term, value]) => (
        <>
          <dt key={`${term}-t`}>{term}</dt>
          <dd key={`${term}-d`}>{value}</dd>
        </>
      ))}
    </dl>
  );
}
