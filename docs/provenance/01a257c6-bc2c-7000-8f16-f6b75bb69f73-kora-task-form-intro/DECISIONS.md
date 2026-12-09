# Decisions

## Plan: two PRs

1. **Members' path.** The frontend `KoraIntroGate` gets its pages from the action's task form when the form has blocks. The admin form tab shows the question-field error, and the server refuses to launch a KORA task whose form has question fields. This PR includes the pasteable task JSON. It needs no schema change, because every action already has `taskFormId`. (agent decision)
2. **Non-members.** A migration adds a nullable `introActionId` column on `kora_project`, a foreign key to `action` with `ON DELETE SET NULL`. A picker on the KORA project admin page (`apps/admin/src/pages/research/ProjectStatusPanel.tsx` or next to it) sets it. A KORA-reviewer-authenticated endpoint serves that action's intro form, and `KoraReviewPage` renders it. The change is additive, so it needs no expand-migrate-contract. (agent decision)

Splitting the work this way lets the members' path ship and be checked against the launched intro without a migration.

## Rendering

- Each form page with display blocks becomes one intro page, and its blocks render through `sharedweb/forms/FormPage`, as in a form task, so grouped blocks keep their box and per-member content resolves for the signed-in member. The intro passes it no variable values, answers or location and treats every block as visible. Page titles stay admin-only, as in every task form, so each page's visible title is a level-1 header block. The surrounding chrome stays as `IntroPages` has it: `TaskFlowHeader` with "Back to review", `TaskFlowPage`, Back/Next/Continue `FlowButton`s. So the only thing that changes between the built-in and form intros is the content. (agent decision)
- The intro loads the form the same way `ActionTaskPanelForm` does (`useTaskForm(taskFormId)`). Members then see the same version of the form they would see in a form task. The review page has only the action id, so the gate reads `taskFormId` through `useAction`. The schema is zod-parsed, so a schema that fails parsing throws to the error boundary. (agent decision)
- Display blocks render whatever their `visibleIfFormula`, and pages whatever theirs: the intro evaluates no conditions. The admin warning about this is a requirement. (agent decision)
- The intro doesn't load what variables, previous-answer blocks and location blocks need, which would mean the form task's formula and answer fetching. Instead a Kora task's Form tab warns about each display block that has a variable reference (it shows as written) or is a previous-answer or location block (it shows empty), the same way it warns about conditions (`koraIntroUnfilled` in `common/src/forms/kora-intro.ts`). (agent decision)
- Closing the intro while it loads or after it fails marks it seen, as closing the built-in pages does; the Info button reopens it. (agent decision)
- Mobile needs no work. Its KORA review is a WebView of the frontend's review page (`apps/mobile/components/KoraReviewScreen.tsx`), so it gets the frontend change. (reconstructed from existing code)
- If the form fails to load, show an error with a retry. Don't fall back to the built-in intro: once a form has blocks, staff have chosen its content, and showing the built-in pages without saying so would hide the failure (root `AGENTS.md` **Fail loudly**). (agent decision)

## "Has any blocks"

- A form counts as having content when any page has at least one display block. Question fields don't count, since the intro never shows them, so a form of questions alone falls back to the built-in pages. The form's `description` doesn't count. A new task's form is `emptyTaskFormSchema()`, which is one empty page, so a KORA action that hasn't been touched keeps the built-in intro. (agent decision)
- The member-side check runs on the loaded form, so the frontend decides which intro to show. The server doesn't need a flag. (agent decision)

## Question fields

- A "question field" is any form element that is an input rather than a display block (`koraIntroQuestions` in `common/src/forms/kora-intro.ts`). Which task kinds this applies to is `TASK_FORM_IS_KORA_INTRO`, a record over every kind. (agent decision)
- The block is an exception to the admin's "warn, don't block" rule (`agents/skills/ux-guidelines/SKILL.md`). Its reason: the intro can't ask questions, so a question in a Kora task's form is content staff wrote for members that members never see. (agent decision, following the requirement)
- The admin shows it twice: a danger banner on a Kora task's Form tab listing each question by page number and label, and a suite Launch tab blocker that can't be dismissed. The Form tab also has an info banner saying the form is the intro. (agent decision)
- The server enforces it too, because launches also come from project release, event edits and paste. `assertLaunchAllowed` (`server/src/actions/launch-guards.ts`) runs the existing partition guard and the new Kora guard. It replaces every `assertNoPartitionLaunch` call, since both share one contract: writers of events, of an action's kind, task form or suite, or of a form's content call it after their writes. `TasksService.updateForm`, the form builder's save, is such a writer. So any such write to a launched Kora action whose form has questions is refused, renames included, with a message saying to remove the questions. (agent decision)
- Saving a question into a launched KORA action's form is refused, as the requirement says of any write; the refused save leaves the stored form as it was, so members keep the intro they had. The form builder shows the server's refusal text for a refused save (a 4xx other than 401 and 409) in place of its generic save error, so staff learn why. (agent decision, following the requirement)

## Seen state and time

- The localStorage key stays `kora-intro-seen:<userId>:<actionId>` (members) and `kora-intro-seen:reviewer:<reviewerId>` (non-members). Switching a live action from the built-in intro to a form doesn't show it again to members who have already seen it. The Info button still reaches it. (agent decision)
- Time spent reading the intro is still left out of review active time (`useKoraActiveTime(null)` while the intro is open). (reconstructed from existing code)

## Parity details (accepted minor changes)

- The video plays through the existing HLS `VideoPlayer` instead of a YouTube light embed, so its thumbnail and controls look different. (agent decision, following the upload requirement)
- The overview image's screen-reader description (the hidden `<p>` in `KoraActionIntro.tsx`) moves into the images block's `alt`. The lightbox comes from `ImagesDisplay` and replaces `ImageLightboxModal`. (agent decision)
- Markdown renders through the form text block's markdown renderer instead of `AppMarkdownWrapper`. Links and bold text carry over, but spacing may differ a little. (agent decision)
- `kora-intro-task.json` in this directory is generated from `KORA_INTRO_PAGES`, so its text matches the launched intro. It holds three pages, each a level-1 header plus text blocks. Pasting it in admin (Tasks › Paste task) creates a draft Kora review task with that form. It leaves out the video and image blocks, which a strict schema rejects without a `src`. The video needs an upload. The overview PNG (`apps/frontend/src/assets/kora-project-overview.png`) is bundled under a hashed name, so it has no stable URL, and as a data URI it would add about 270 KB to every load of the form. Where on each page staff put them, on page 2 between its two text blocks and on page 1 at the top, matches the built-in pages. (agent decision)

## Tests

- `apps/frontend/src/components/KoraActionTask.test.tsx` passed the 500-line limit with the intro tests. Following a codex split suggestion, the intro tests moved to `KoraActionTask.intro.test.tsx`, and the routes, state and render helpers both files share moved to `KoraActionTask.testing.tsx`. (agent decision)

## Out of scope

- YouTube in the video block, view-only forms for other task kinds, and deleting `koraIntroPages.ts`. (agent decision, following the requirements)
