# Decisions

- **Stats are saved with the response.** The `form_response.memberStats` column holds what the member had on submitting, so an old post keeps its numbers and the activity feed counts nothing. Only forms whose formulas read a stat fill it. Withdrawals and guests save none.
- **The server fills in the posted text.** Activity already sends output views with their formulas resolved, so installed apps show the stats without an update.
- **A task belongs to the day it opened to members, in Los Angeles time.** Each task has one opening, so it falls in exactly one year. Both end dates are included.
- **The range travels with the stats request.** The builder's preview then follows unsaved dates. On submission the server uses the submitted form's own range.
- **`formSchema` still accepts `shareCard` and ignores it.** Staging forms hold it and the schema is strict, so dropping the key would stop them loading. Marked `BACKCOMPAT(share-card)`.
- **The migration drops `share_card`.** The generator doesn't drop tables without an entity, so the statements come from the table's own generated `down`. Statements for a leftover local column were removed.
- **Stepping through a completed task still ends on the success screen.** That screen shows the output view, as it showed the card.
- **The success screen's sharing choice saves at once.** The response is already saved by then, and posted under the member's own default. The choice rewrites `publicAnswers` for every output question. The member still sees their output view after hiding it.
- **The caption setting already existed.** It showed only with "All output views" selected, so it now also shows with a single view selected, beside the sharing setting.
- **The favorite is a field block.** The output view renders the update cards question itself, so any form with one gets the linked card.
- **Completing a task returns to its page only from that page.** The return used to undo any link followed off the success screen.
