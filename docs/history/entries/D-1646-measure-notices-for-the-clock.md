## D-1646: The clock's width is measured, not styled

Whether a notice takes room in the clock's row depends on what is hidden, closed or moved, which a
style rule cannot tell. `notices.ts` already measures the bottom row, so it sets the width too.
