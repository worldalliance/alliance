# Evidence

## Emulator measurements

Measured 2026-12-01 and 2026-12-02 by test agents driving local dev builds with Maestro: Android 16 on an API 36 arm64 emulator (Pixel 8 profile, 1080×2400, 420 dpi), and iOS 26.5 on an iPhone 17 Pro simulator. Versions: react-native-webview 13.16.1. Before-fix results are at this task's base, `2dc59d7a1`; after-fix results are from the task's branch on 2026-12-02 before its review rounds, a revision the runs didn't record.

- **Saving on close.** Before the fix, an answer picked about 1 s before closing was lost on Android: unmounting the WebView fires no `visibilitychange`, and the review saves 2 s after a change. After the fix, the saved export updated 40 ms after X on Android and 0.37 s after X on iOS, and 42 ms after Android back.
