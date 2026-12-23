# Dynamic Sky — Logo Usage Guide

**Idea:** The Sky Stack shows four sky strata in one rounded tile: night, day, golden hour and dawn. The wordmark sets “Dynamic Sky” in Syne Bold, converted to outlines.

## 1. Pick the right file

| Where you use it | Light background | Dark background | One colour |
|---|---|---|---|
| Header / wide space | `masters/dynamic-sky-horizontal.svg` | `variants/dynamic-sky-horizontal-color-dark.svg` | `variants/dynamic-sky-horizontal-white.svg` or `-black.svg` |
| Square / tall space | `masters/dynamic-sky-stacked.svg` | `variants/dynamic-sky-stacked-color-dark.svg` | `variants/dynamic-sky-stacked-white.svg` or `-black.svg` |
| Symbol only | `masters/dynamic-sky-symbol.svg` | `variants/dynamic-sky-symbol-color-dark.svg` | `variants/dynamic-sky-symbol-white.svg`, `-black.svg` or `-mono-0b1f3a.svg` |
| Wordmark only | `masters/dynamic-sky-wordmark.svg` | `variants/dynamic-sky-wordmark-white.svg` | `variants/dynamic-sky-wordmark-black.svg` |
| Below 48 px | `masters/dynamic-sky-symbol-small.svg` | `variants/dynamic-sky-symbol-small-color-dark.svg` | `variants/dynamic-sky-symbol-small-white.svg`, `-black.svg` or `-mono-0b1f3a.svg` |

- **PNG files** for documents and slides are in `png/`.
- **Colour on dark surfaces:** the `-color-dark` files keep the same four bar colours and switch the wordmark to white. On near-black surfaces the Night top band has low contrast. Place the mark on a light surface when all four bars must stand out, or use the all-white file.
- **Ready-made icons** are in `icons/`. The favicon and app icons use the small-size cut on a transparent background, with no tile behind the bars. The bars fill 94% of the square, so the icon stays large at 16 px.

## 2. Clear space

Keep a clear zone of **one band height (U)** around the logo on every side. U is the height of one band in the symbol, about one fifth of the symbol width. The zone grows with the logo. Keep other text, images and edges out of it.

## 3. Minimum sizes

| Version | Screen width | Print width |
|---|---|---|
| Horizontal lockup | 150 px | 35 mm |
| Stacked lockup | 120 px | 30 mm |
| Wordmark only | 140 px | 32 mm |
| Symbol, standard | 24 px | 6 mm |
| Symbol, small-size cut | 16 px | 4 mm |

## 4. Colour

| Name | HEX | RGB | CMYK* | Pantone (approx.) | Role |
|---|---|---|---|---|---|
| Night | `#0B1F3A` | 11 31 58 | 81 47 0 77 | 282 C | Top band, wordmark, ink |
| Day | `#3B7DC4` | 59 125 196 | 70 36 0 23 | 7689 C | Second band |
| Amber | `#E8A838` | 232 168 56 | 0 28 76 9 | 7556 C | Third band |
| Dawn | `#B8D4EA` | 184 212 234 | 21 9 0 8 | 290 C | Bottom band |

\*CMYK is a plain sRGB conversion and Pantone matches are approximate. Proof them against a physical guide before print.

**Approved pairs**

- **Full colour on white or very light neutral** (`#FFFFFF`, `#F7F7F4`, `#E9EDF2`). The wordmark is night navy: 16.5:1 contrast on white.
- **Colour on dark** (`#0B1F3A`, `#161616`, `#0D1117`, dark photos): use the `-color-dark` files (same four bar colours, white wordmark). The Night top band has low contrast on near-black; use the all-white files or a light plate when that matters.
- **One colour** on white (black or night mono) or on dark (white). The four bands still separate by value in greyscale.
- Dawn and amber are light accents. Do not rely on them for text contrast; keep the wordmark in night navy or white.

## 5. Typography

- **Wordmark:** Syne Bold (700), tracking −0.045em, set at 124 px in the horizontal lockup and converted to outlines. Use the files; never retype it.
- **Brand typefaces:** Syne for display and Sora for body text, as the site already uses. Both are SIL Open Font License fonts.

## 6. Don’ts

Do not stretch, squash, rotate or slant the logo. Do not recolour it outside this palette, reorder the bands, or change the gaps or corner radius. Do not add shadows, outlines, gradients or effects. Do not place the light-background files on a dark or busy background. Do not recreate the wordmark by typing it. Do not use the standard symbol below 24 px; use the small-size cut instead.
