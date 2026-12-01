# Installed toolchain

Checked 2026-12-01 on this machine: `xcodebuild -version` reported Xcode 26.3 (build 17C529). `node_modules/expo-modules-jsi/package.json` was `57.1.0`. The failing build log compiled `node_modules/expo-modules-jsi/apple/Sources/ExpoModulesJSI-Cxx/include/RuntimeScheduler.h` and stopped on `SWIFT_RETURNS_RETAINED` applied to both `RuntimeScheduler` constructors: "not returning a SWIFT_SHARED_REFERENCE type".

# Upstream fix

Checked 2026-12-01.

- Vendor changelog, `expo-modules-jsi` 57.0.5: adding `SWIFT_RETURNS_RETAINED` to those constructors fixed an Xcode 27 ownership warning ([expo/expo#49120](https://github.com/expo/expo/pull/49120)). That is the annotation 57.1.0 ships. Source status: vendor release notes.
- Vendor changelog, 57.1.2 (published 2026-10-12): that annotation is rejected by Xcode 26 (Swift 6.2), and the same release fixes a follow-on `sending` data-race error in host callbacks ([expo/expo#51040](https://github.com/expo/expo/pull/51040)). The `sdk-57` branch header makes the constructors private and exposes `create()` factories annotated with `SWIFT_RETURNS_RETAINED`. Source status: vendor release notes and the published header.
- npm `time` for `expo-modules-jsi`: `57.1.3` published 2026-10-21. Its changelog entries after 57.1.2 are further iOS build fixes (Xcode 27 `.swiftinterface`, symbolication, a launch crash, slice cache). `expo-modules-core@57.0.18` declares `expo-modules-jsi` as `~57.1.0`, which includes `57.1.3`. Source status: vendor package metadata.
