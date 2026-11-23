# Kenna design

Soft, calm, and personal, but not feminine. One warm accent on paper and ink. Kenna follows the phone's light or dark setting. Brand assets are in `brandkit/`.

## Where things live

- `src/theme/` holds every color, spacing step, radius, text style, and motion value. Don't put hex values, font sizes, or spacing numbers anywhere else.
- `src/components/` holds pieces used on two or more screens. A piece starts inside its screen and moves here when a second screen needs it.
- `Text` (`@/components/text`) and `TextField` (`@/components/text-field`) replace React Native's `Text` and `TextInput`. Never import those two from `react-native` in a screen.
- `Scroll` (`@/components/scroll`) replaces `ScrollView`. A screen scrolls only when its content doesn't fit: never let one that fits drag or bounce.
- Use native controls (`@expo/ui`, `Switch`, sheets, menus, date pickers) as they come. Don't restyle them beyond the accent tint.

## Color

| Role | Light | Dark |
|---|---|---|
| `background` | Linen `#F2EDE4` | Iron Ink `#23262B` |
| `surface` (cards, Prior context, note fields) | Folded Page `#E3DACB` | Night Page `#2E3238` |
| `text` | Iron Ink `#23262B` | Linen `#F2EDE4` |
| `secondaryText` | Deep Sage `#56625C` | Pale Sage `#9AA8A0` |
| `accent` (Next up, the one main action) | Tobacco `#8A5A3B` | Lit Tobacco `#C9946B` |
| `onAccent` (text on accent) | Linen | Iron Ink |
| `quiet` (dividers, borders, icons) | Sage Slate `#7C8B83` | Sage Slate `#7C8B83` |
| `scrim` (behind the Conversation check) | Iron Ink at 55% | Black at 60% |

- Use `colors` in StyleSheets. On iOS each color follows light and dark by itself. The web preview stays light.
- Use `useColors()` only where an API needs a plain string, such as the navigation theme, icons, or `placeholderTextColor`.
- Each screen has at most one accent-colored element.
- Never use `quiet` for text. `accent` text on `surface` is for large text only (4.2:1).

## Type

| Style | Font | Size | Use |
|---|---|---|---|
| `largeTitle` | Young Serif | 34 | Not used yet |
| `title` | Young Serif | 28 | Person names on their own screen, the Next up name on Today, screen titles |
| `rank` | Young Serif | 22 | A Person's place in the Up next queue (secondary color) |
| `headline` | Onest SemiBold | 17 | Buttons, section heads |
| `body` | Onest | 17 | Default |
| `callout` | Onest Medium | 16 | Prior context, notes |
| `subhead` | Onest | 15 | Label · due line (secondary color) |
| `footnote` | Onest Medium | 13 | Small labels (secondary color) |

Young Serif is for names, titles, and queue numbers only. Text scales with iOS Dynamic Type: let rows grow, and never turn off font scaling.

## Space, shape, motion

- Spacing steps are 4, 8, 16, 24, 32, and 48. Screen edges use 16. Lay out with `gap`.
- Corner radius is 12 for fields and 18 for cards and buttons, with `borderCurve: 'continuous'`.
- Motion fades and settles: 150 ms for presses, 250 ms for elements, and 400 ms for sheets, all with the `settle` curve. No flips, bounces, or overshoot.
- Haptics (`expo-haptics`) mark moments, not every tap: a light impact on Call (medium on touch and hold), a soft impact when the Conversation check appears, success on Yes, and selection on No.

## Photos

- Every Person shows an image wherever they appear. It comes from their iPhone contact, so a photo, Memoji, or monogram the User styled in Contacts (its color and font) shows as is. Never crop it into a new style, tint it, or redraw it.
- With no contact image, draw the default iOS monogram as Messages does: up to two initials, white, on Apple's gray gradient. Don't use brand colors or fonts here; it should look like the system's own. The colors are `monogram` in `src/theme/`. The initials are part of the image, so they don't follow Dynamic Type.
- The image takes the same size, shape, and spot whatever its source, so rows and tiles look the same with or without a photo.

## Icons

- Use Phosphor (`phosphor-react-native`): regular weight in `text` color by default.
- Duotone in `accent` is only for the screen's one main action, such as Call on Next up.
- The native tab bar keeps SF Symbols, since it's system chrome.

## Logo

Two inks: two pebbles, you and them, overlapping in Sage Slate. The master files are `brandkit/logo/kenna-two-inks.svg` and `kenna-two-inks-dark.svg`. Never redraw or recolor them by hand.
