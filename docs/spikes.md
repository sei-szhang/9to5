# Spike results (doc 01 §8)

Two environments:

- **Build machine:** Linux container, headless Chrome 158, **no GPU** (Mesa llvmpipe software
  renderer). Automated with `npm run spikes` against `dist/9to5.html` from `file://`. Full output:
  `test-output/spikes.json`.
- **Work laptop:** pending. Run each spike from **About → Open diagnostics** in the `9to5.html` you
  will demo. Record the results in the last column.

| Spike | Question | Build machine result | Verdict | Work laptop |
|---|---|---|---|---|
| SP-1 | Tesseract.js fully offline from `file://` | 6/6 floor 1 room labels read exactly. Engine start 340 ms, recognition 97 ms. Network disabled and every non-local request blocked: **0 requests**, 0 console errors. | **Pass** | Pending: disconnect the network, run SP-1 |
| SP-2 | IndexedDB persists across browser restarts for `file://` | Marker written, Chrome fully closed and relaunched with the same profile, marker found. `persisted()` = false (best-effort storage), quota 10 GB. | **Pass** (on this profile) | Pending: run SP-2, quit Chrome completely, reopen, run SP-2 again |
| SP-3 | LLM endpoint reachable from a `null` origin | Mock OpenAI endpoint. With CORS headers on loopback: **pass** (OPTIONS preflight, then GET `/models`). Without CORS headers: **fails** at the preflight with a clear message. Non-loopback IP with CORS: **pass**. The API key never appears in the page text or the log. | **Pass when the server sends CORS headers** | Pending: enter your endpoint in Settings, save, run SP-3 |
| SP-4 | 10k instanced boxes at ≥ 50 FPS | 10.4 FPS, p95 100 ms/frame, 1 draw call, 120k triangles, 1280×720, on a CPU renderer. Below the bar here as expected; this machine has no GPU. | **Not measurable here** | Pending: run SP-4 (it covers the window for about 6 s) |

## Findings that changed the build

1. **Blob workers from `file://` cannot load other blob URLs.** The first SP-1 run failed: the
   Tesseract worker could not `importScripts` the core from a second blob URL, because each
   `file://` context has its own opaque origin. Fix: the worker blob now contains the core, the
   worker script and a `fetch` shim that serves the embedded language model (D-005, SCR-005). SP-5
   (code sandbox, M2) must follow the same rule.
2. **`labelAt` in the truth files is the text baseline.** Crops must sit above it. Otsu
   binarization after a 3× bilinear upscale reads labels on both gray floor and green overlay
   (D-016). This is input for importer stage S4.
3. **CORS is the only requirement for SP-3.** From `file://` the request carries `Origin: null` and
   a preflight (because of the `Authorization` header). The endpoint must answer the preflight with
   `Access-Control-Allow-Origin` (`*` or `null`) and allow the `authorization` and `content-type`
   headers. Open WebUI has a CORS origin setting; check that it permits this. If it does not, the
   fallback is `npm run serve`, plus that origin in the server's allow-list, or the offline content
   packs.
4. **Local network access.** Headless Chrome 158 did not prompt before letting a `file://` page call
   loopback or LAN addresses. A desktop Chrome with Local Network Access enforcement may ask
   once for permission to connect to devices on the local network. Allow it, or run SP-3 again
   after allowing it in site settings.

## Reproduce

```sh
npm run build
npm run spikes          # CHROME_PATH=/path/to/chrome to use a specific browser
```
