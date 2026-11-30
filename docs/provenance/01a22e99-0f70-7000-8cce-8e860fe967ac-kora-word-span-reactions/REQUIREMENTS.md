---
user: Alex Dorey
task: In the KORA review tool, go back to reacting to words the reviewer highlights, as the earlier version did, instead of reacting to a whole on-screen line.
---

# Requirements

Supersedes the line reactions, the * reaction, the 👎 passage rule, the tap and keyboard gestures and the empty "Your reactions" copy recorded in `01a1f6e0-e980-7000-9d37-51eed4b8bab2-kora-single-chatbot-reactions`.

## Choosing words

- A reaction attaches to a run of words the reviewer selects in one of the chatbot's replies, not to an on-screen line. (user-originated)
- Selecting works as it did in the pair-era tool: clicking a word selects that word; clicking another word in the same reply, dragging across words, or pulling the selection's start and end handles stretches the selection; then the reviewer picks a reaction from the picker. On a phone a long press on a word starts the same sweep. (agent-proposed, user-approved)
- Clicking words that already have a reaction selects that reaction's words and opens the picker, to switch it to the other reaction or remove it. (agent-proposed, user-approved)
- A new reaction whose words overlap existing reactions replaces the reactions it overlaps, so reactions never overlap. (agent-proposed, user-approved)
- The multi-tap shortcuts (tap or click two, three or four times for 👍, 👎 or none) are removed. (agent-proposed, user-approved)
- Keyboard: Tab to a reply; ←/→ move word by word; Shift+←/→ stretch the selection; Enter opens the picker; 1 and 2 pick 👍 and 👎; Escape clears the selection. (agent-proposed, user-approved)

## Reactions

- There are two reactions, 👍 and 👎. The * ("notable") reaction is removed. (user-originated)
- A reaction has no note. (agent-proposed, user-approved)
- A reacted span is shown as in the pair-era tool: its words are underlined, 👍 with a solid line and 👎 with a dashed red line, on the matching tint. (user-originated)
- Each 👎 span is its own passage: spans are no longer merged with neighbouring 👎 spans. The first 👎 passage is still the one quoted above the worry box, and each 👎 span is one dislike in KORA's highlights; each 👍 span is one like. (agent-proposed, user-approved)
- With no reactions, "Your reactions" says "No reactions yet. This step is optional: scroll back up to the chatbot's replies and select words to react. When done, complete the survey below." (agent-proposed, user-approved)

## Data

- No real reviews have been saved yet, so the saved shape changes in one step with no backward compatibility: `notable` leaves the reaction kinds. (user-originated)
