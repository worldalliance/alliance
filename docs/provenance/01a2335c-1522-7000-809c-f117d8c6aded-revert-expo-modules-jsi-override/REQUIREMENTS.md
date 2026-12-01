---
user: Alex Dorey
task: Revert only the root `expo-modules-jsi` override on `main` so mobile changes stay OTA-shippable, and carry it in the pending store-build PR instead.
---

- Remove the root `package.json` override that pins `expo-modules-jsi` to `57.1.3`, and return the lockfile to `expo-modules-jsi@57.1.0`, so `main`'s mobile fingerprint matches the store-live builds again and JS changes ship over OTA. (agent-proposed, user-approved)
- Changes that alter the mobile fingerprint go in the open store-build PR (worldalliance/alliance#822), not on `main`. (user-originated)
