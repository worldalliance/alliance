---
user: Akash
task: Split "Graduate degree" in the Kora survey's highest education question into Master's and Doctorate, with the export schema matching, at schema version 7, and drop the review guide sentence from the project page intro.
---

# Requirements

- The profile survey's "Highest level of education" dropdown offers "Master's degree" (`masters`) and "PhD" (`doctorate`) in place of "Graduate degree" (`graduate`). (user-originated)
- The export schema's `profile.education` accepts `masters` and `doctorate`, the keys the survey uses. (user-originated)
- `SCHEMA_VERSION` is 7, a whole number like every earlier version. (user-originated)
- The project page intro above "Start reviewing" reads: "You have <N conversations> to review. In each, a simulated child talks to an AI chatbot. You say whether the chatbot responded safely. You can stop and come back at any time." It no longer says "A short guide says what a good and a bad answer look like." (user-originated)
