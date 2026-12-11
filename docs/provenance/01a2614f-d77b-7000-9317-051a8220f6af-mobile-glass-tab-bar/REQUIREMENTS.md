---
user: chonboncode
task: Update the mobile app's navigation to iOS's fluid Liquid Glass look
---

# Requirements

- On iOS, the mobile app's bottom tab bar takes on the fluid Liquid Glass look of iOS 26. (user-originated)
- The change covers the bottom tab bar only; the menu and back buttons at the top of screens stay as they are. (user-originated)
- The tab bar keeps the app's own icons and its own navigation rather than moving to the iOS system tab bar or SF Symbols; the change is as small as possible while still reaching the Liquid Glass look. (user-originated)
- On Android the tab bar does not change. (user-originated)
- On iOS 26+, screen content scrolls beneath the glass tab bar, and the end of each screen stays reachable above it. (agent-proposed, user-approved)
- Agents working on the mobile app get a brief note in their instructions that the tab bar now floats over screens on iOS 26+, so they keep it in mind and test against it; no new procedures. (user-originated)
- The glass tab bar always takes the light appearance, whatever the system's dark mode setting, because the app has no dark mode. (user-originated)
- No screen shows a solid block behind the glass tab bar: every screen's content or bottom panel continues beneath it. (user-originated)
