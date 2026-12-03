# BooGoo brand in the product

Source: `boogoo-brand-sheet-v2.pdf` (3 Dec 2026). Every asset is generated from its construction specs by `scripts/brand.mjs`; never hand-edit the generated files.

## Assets (public/brand, public/icons)
| File | Use |
|---|---|
| `mark-tile.svg` | App tile: Bugu Blue, corner 27/96, white antlers (master cut) |
| `mark-tile-micro.svg`, `favicon.svg`, `icons/favicon-16/32.png` | ≤ 32 px: the micro cut (one tine pair, heavier strokes) |
| `mark-bleed.svg`, `icon-ios-1024.png`, `icons/apple-touch-icon.png` | iOS: full bleed, the OS rounds it |
| `mark-maskable.svg`, `icons/maskable-512.png` | Android adaptive: glyph inside the safe 66 % |
| `mark-avatar.svg`, `avatar-1080.png` | Round avatar (Instagram, Telegram, profile) |
| `wordmark-light.svg` / `wordmark-dark.svg` | boo Ink + goo Bugu Blue (light) · boo white + goo Signal (dark). Minimum 64 px wide |
| `og.png` | Link previews 1200 × 630 |
| `tokens.css` | Colour tokens for widgets |

In the app, use `src/brand/Brand.tsx` (`MarkTile`, `Wordmark`, `Lockup`); they draw inline from `src/brand/paths.ts`.

## Colours
Bugu Blue `#3355E0` primary · Night `#0D1226` dark surfaces · Signal `#7290FF` accent on dark · Ink `#15171C` text on light · Paper `#F5F6FA` light surfaces · Ember `#F0A04B` small warm graphics only.
- Small text on dark: Signal or Paper, never Bugu Blue (too little contrast).
- Ember is never text on blue (2.8:1). Kyrgyz red `#E8112D` is not part of the system.
- The yurt illustration (Home sky window) keeps its warm wood poles as illustration, not as UI colour.

## Where it appears
Loading splash (stacked lockup on Night) · first launch (stacked lockup) · Home (lockup top-left) · Мен (antlers on the card, lockup on the settings side) · native widget top bar (wordmark) · dial (Bugu Blue) · manifest name BOOGOO MEDIA, theme and background Night · favicons, app icons, apple-touch · link previews.

## Widgets
Link the tokens: `<link rel="stylesheet" href="https://boogoo.media/brand/tokens.css">`, use `--bg-night` as background and `--bg-signal` for accents, keep the mark and wordmark out of widget UIs (the shell shows them), and test at phone size inside BooGoo.
