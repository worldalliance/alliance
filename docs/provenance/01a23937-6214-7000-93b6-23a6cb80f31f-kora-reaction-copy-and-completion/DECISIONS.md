# Decisions

- The reply count is the number of chatbot turns with text that can be reacted to (`S.views`), so an empty reply doesn't make the copy plural. Agent decision: those are the replies the reviewer can scroll back to and highlight.
- The privacy setting is the existing "Some parts of your completed tasks can be visible to other members" setting (`formDataPreference`), which already sets `koraOutputPublic` when a member completes a KORA review. Removing the checkbox leaves that value in place, so a member who ticked "Hide my response from others" before stays hidden, and a later change to the setting doesn't change an earlier completion. Agent decision, reconstructed from existing code.
- The `POST /actions/:id/kora-review/share` endpoint stays, marked `BACKCOMPAT(kora-share-toggle)`, because installed mobile builds still show the checkbox and call it. Agent decision per the root AGENTS.md **Breaking changes**.
- "Tap a highlight" on touch-only devices and "click a highlight" elsewhere, in the instructions above the conversation, are unchanged. Assumption: the user confirmed they are as before and asked for no change.
