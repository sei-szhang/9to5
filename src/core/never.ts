/**
 * Ends a function after a `switch` that covers every case: the compiler rejects the call while a
 * case is missing, and a value from outside the types fails loudly instead of returning nothing.
 */
export function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}
