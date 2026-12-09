---
user: Alex Dorey
task: Spec a change to KORA action deployment that lets a KORA action show its task form in place of the built-in introduction pages (with a video embed and an image embed), first making a task form able to carry the same content as the intro that launched recently, minor changes okay.
---

# Requirements

## Goal

- A KORA review action (`taskKind` `kora_review`) can show its own task form as its introduction, in place of the built-in intro pages in `apps/frontend/src/components/koraIntroPages.ts`. (user-originated)
- The first deliverable is parity: a task form can carry the same content as the built-in intro launched in early December 2026 (the three pages in `koraIntroPages.ts` as of commit `adaf7183a`: "Learn about KORA" with the KORA video and background text, "Learn about our multi-week project with KORA" with the project overview image, and "How the review works"). Minor differences from the built-in pages are acceptable. (user-originated)

## Content

- The KORA video is shown through the existing task-form video block, by uploading the video file to the Alliance's own video hosting. The video block gets no YouTube support in this work. (agent-proposed, user-approved)
- The work includes a task export in the JSON format the admin's Paste task dialog accepts, holding the three pages' text as a KORA task form. (agent-proposed, user-approved)
- The export holds text only. After pasting, staff upload the project overview image into an image block on page 2 and the KORA video into a video block on page 1. (agent-proposed, user-approved)

## Behaviour for members

- The intro form is view-only: its pages show with Back and Next, the last page's button is Continue and leads into the review, and nothing is submitted. Whether the member has seen the intro is still remembered in localStorage under the existing key, and the review's Info button reopens the pages, as with the built-in intro. (agent-proposed, user-approved)
- A KORA action shows its task form as the intro when the form has any blocks; otherwise it shows the built-in intro. There is no separate setting for this. (agent-proposed, user-approved)
- The built-in intro pages stay as the fallback for actions whose form has no blocks and for non-members when no action is picked. Removing them is not part of this work. (agent-proposed, user-approved)

## Admin

- A KORA task's form must not contain question fields. The form tab of a KORA task shows an error naming each question field, and the task cannot launch while any remain. (agent-proposed, user-approved)
- The server refuses any write that leaves a launched KORA action with questions in its form, not only the write that launches it. Renaming or otherwise editing such an action is refused until the questions are removed. (agent-proposed, user-approved)
- The intro ignores show/hide conditions on its pages and blocks. The form tab of a KORA task warns about this, listing each page and block that has a condition. (agent-proposed, user-approved)

## Non-members on the KORA site

- Non-member reviewers on the KORA project site see the task-form intro of one chosen KORA action, so they get the same content as members. (agent-proposed, user-approved)
- Admins choose that action on the KORA project admin page. The choice is stored on the single `KoraProject` row. With no action chosen, non-members see the built-in intro. (agent-proposed, user-approved)
