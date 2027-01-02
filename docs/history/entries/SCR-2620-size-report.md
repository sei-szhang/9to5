## SCR-2620: Line counts by language, folder and file

Asked by: human (2027-01-01). `scripts/sloc.sh` (`tools/sloc.mjs`) counts total lines and lines of
code for every text file git tracks, by area, language, folder and file. Data (JSON, SVG) and
documents are listed by language only, so they do not swamp the code totals. `tools/loc.mjs`, which
needed `cloc`, is gone.
