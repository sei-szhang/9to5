## D-2731: The play and drawing code is tested in Node

R9 of the refactoring plan. Stand-ins for the canvas, the page, WebGL and Web Audio
(`test/helpers/`) let the play session and the 3D renderer run in unit tests. The loading steps,
the held music and the lost 3D view moved from `use-session.ts` to `play-screen/loading.ts` so that
they can be tested without a screen. Nothing about how the game plays changes.

The minimum line coverage of each module and of the whole rose to what these tests reach. Screen
components (`.tsx`) are still run only by the browser smoke test: unit tests have no page to draw
them in.
