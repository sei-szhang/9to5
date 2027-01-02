## SCR-2621: CodeQL metrics and coverage in the build report

Asked by: human (2027-01-01). The CodeQL job runs the JavaScript pack's Metrics queries on the
database it has just analyzed (`tools/codeql-metrics.mjs`), and the build report shows them with
coverage and code size. The job also runs the code quality queries, not only the security ones.
CodeQL's duplicated and similar line queries return nothing, so the report leaves them out.
