# Vectorizer.AI SVG Export

A Tampermonkey userscript that lets you download the fully vectorized SVG from [vectorizer.ai](https://vectorizer.ai) for free — without paying for a download.

## How it works

Vectorizer.AI renders the vectorized result onto canvases through the `Path2D` API, split into **tiles** (only visible tiles are drawn, and tile canvases are reused). This script:

1. Patches `window.Path2D` to record every path command (`moveTo`, `lineTo`, `bezierCurveTo`, `arc`, `ellipse`, etc.) as SVG path data.
2. Patches `CanvasRenderingContext2D.fill()` / `stroke()` to capture each drawn path together with its transform matrix, fill/stroke style and alpha. Captures accumulate across all tile canvases and are deduplicated by path + matrix.
3. Adds a floating **⬇ SVG** button in the bottom-right corner (draggable — the position is saved in `localStorage`). Clicking it opens a **preview modal**: the rebuilt SVG is rendered live, with controls to fix clipped or missing content before saving:
   - **Layers** — how many tile/render groups to include (auto = all fragments of the current render). Fills and outlines are drawn in separate passes with different DPR scales; the script normalizes them to one scale, so both end up in the preview.
   - **Edge padding** — extra margin around the real content bounding box, in % (fixes shapes cut off at the edges).
   - **Merge tiles** — replaces each tile's pan offset with a common one, so tile fragments line up into one image. Turn it off if objects get shifted.
4. The `viewBox` is computed from the actual geometry (including transforms), not from the canvas size, so content outside the canvas is no longer cropped.

> Because vectorizer.ai only rasterizes the tiles it needs, panning/zooming the result once before exporting makes the script collect the whole picture. The preview always shows exactly what will be saved.

Debug helpers are exposed on `window`:

| Helper | Description |
|---|---|
| `__vzCaptured` | Array of captured path draws (deduplicated) |
| `__vzCollect(opts)` | Groups captured paths into layers; returns `{ groups, items, layers, autoLayers }` |
| `__vzBuild(opts)` | Rebuilds and returns the `<svg>` element (`{ layers, pad, merge }`) |
| `__vzExport()` | Opens the preview modal (same as the button) |
| `__vzDownload()` | Downloads immediately with the current slider values |
| `__vzInfo` | Info about the last build (layer count, path count, viewBox) |
| `__vzClear()` | Clears the captured path buffer |
| `__vzMarkers` | Installation progress markers |

## Installation

1. Install a userscript manager in your browser:
   - [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Edge, Firefox, Safari)
   - or [Violentmonkey](https://violentmonkey.github.io/) / [Greasemonkey](https://www.greasespot.net/)
2. Click this link to install the script directly from this repository:

   **[➤ Install `vectorizer-ai-svg-export.user.js`](../../raw/main/vectorizer-ai-svg-export.user.js)**

   Or install it manually:
   - Tampermonkey → **Dashboard** → **+** (new script)
   - Paste the contents of [`vectorizer-ai-svg-export.user.js`](vectorizer-ai-svg-export.user.js)
   - Save (`Ctrl+S`)

## Usage

1. Open <https://vectorizer.ai> and upload/vectorize an image.
2. Wait for vectorization to finish — the floating button in the bottom-right corner shows how many paths were captured, e.g. `⬇ SVG (10)`. You can drag it anywhere on the page; the position is remembered across reloads:

   ![Vectorized result with the floating SVG export button](screenshots/02-result-with-button.png)

3. Click the button — a preview modal opens. Check that everything is visible, then adjust if needed:
   - **Layers** — increase it if some elements are missing from the preview.
   - **Edge padding** — increase it if the artwork touches or crosses the edges.
4. Click **⬇ Download SVG** — the file is downloaded and opens as real vector art:

   ![Downloaded SVG opened in the browser](screenshots/03-downloaded-svg.png)

> **Note:** The script must be active *before* the vectorized result is rendered. If you install/enable it while a result is already on screen, just re-run or re-upload the image.

## Limitations

- Only canvas `Path2D` draws are captured; images or text rendered by other means are not exported.
- `arcTo` and complex transforms are approximated where canvas API semantics differ from SVG.
- The script targets the current vectorizer.ai frontend — a site update may break path capture (check `__vzMarkers` / the console for `[vz-export]` logs).

## Credits

Special thanks to **[@keklick1337](https://github.com/keklick1337)** — this project was inspired by and builds upon his [vectorizer.ai-svg-save-from-console](https://github.com/keklick1337/vectorizer.ai-svg-save-from-console) script. 🙏

## Disclaimer

For personal/educational use only. Respect vectorizer.ai's terms of service.
