/** An expected domain failure (doc 02 §8). Exceptions are reserved for programmer errors. */
export interface DomainError {
  readonly code: string;
  readonly message: string;
}

/** Success or expected failure. */
export type Result<T, E = DomainError> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

/** Wraps a value in a successful result. */
export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

/** Wraps an error in a failed result. */
export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

/** Builds a {@link DomainError}. */
export function domainError(code: string, message: string): DomainError {
  return { code, message };
}

/** Returns the value of a successful result or the fallback. */
export function unwrapOr<T, E>(result: Result<T, E>, fallback: T): T {
  return result.ok ? result.value : fallback;
}
