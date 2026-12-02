# Evidence

## Emulator measurements

Measured 2026-12-01 and 2026-12-02 by test agents driving local dev builds with Maestro: Android 16 on an API 36 arm64 emulator (Pixel 8 profile, 1080×2400, 420 dpi), and iOS 26.5 on an iPhone 17 Pro simulator. Versions: react-native-webview 13.16.1. Before-fix results are at this task's base, `2dc59d7a1`; after-fix results are from the task's branch on 2026-12-02 before its review rounds, a revision the runs didn't record.

- **Saving on close.** Before the fix, an answer picked about 1 s before closing was lost on Android: unmounting the WebView fires no `visibilitychange`, and the review saves 2 s after a change. After the fix, the saved export updated 40 ms after X on Android and 0.37 s after X on iOS, and 42 ms after Android back.
- **Subframe links on Android.** A link targeting a named iframe loaded inside the frame without reaching `onShouldStartLoadWithRequest`.

## react-native-webview source

Read 2026-12-02 in react-native-webview 13.16.1 (`android/src/main/java/com/reactnativecommunity/webview/RNCWebViewClient.java`, `apple/RNCWebViewImpl.m`), and probed the same day by this task's reviewers with native fixtures on an Android 16 emulator (system WebView 133.0.6943.137) and the iOS 26.5 simulator.

- **`onLoadStart` doesn't mark a new document.** On Android it is sent only from `doUpdateVisitedHistory`, which Android WebView also calls for same-document navigations (`pushState`, `replaceState`, fragment changes). Its `loading` is `!mLastLoadFailed && getProgress() != 100`: false for a failed load that replaces the page, and true for a `pushState` while a resource of the page is still loading, as the probe showed. On iOS it is sent from `decidePolicyForNavigationAction` for a top-frame navigation, which the probe saw for a `location.hash` change with no new document.
- **`isTopFrame` on Android.** `shouldOverrideUrlLoading` passes only the URL on, ignoring the request's `isForMainFrame()`. Its direct path sends `onShouldStartLoadWithRequest` an event without `isTopFrame`, and its fallback, used while JS debugging, sets it to `true` (`TopShouldStartLoadWithRequestEvent.kt`), so neither tells a subframe apart. Android's documentation says the callback may be called for subframes ([WebViewClient](https://developer.android.com/reference/android/webkit/WebViewClient#shouldOverrideUrlLoading(android.webkit.WebView,%20android.webkit.WebResourceRequest)), vendor documentation, checked 2026-12-02), so one that reaches it looks like a top-frame navigation.
