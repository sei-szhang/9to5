/** A signed number with a real minus sign. */
export function signed(n: number): string {
  return n >= 0 ? `+${String(n)}` : `\u2212${String(-n)}`;
}

/** "A", "B", "C"… for the nth answer of a multiple-choice question. */
export function choiceLetter(index: number): string {
  return String.fromCharCode(65 + (index % 26));
}
