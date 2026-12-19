# JOY STUDIO

A local-first photography workspace for organizing, culling, editing and exporting images. The supplied project is the v59 static web app.

## Run locally

From this folder, start a static server:

```sh
python3 -m http.server 4173
```

Open http://localhost:4173/ in a modern browser. Use localhost or HTTPS for features that require a secure context. Browser support for file access, WebGL and video codecs varies.

No build step or package installation is required. Import photos from the Library or use the bundled samples.

## Checks

With Node.js 22 or newer:

```sh
node tests/i18n-parity.mjs
for file in js/*.js tests/*.mjs; do node --input-type=module --check < "$file" || break; done
```

The remaining acceptance tests drive Chrome through its debugging protocol. Start a separate Chrome profile with remote debugging on port 9223 and serve the app on port 4173. Individual tests may require additional fixtures or environment settings. Review each test header before running it.

## Optional cloud sync

Configure your own Supabase project using `supabase/schema.sql`. In Settings, enter the project URL and public anonymous or publishable key. Never use a service-role key in the browser. Sync and preview uploads are optional.

## Project layout

- `index.html`, `css/`, `js/` — application
- `assets/samples/` — sample photographs
- `tests/` — acceptance and regression tests
- `report-*.html` — historical delivery reports
- `supabase/` — optional cloud schema

RAW display uses embedded previews where available. Check the browser and input format for supported export capabilities.

## v60 workflow update

- The wordmark opens Catalog. The adjacent icon reopens the Welcome Tour.
- Beginner, Intermediate and Professional share the same editing tools. Change the level in Settings → Guidance. Coach opens on request.
- Develop → Light → Auto Light analyzes the unadjusted preview and applies a conservative, undoable tonal recipe. Reapplying after manual changes asks before replacing them.
- Develop's menu offers quick edit copy and paste, with selective copy available in the existing dialog. Command/Ctrl+C and V work in Develop outside text fields. Library and Cull selections support paste.
- Cull supports selecting across the current view and batch deletion. Browser imports go to Recently Deleted. Folder references are unlinked without deleting disk files.
- Smart Sort supports session-scoped removal and restoration through its own Recently Deleted control. Catalog entries and source files remain untouched.

### Verification notes

The new browser workflow check uses 320 generated images. Run `node tests/auto-light.mjs` for deterministic tonal checks and `tests/next-iteration.mjs` against a running local server and Chrome debugging endpoint for the workflow check.

WebGL parity requires a browser with working WebGL2. The CPU fallback is available when WebGL2 is missing. Historical v59 reports describe the original release.

## v61 creative tools

- Develop → Light → Subject mask offers an on-device suggested region. Click the image to choose a different connected colour region, adjust tolerance, invert the selection for the background, and apply local exposure or saturation. The mask is saved with the edit and rendered in exports. This is a colour-based assisted selection and can miss complex edges, hair, or similarly coloured backgrounds. It has no semantic person or sky model. Masks are excluded from XMP and copy/paste.
- Develop’s Presets panel offers suggested looks based on measured brightness, contrast, and colour. Preview or apply a suggestion explicitly.
- Export recipes are available from the Develop menu and selected Catalog or Cull photos. Choose a built-in recipe or save custom JPEG quality, longest edge, format and filename suffix on this device.
- Catalog → More → Find similar photos groups approximate perceptual matches for manual review. It never deletes photos automatically.

Run `node tests/local-mask-and-recipes.mjs` for unit checks. `tests/mask-recipe-browser.mjs` checks masking, suggested looks, export and similarity review against a running local server and Chrome debugging endpoint.

## v62 people masks and RAW development

- Develop → Light → Subject mask automatically selects people on this device. Choose face, skin, hair, clothes or background, click a person to isolate a connected selection, or refine with the add and erase brushes. Manage masks supports up to five local adjustments per photo.
- New camera RAW imports try the bundled LibRaw decoder in a worker. Camera white balance and a fixed automatic brightness baseline are used. The developed preview uses a softer luminance-based tonal response. Export decodes the original again at up to 12,000 pixels on the longest edge.
- Existing RAW entries can use Develop original RAW in the Light panel. Unsupported formats fall back to the embedded camera preview when available. RAW development is limited to supported cameras and the browser's available memory.
- The current editing canvas uses 8-bit sRGB previews. RAW decoding uses 16-bit output before conversion, but the editor is not a full Lightroom-style non-destructive high-bit-depth RAW pipeline. Original files remain unchanged.

The people model and decoder run locally. The model is loaded on first use. See vendor/THIRD_PARTY.md for component licenses. Browser checks in tests/people-raw-flow.mjs and tests/semantic-raw-browser.mjs require a local test-camera.cr2 fixture served at the app root.

## v63 horizon and personal themes

- Crop → Horizon provides a fine angle slider. Auto level opens a two-point guide and an optional image-based estimate. Fill edges zooms to keep the frame filled. The leveled image is cropped after correction, including during export.
- Settings → Appearance includes Atelier Warm, Studio Blue and Your Own Creation. Design your theme accepts a description, offers adjustable background and accent hues, and lets you choose a cat or owl. A supported, already available browser on-device language model can assist. A local palette designer handles other browsers.
- The optional companion can move, sleep and share occasional editing notes. The wizard theme includes an owl. Appearance settings can hide the companion or silence messages. Reduced-motion preferences are respected.

Run `node tests/creation-horizon.mjs` for the detection and palette checks. `tests/creation-browser.mjs` checks the browser interactions with a local server and Chrome debugging endpoint.

## v65 themes, companions and masks

Appearance now offers Atelier Warm, Studio Blue, Amethyst Purple and Your Own Creation. Open Design your theme to preview changes across the site. Choose Harry Potter theme for the illustrated wizard palette, then Apply to whole site to save it.

The small companion can roam, sleep, be dragged or moved with arrow keys. Turn it off or silence its notes in Appearance.

Subject masks include a selection, adjusted and original preview. People selections use confidence-aware edge smoothing. Colour selections start with a narrower tolerance. Clear selection starts a brush mask from scratch. Existing masks retain their orientation when reopened after rotation.

## v70 Develop and RAW update

- Point Color samples hue, saturation and lightness with an adjustable range preview.
- Local masks support linear and radial gradients, mask combination, and additional local color and detail controls.
- Develop includes a parametric curve, interactive histogram, vertical alignment guides, targeted fringe reduction, vignette and grain controls, and focus blur with optional person protection.
- Detail offers edge-aware automatic noise reduction and optional interpolated enlargement for export. These are conventional image-processing tools and do not include an AI denoising or super-resolution model.
- RAW decoding retains 16-bit samples for the WebGL floating-point texture path. The editor processes those samples in a half-float texture with high-precision shader arithmetic. The 2D compatibility path and normal screen/JPEG output remain 8-bit.
- PNG 16-bit export uses a floating-point render target where supported and is limited to 16 megapixels. It produces SDR sRGB files. Highlight roll-off is available for tone shaping. Native HDR display/export, camera-specific Adobe profiles, and a full depth-map blur are not available.

Run `node tests/develop-advanced-browser.mjs` with the local server and Chrome debugging endpoint described above. Set `JOY_RAW_FIXTURE` to the absolute path of a supported camera RAW to include decoding verification.
