## D-2711: The large rule files are folders

Refactoring R10: `geometry.ts`, `package.ts`, `autoplay.ts`, `access-check.ts`, `minigames/rules.ts`,
`office.ts` and `progress.ts` are each a folder with an `index.ts` that keeps the old public names,
so no importer changed. The code moved as it was; there is no change in behavior.
