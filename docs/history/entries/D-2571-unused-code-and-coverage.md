## D-2571: Unused code fails CI, and coverage counts the screens

`npm run unused` (knip, a dev dependency) fails on a file, export or package nothing uses, and a test fails on a
style class no screen uses. Removed with it: functions only their own tests called, 10 style classes
and the `export` of about 230 names used in one file. Coverage left out the screens (`.tsx`) and the
WebGL files (D-009, D-037), which hid how little of them is tested; now every source file counts, and
each module has a minimum that only goes up.
