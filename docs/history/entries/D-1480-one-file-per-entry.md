## D-1480: One file per new log entry

- Date: 2026-12-23
- Every branch appended to the end of the two history logs, so each merge broke the next pull
  request. New entries are files in `docs/history/entries/`; `tools/fold-history.mjs` puts them into
  the logs between rounds of work. A merge driver was not used: GitHub ignores it.
