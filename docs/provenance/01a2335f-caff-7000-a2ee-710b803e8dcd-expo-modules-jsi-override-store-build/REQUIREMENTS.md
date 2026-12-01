---
user: Alex Dorey
task: Carry the root `expo-modules-jsi` 57.1.3 override in the store-build PR (#822) instead of on `main`, so it ships with the next native build.
---

- Pin `expo-modules-jsi` to `57.1.3` with a root `package.json` override. (user-originated; restated from 01a23302-6758-7000-a72c-87d5259867b3-ios-simulator-jsi-build)
- Changes that alter the mobile fingerprint ship in this store-build PR, not on `main` alone. (user-originated; restated from 01a2335c-1522-7000-809c-f117d8c6aded-revert-expo-modules-jsi-override)
