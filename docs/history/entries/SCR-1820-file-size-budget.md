## SCR-1820: The built file may be up to 100 MB

The size budget of `9to5.html` goes from 35 MB to 100 MB (human, 2026-12-26), to leave room for
the art of selectable rendering styles. `npm run size-budget`, the GitLab pipeline, the
requirements and ADR-002 follow. A file near the new limit would be slow to open on a phone.
