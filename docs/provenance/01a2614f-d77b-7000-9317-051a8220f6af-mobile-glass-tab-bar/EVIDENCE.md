# Evidence

## Liquid Glass tab bars: system bar or custom glass

Checked 2026-12-09.

- Apple, [Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass) (vendor recommendation): apps get Liquid Glass automatically from system frameworks, should reduce custom backgrounds in navigation elements, and should apply custom glass to controls sparingly. Custom glass on UIKit is `UIGlassEffect`. Standard components adapt to Reduce Transparency and Reduce Motion by themselves; custom elements should be tested with those settings.
- Apple, [Human Interface Guidelines: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) (vendor recommendation): on iOS 26 a tab bar floats above content on a Liquid Glass background that lets content show through; tabs keep labels; the bar stays visible across sections; badges are for critical information.
- Expo, [Native tabs](https://docs.expo.dev/router/advanced/native-tabs/) (vendor documentation): `NativeTabs` (`expo-router/unstable-native-tabs` in SDK 57) renders the system `UITabBarController`, Liquid Glass on iOS 26, Material tabs on Android; it needs each tab to own a nested stack, and its bar height cannot be measured.

## What the app's binary already contains

Measured 2026-12-09 on this branch, Expo SDK 57, expo-router 57.0.21, expo-glass-effect 57.0.3, `@expo/fingerprint` 0.20.13.

- `bunx expo-modules-autolinking resolve --platform apple --json` in `apps/mobile` lists `expo-glass-effect` among the linked iOS modules: expo-router depends on it, so the native `GlassView` is already compiled into store builds.
- `bun run fingerprint:check` in `apps/mobile` reported "Mobile fingerprint unchanged" before and after adding `expo-glass-effect` to `apps/mobile/package.json`, so the change ships over the air.
