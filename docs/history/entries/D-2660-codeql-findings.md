## D-2660: How the CodeQL findings were fixed

- "Random play" and "Random scenario" use `randomUnit` in `platform`: nothing depends on the pick
  being secret, so the cryptographic source and its rounding are gone.
- The manual's `<!-- name -->` lines are read as text (`app/manual/directive.ts`), not with a pattern
  that looks like a filter for HTML comments.
- A function that ends in a `switch` over every case now ends with `assertNever` (`core`): the
  compiler still rejects a missing case, and no path returns nothing by accident.
