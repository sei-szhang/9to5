## SCR-1691: Readable room signs, and signs in Topple & Co.

- Date / milestone: 2026-12-24
- Status: implemented
- Spec sections affected: 07 §2

Asked by the human, who saw no room signs in the shipped worlds. Topple & Co. had no room labels,
and a room without a label gets no sign. The test worlds had signs, but small, with names cut off.

- Topple & Co.'s rooms are labeled with their names (not stairs, elevators or corridors). The
  company has no room numbers.
- Signs are larger (0.64 × 0.36 m). Long text wraps and shrinks instead of being cut.
- A sign, a map label and a room line say a name once: a name equal to the label, or holding the
  room number, is not repeated.
- The world best practices and the blueprint rules in Create from AI ask for a label on every room.
