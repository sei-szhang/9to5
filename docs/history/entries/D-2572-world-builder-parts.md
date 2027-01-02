## D-2572: the world builder is one file per part, and worlds share their helpers

- Date: 2027-01-02
- Decision: `tools/worlds/kit.mjs` was one file of 958 lines around one long function. It is now a
  short list of steps, with each step in `tools/worlds/kit/`. The helpers that several worlds had
  copied (`mail`, `talk`, `quiz`, `wall` and others) are in `tools/worlds/parts.mjs`, and a blueprint
  of several floors is put together in `kit/blueprint.mjs` instead of in three worlds. ESLint holds
  the builder to the same complexity and length limits as the game; the files that only draw shapes
  are exempt.
- Reason: a new world started as a copy of an old one, helpers and all, so a fix in one world never
  reached the others.
- Check: all seven story worlds were built again and every file in `content/` came out the same.
