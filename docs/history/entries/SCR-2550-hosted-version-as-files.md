## SCR-2550: The hosted version is separate files; the single file stays for local use

- Date / milestone: 2027-01-01 wave, point 33 (refactoring R7, R8)
- Status: implemented
- Spec sections affected: doc 02 §6 and §7, doc 10 (CI), ADR-002
- Change: human decision. `dist/9to5.html` stays one file that opens with a double-click. The hosted
  version is a small page that downloads worlds, models, pictures, sounds and fonts as files when
  they are needed, with no file over 25 MB, checked in CI, and it no longer offers the single file.
  Failed downloads are tried three times, then reported; a reload tries again. The shipped worlds'
  JSON is minified in both builds, so the sizes the lists show are smaller.
- Reason: hosts such as Cloudflare Pages limit each file to 25 MiB, and a page that holds every
  world made every visitor download all of them.
- Impact on other modules / phases: code that reads a shipped world beyond what the lists show calls
  `loadFolder` first. The address `/9to5.html` of the Pages site is gone.
