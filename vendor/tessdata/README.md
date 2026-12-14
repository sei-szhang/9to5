# Vendored Tesseract language data

| File | Source | License |
|---|---|---|
| `eng.traineddata.gz` | `tesseract-ocr/tessdata_fast` (`main/eng.traineddata`), gzipped with `gzip -9` | Apache-2.0 |

`eng.traineddata.sha256` is the checksum of the uncompressed file. It is vendored so the
single-file build is reproducible offline (ADR-009, spike SP-1).
