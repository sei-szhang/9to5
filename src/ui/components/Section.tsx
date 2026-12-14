import type { ComponentChildren, JSX } from "preact";

/** Props for {@link Section}. */
export interface SectionProps {
  readonly title: string;
  readonly description?: string;
  /** Controls shown at the right of the heading. */
  readonly actions?: ComponentChildren;
  readonly children?: ComponentChildren;
}

/** A titled group of related content, separated by a rule (settings, about). */
export function Section({ title, description, actions, children }: SectionProps): JSX.Element {
  return (
    <section class="ui-section" aria-label={title}>
      <div class="ui-section__head">
        <div>
          <h2 class="ui-section__title">{title}</h2>
          {description ? <p class="ui-section__description">{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
