# Decisions

- **Font file from web's own copy.** `apps/mobile/assets/fonts/LibreCaslonText-Bold.ttf` is `apps/frontend/public/assets/fonts/redesign/LibreCaslonText-Bold.woff2` decompressed to TrueType with fontTools, since iOS and Android can't load woff2. It is the static Bold instance web serves, so the glyphs match web exactly; Google Fonts now ships only a variable font, which React Native doesn't reliably instance on Android. That woff2 holds the Latin subset, which covers the wordmark's text.
- **Loaded at runtime only, so it ships over the air.** The font goes in `useFonts` in `app/_layout.tsx` and not in the `expo-font` plugin list in `app.config.js`, which is native config the OTA fingerprint hashes. For the same reason `BerlingskeSerif-Blk.ttf` stays in that plugin list and in `assets/fonts/` until the next store build can drop it.
- **`FontFamily.Logotype` in the `Text` component** replaces `FontFamily.Berlingske`, so the menu sets the font through the component's family prop like other text instead of an inline `fontFamily`.
- **`tracking-wide`** (0.025em) stands in for web's 0.02em letter spacing, using the spacing class the mobile app already uses.
