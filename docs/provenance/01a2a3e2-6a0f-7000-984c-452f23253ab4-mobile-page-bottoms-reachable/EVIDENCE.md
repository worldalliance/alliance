# Evidence

## `contentInset` on recycled scroll views

Measured 2026-12-23 with react-native 0.86.3 and react-native-keyboard-controller 1.21.14, in a debug build on an iPhone 17 simulator running iOS 27.0.

- Source: in `RCTScrollViewComponentView.mm`, `prepareForRecycle` sets the native `contentInset` to zero but leaves `_props` as they were, and `updateProps` applies `contentInset` only when it differs from `_props`. A scroll view reused with the same inset it had before therefore keeps zero.
- Experiment: signed in and opened Settings by deep link, its end scrolled clear of the tab bar. After opening Information, then Tasks, then Settings again, scrolling to the end left "Log out" beneath the bar. Opening and closing the keyboard on the first visit did not cause it.
