# Decisions

- **The button opens the task's real page on the member site**, in a new tab, with `?previewForm=<form id>`. The page runs its existing staff preview mode (`TaskFlowMode.Preview`), which never submits or saves a draft. An earlier version of this PR moved the members' task flow into `sharedweb` to run it inside the admin; the real page is the exact member experience without moving it.
- **Only admins get the mode.** The server already opens every task, drafts included, to admins. For anyone else the parameter does nothing. The page waits for the user to load first, so an admin's preview never opens as the real task.
- **The parameter names the form, not only the task**, so a variant's builder previews that variant.
- **It runs the saved form as the signed-in admin.** Unsaved edits and "Preview as" stay with the builder's own preview; the control row says full screen shows the saved form.
- **Forms without a task, such as follow-up forms, have no button**, since they have no task page.
- **The page scrolls to the task**, which a finished task's page puts below its updates.
- **Web only.** The form builder is a web page, so the link opens the web member site; mobile has no counterpart.
