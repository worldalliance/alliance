---
user: Akash
task: Split "Graduate degree" in the Kora exit survey's highest education question into Master's and Doctorate, with the export schema matching, at schema version 6.1.
---

# Requirements

- The profile survey's "Highest level of education" dropdown offers "Master's degree" (`masters`) and "PhD" (`doctorate`) in place of "Graduate degree" (`graduate`). (user-originated)
- The export schema's `profile.education` accepts `masters` and `doctorate`, the keys the survey uses. (user-originated)
- `SCHEMA_VERSION` is 6.1. (user-originated)
