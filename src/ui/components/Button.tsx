import type { ButtonHTMLAttributes, ComponentChildren, JSX } from "preact";
import { off } from "../why";

/** What a press does, which sets the color (doc 09 §3). */
type ButtonVariant =
  "primary" | "secondary" | "go" | "again" | "help" | "control" | "ghost" | "danger";

/** Props for {@link Button}. */
export interface ButtonProps extends Omit<ButtonHTMLAttributes, "size"> {
  readonly variant?: ButtonVariant;
  readonly small?: boolean;
  /** Shows a spinner and disables the button. */
  readonly busy?: boolean;
  /** Why the button is off: it shows grayed, and says so when pressed. */
  readonly why?: string | false | undefined;
  /** `why` counts down, so it is shown live. */
  readonly ticks?: boolean;
  readonly children?: ComponentChildren;
}

/** Design-system button. Always `type="button"` unless a type is given. */
export function Button({
  variant = "secondary",
  small = false,
  busy = false,
  disabled,
  why,
  ticks,
  type = "button",
  children,
  ...rest
}: ButtonProps): JSX.Element {
  const classes = ["ui-button", `ui-button--${variant}`, small ? "ui-button--small" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <button
      {...rest}
      type={type}
      class={classes}
      disabled={busy || (!why && Boolean(disabled))}
      {...off(why, ticks)}
      aria-busy={busy}
    >
      {busy ? <span class="ui-button__spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
