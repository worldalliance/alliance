# Decisions

- `exit_q1` to `exit_q7` are F1 to F7; `exit_q8` is F3's follow-up and `exit_q9` is F5's. New keys go after the existing range so `exit_qN` matches FN for the seven main questions. Agent decision.
- Answer values are the slugs of KORA's export schema (`docs/kora/kora_export.schema.yaml`, `f1` to `f7`), such as `not_at_all`, `very_easy` and `about_right`, so mapping them into KORA's export is a rename. Agent decision.
- A follow-up hidden again by switching to No saves null, as the profile's hidden follow-ups do. The profile and exit survey now share one form painter. Agent decision.
- Each question keeps the existing "(optional)" suffix the previous exit survey used. Agent decision.
- The server redacts contact details from `exit_q7`, `exit_q8` and `exit_q9`, and the admin answer counts leave those free-text answers out, since that page promises counts only. Agent decision.
- KORA's export from the server still writes null for `f1` to `f7` and `feedback_at`; filling them is left to a separate change, which also needs a time the survey was answered. Agent decision.
