import type { ComponentChildren, JSX } from "preact";

/** Props for {@link Field}. */
export interface FieldProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly error?: string | undefined;
  readonly children: ComponentChildren;
}

/** Label, control, hint and error for one form control. The control must use `id`. */
export function Field({ id, label, hint, error, children }: FieldProps): JSX.Element {
  return (
    <div class="ui-field">
      <label class="ui-field__label" for={id}>
        {label}
      </label>
      {children}
      {hint ? (
        <span class="ui-field__hint" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span class="ui-field__error" id={`${id}-error`} role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

/** ARIA attributes linking a control to its field hint and error. */
export function describedBy(
  id: string,
  hasHint: boolean,
  error: string | undefined,
): { "aria-describedby"?: string; "aria-invalid"?: boolean } {
  const ids = [hasHint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ");
  return {
    ...(ids ? { "aria-describedby": ids } : {}),
    ...(error ? { "aria-invalid": true } : {}),
  };
}
