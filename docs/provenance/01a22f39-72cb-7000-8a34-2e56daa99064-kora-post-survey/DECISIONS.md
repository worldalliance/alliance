# Decisions

- `exit_q1` to `exit_q7` are F1 to F7; `exit_q8` is F3's follow-up and `exit_q9` is F5's. New keys go after the existing range so `exit_qN` matches FN for the seven main questions. Agent decision.
- Answer values are the slugs of KORA's export schema (`docs/kora/kora_export.schema.yaml`, `f1` to `f7`), such as `not_at_all`, `very_easy` and `about_right`, so mapping them into KORA's export is a rename. Agent decision.
- A follow-up hidden again by switching to No saves null, as the profile's hidden follow-ups do. The profile and exit survey now share one form painter. Agent decision.
- Each question keeps the existing "(optional)" suffix the previous exit survey used. Agent decision.
- The server redacts contact details from `exit_q7`, `exit_q8` and `exit_q9`, and the admin answer counts leave those free-text answers out, since that page promises counts only. Agent decision.
- The time is `exitSurvey.answeredAt`, set when the reviewer presses Finish, so it is null exactly when the survey is. The admin answer counts leave it out with the free text. Agent decision.
- A reviewer's demographics come from the first export, oldest assignment first, that carries a profile, as the admin answer counts already do. `children_age_bands` becomes `[]` when null, since KORA's schema has no null for it. `consent_at` stays null: the tool records no consent time. Agent decision.
