# Row list reusing another form's assignments

[REQUIREMENTS.md](./REQUIREMENTS.md) defines the task. The choices below are agent-authored. The row list itself is described in `01a15c01-fc02-7000-9b8e-2e0f5097d3a4-assigned-row-list`.

- **Shape.** `rowList.sourceFormId`, an optional form id. It sits on the row list because it only changes how a row of that list is picked, and uses the `sourceFormId` name other cross-form reads already use. Members never receive the row list, so no installed client sees the new key.
- **Which row of the source form.** The row saved on the member's latest response to the source form, else their assignment there. The response holds the row they actually submitted with, which can differ from a later reassignment.
- **Matching.** By row key, so the two lists must identify rows by the same key fields. Saving refuses a source form that is missing, is the form itself, has no row list, or identifies rows by different key fields. Each list keeps its own rows, so the follow-up can carry extra columns.
- **No source row.** A member with no row in the source form, or whose source row's key isn't in this list, gets a balanced row as before, rather than a refused form. The motivating task's cohort is the source task's completers, who all hold one, and a refused form would block anyone else the cohort lets in.
- **When it applies.** Whenever this form picks a row for a member: their first fetch, and a reassignment after an edit removed their row. A row the member already holds in this form is kept, so turning the setting on later doesn't move anyone.
- **Admin.** The Rows tab gets a "Give each member the row they hold in" select listing every form, defaulting to none, beside the existing balance help.
