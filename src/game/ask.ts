/**
 * Asking a timed question: any window calls {@link askQuestion}, and the question dialog opens on
 * top of it, so that closing the question leads back to where the player was.
 */

/** A question to ask. */
export type Question =
  | { readonly kind: "talk"; readonly colleagueId: string }
  | { readonly kind: "social"; readonly colleagueId: string }
  | { readonly kind: "trivia"; readonly attemptId: string }
  | { readonly kind: "meeting"; readonly meetingId: string };

let show: ((q: Question) => void) | undefined;

/** Opens the question dialog. */
export function askQuestion(q: Question): void {
  show?.(q);
}

/** The dialog's end of {@link askQuestion}; returns how to take it away again. */
export function onQuestion(fn: (q: Question) => void): () => void {
  show = fn;
  return () => {
    if (show === fn) show = undefined;
  };
}
