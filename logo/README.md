# Dynamic Sky — Logo Kit

**Direction:** Sky Stack. Four sky strata in one rounded tile, with the four existing brand colours kept.
**Wordmark:** Syne Bold (700), tracking −0.045em, 124 px, converted to outlines.
**Kit date:** 2026-12-22

## Kit index

| Folder | Contents |
|---|---|
| `masters/` | Full-colour files for light backgrounds: `dynamic-sky-symbol.svg` (256×256), `dynamic-sky-symbol-small.svg` (small-size cut, 256×256), `dynamic-sky-horizontal.svg` (1130×256), `dynamic-sky-stacked.svg` (904×556), `dynamic-sky-wordmark.svg` (856×150), `dynamic-sky-app-icon.svg` (256×256 night tile). |
| `variants/` | One-colour `-black`, `-white` and `-mono-0b1f3a` files for symbol, small symbol, horizontal, stacked and wordmark; four-colour `-color-dark` files for dark backgrounds (same four bar colours; the wordmark becomes white). |
| `icons/` | `favicon.svg`, `favicon.ico`, `favicon-16/32/48.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `maskable-512.png`, `site.webmanifest`, `head-snippet.html`. |
| `png/` | Transparent PNG exports of the colour, black, white, dark-surface colour and wordmark files, plus `dynamic-sky-app-icon-1024.png`. |
| `presentation/` | `dynamic-sky-final-board.html` (self-contained), `slides/slide-01.png` to `slide-05.png` (1280×800), and `spec.json` (source for the board). |
| `USAGE.md` | One-page usage guide: file choice, clear space, minimum sizes, colours, type, don’ts. |
| `concepts/`, `explorations/`, `dynamic-sky-concepts.svg/.png` | Concept checkpoint archive. The overview is now in colour. |

## Integration

The logo is in use in the project:

- **Home page (`index.html`):** the hero pairs the colour-on-dark symbol with the Syne ExtraBold headline. The page head links `favicon.ico`, `favicon.svg`, `favicon.png`, `apple-touch-icon.png` and `site.webmanifest`. The theme colour is Night `#0B1F3A`.
- **Site root:** `favicon.ico`, `favicon.png` (32 px), `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png` and `site.webmanifest` are copied from `icons/`.
- **Library (`README.md`):** the header uses the horizontal lockup, with the colour-on-dark cut for dark theme. The image URLs point to this repository on GitHub (`HEAD`), so they also work on the npm package page.
- **npm package (`package.json`):** `masters/`, `variants/`, `icons/`, `USAGE.md` and the two README PNGs ship with the package, so they are also available from jsDelivr.

## Geometry

- **Symbol:** 256×256 canvas, tile from 20 to 236, outer radius 44. Four bands 45 high at y 20, 77, 134 and 191; gaps 12. Colours top to bottom: Night, Day, Amber, Dawn.
- **Small-size cut:** 256×256 canvas, tile from 8 to 248, outer radius 48. Bands 48 high at y 8, 72, 136 and 200; gaps 16. Same four colours.
- **Horizontal lockup:** symbol at 0.82 scale; ink centred at 34.6 units left and right; gap from symbol to wordmark 53.6 units.
- **Stacked lockup:** symbol 337 units wide, centred over the wordmark; 40-unit gap from symbol bottom to the top of the letters.
- **App icon:** small-size cut on a transparent background, filling 94% of the square, with all four bands in brand order.
- **Favicon:** small-size cut on a transparent background, filling 94% of the square, so the bars stay large at 16 px.

## Design decisions

1. **Keep the colour equity.** The current mark already carries the four brand colours, and the user asked to keep them. The Sky Stack uses the same four values with no new hues.
2. **Tighten the form.** The four bands sit in one tile silhouette with even gaps and rounded outer corners. This gives the mark a clear shape beside the wordmark and at large sizes.
3. **Add a small-size cut.** Below 48 px the gaps open from 12 to 16 units and the bands grow from 45 to 48. This keeps all four bands separate at 16–32 px.
4. **Keep the bars fixed.** Every colour version uses the same four bar colours in the same order: Night, Day, Amber, Dawn. The `-color-dark` files only turn the wordmark white. The icons use the small-size cut on a transparent background, with no tile behind the bars. On near-black surfaces the Night band has low contrast; use a light surface behind the mark, or the all-white file, when the band must stand out.
5. **Words as outlines.** The wordmark is converted from the project’s Syne font. No live text, rasters, filters or gradients appear in any master or variant.

## Checks run

- `svg_audit.py` on all 6 masters and 19 variants: **no FAIL.**
  - Symbol and small-size cut files (all colour and one-colour versions): **100/100** each.
  - Lockups and wordmark: **91/100** (wordmark 90/100). The only warning is Syne’s `y` diagonal at 45.5°, a printed type feature, not a geometry fault. The wordmark is also flagged as extra-wide; the stacked lockup and symbol exist for that reason.
  - App icon: **91/100**, warning for 5 colours including the tile. This is expected: the mark has four colours plus the night tile.
- Palette check: every colour SVG, PNG export, icon and page mark uses Night `#0B1F3A`, Day `#3B7DC4`, Amber `#E8A838` and Dawn `#B8D4EA` in the same top-to-bottom order.
- Visual checks on the rendered files: 16, 24, 32 and 64 px samples; favicon at 16/32/48 px and on light and dark tabs; white, black, mono and colour-dark variants on light, navy and near-black; app icon, apple touch icon and maskable icon; horizontal, stacked and wordmark-only files; all five presentation slides.
- Integration checks: root icons match `icons/`; the home page head links resolve; the hero lockup loads at 1440, 390 and night states; `npm pack --dry-run` includes the brand files (44 files, 77.6 kB); `npm test` passes.
- Not checked: physical print, CMYK or Pantone proofs, trademark clearance on any trademark register.

## Open items

1. Run a trademark search and reverse image search before public launch. This kit does not give legal clearance.
2. Proof CMYK and spot colours with a printer if the logo will be printed.
3. Syne and Sora are SIL Open Font License fonts; the wordmark is already outlined, so it needs no font file at runtime.
