# Decisions

- The `apps/frontend` unit tests failed because `01a238e4-765a-7000-bcb2-540ea0d57ceb-kora-warn-every-category` puts a content warning before every Kora category, and the frontend tests that mount the review tool expected the conversation straight away. The fix changes those tests, not the app: they press the warning's Continue, taking its label from `CONTENT_WARNING` in `@alliance/kora-review/categories`. (agent decision)
- In `KoraActionTask.test.tsx` the review hidden behind the intro pages now shows its own Continue. Tailwind's `hidden` class has no CSS in happy-dom, so the test picks the Continue outside `.hidden`; in a browser only the intro's is visible. (agent decision)
- The example conversation page also opens on the content warning. That follows the earlier task's "every category" requirement, so the test was updated rather than the page. (agent assumption)
