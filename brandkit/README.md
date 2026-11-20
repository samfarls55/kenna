# Kenna brand kit

Soft, calm, and personal, but not feminine. One warm accent on paper and ink. Kenna follows the phone's light or dark setting.

## Palette: Kept Letter

| Role | Light | Dark |
|---|---|---|
| Background | Linen `#F2EDE4` | Iron Ink `#23262B` |
| Surface (cards, Prior context) | Folded Page `#E3DACB` | Night Page `#2E3238` |
| Text | Iron Ink `#23262B` | Linen `#F2EDE4` |
| Secondary text | Deep Sage `#56625C` | Pale Sage `#9AA8A0` |
| Accent (Next up, the one main action) | Tobacco `#8A5A3B` | Lit Tobacco `#C9946B` |
| Text on accent | Linen | Iron Ink |
| Quiet (dividers, icons) | Sage Slate `#7C8B83` | Sage Slate `#7C8B83` |

Every text pair passes 4.5:1, with one exception: light accent text on the light surface (4.2:1) is for large text only. Never use Sage Slate for text. Tokens are in `app/theme.ts`.

## Logo: Two inks

Two pebbles, you and them, overlapping in Sage Slate.

- `logo/kenna-two-inks.svg` is the master. Never redraw or recolor it by hand; produce color variants with the brandkit `logo-export` script.
- `logo/kenna-two-inks-dark.svg` is the dark variant: Linen and Lit Tobacco pebbles, with the same geometry.
- Each SVG has a transparent 2048px PNG beside it.
- `app/icon.png` is the light iOS icon, on a Linen background. `app/icon-dark.png` is the dark iOS icon, on a transparent background.
- `app/splash-icon.png` is shown on Linen and `app/splash-icon-dark.png` on Iron Ink.

## Type

- Display: Young Serif 400, for Person names, screen titles, and the wordmark.
- Body: Onest 400/500/600, for everything else.

Both are on Google Fonts. Load them with `@expo-google-fonts/young-serif` and `@expo-google-fonts/onest`.

## Icons: Phosphor

Use `phosphor-react-native` (MIT).

- Regular weight in the text color by default.
- Duotone in the accent only for the screen's one main action, such as Call on Next up.
- No other icon sets.
