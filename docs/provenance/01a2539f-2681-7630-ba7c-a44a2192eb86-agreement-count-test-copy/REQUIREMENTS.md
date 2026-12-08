---
user: markzxu
task: Fix the shared unit test failing on main since the agreement count copy changed, and push the fix straight to main
---

- The agreement count test in `shared/lib/copy.test.ts` expects the current wording, "have entered into the agreement", which `1dd2fc9e4` introduced in `shared/lib/copy.ts`. (user-originated)
