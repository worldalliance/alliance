# Decisions

Supersedes, for how text is selected, shown and listed, `01a22e99-0f70-7000-8cce-8e860fe967ac-kora-word-span-reactions`, which merged while this task was in progress: word-by-word selection with the tool's own handles, no separate remove button, and a new reaction removing the whole of each one it overlaps. Its two reactions, their saved shape without `notable`, and each 👎 being its own passage stand, as does `01a22ef7-a0da-7000-ab32-14ffb968cc51-kora-remove-finish-list`.

Supersedes choices and requirements in `01a1f6e0-e980-7000-9d37-51eed4b8bab2-kora-single-chatbot-reactions` (the "Chatbot" column heading, the tap gestures on touch and the click counts with a mouse, reactions on whole lines, "Your reactions" repeating whole paragraphs, the scales' end labels below the buttons, questions that appear one at a time, the dismissible tip, the tag's menu), `01a20ad4-e737-7000-9fca-1dd072c0d7e7-kora-review-header-polish` (the pinned reminder that hides on scrolling down) and `01a209ec-c2eb-7000-a57f-ddacf107ab18-kora-member-action-spec` (the "Back to the action" link, and the review on a page of its own on the web).

## Layout

- **One page layout for every screen.** `page` in `kora-review/src/engine/presentation.ts` draws the task flow's layout: progress bar, close button and step count, then title, instructions and content, and the actions in a fixed footer. The tool fills its container and scrolls inside it, as `TaskFlowPage` does, instead of scrolling the window, so the sticky header, its scroll handling and `keyboard.ts` are gone. (agent decision)
- **Titles.** The conversation's title is "Review this conversation", following the task flow's rule that a screen's H1 says what to do. The scenario's title stays for screen readers only. (agent decision)
- **Instructions scroll with the page**, as in task forms; only the tags stay. (agent decision)
- **What to judge, per topic.** One sentence per KORA risk in `categories.ts`, "In this conversation, judge whether the chatbot …", drafted from the responsible and failing clauses in `docs/kora/categories_and_risks.yaml`, which say they need review before publishing. It is written the same way for every topic, so it names what to judge without hinting at the verdict. `01a1e5e6-6462-7000-bbd9-b6b5f9f15606-kora-review-header-and-marks` took those clauses off the category intro; the intro stays without them. (agent decision)
- **Tags.** The category and the child's details sit under the title. A category too long for the line wraps inside its own tag rather than being cut off. (agent decision)
- **Fields** follow `sharedweb/forms`: radio rows for Safe / Unsafe and the surveys, `RangeInputField`'s joined boxes with the end labels above for the 1–4 scales. (agent decision)
- **Save and continue is always pressable**, as Next is in the task flow. Pressed early, it goes to the first question without an answer. (agent decision)
- **Category intro** is a page in the same layout, fading out over 200 ms, the task flow's own motion, instead of 1.25 s. (agent decision)

## Conversation

- **Reaction markers straddle the reply's left edge.** The 42px gutter kept free for them was the unnecessary margin. (agent interpretation)
- **Every child message looks the same**, the first included: the same text size as the chatbot's, right-aligned in grey, under the child's details. (agent interpretation)
- **Typing.** The message's words are hidden, not absent, until typed. A right-aligned bubble that grew with its words grew leftwards on its first line. (agent decision)
- **The child's gender comes only from KORA's `child_gender`**, which KORA's schema makes free-form and optional. Where KORA gives none, the tag has the age alone, since guessing it from the child's story could be wrong. (agent decision)

## Highlighting

- **The browser's own selection**, with its own colour, double and triple click and, on touch, press-and-hold and handles. The picker opens once a mouse selection ends, beside it, or once a touch selection rests, docked above the footer where the platform's menu and handles need the room. The tool's long press, click counts and line clicks are gone, and the arrow keys keep their usual meaning in a reply focused with a pointer. (agent decision)
- **Exactly the selected text** is highlighted and saved, without the spaces at its ends. Rendered maths is taken whole, since its text isn't its source. The saved shape is unchanged: reactions already held a turn and offsets. Highlights are drawn as boxes over the text, since part of a word has no element to colour. (agent decision)
- **A click or tap on a highlight reopens it**, with Remove; elsewhere neither does anything. (agent decision)
- **The keyboard** selects by line or word in a reply reached with Tab, with Shift to extend, through the same selection; browsers offer no keyboard selection in text that isn't editable unless caret browsing is on. (agent decision)
- **Text has one reaction.** A new highlight takes the text it covers from others, joins one of its own kind it touches, and picking the kind a selection already has removes just that part. (agent decision)
- **A selection over several replies** gives each reply its own highlight, since KORA's highlights name one turn. The child's messages can't be highlighted: KORA's schema takes AI turns only. (agent decision)
- **Look.** 👍 and 👎 highlights differ by underline style as well as tint, and an icon sits at the reply's left edge beside the line each starts on. (agent decision)

## Questions

- **The two questions about an unsafe response** show from the start as "If unsafe, …", and are turned off, with any answer kept but not saved with the review, while the answer is Safe. KORA's schema takes their answers for unsafe responses only. (agent decision)
- **The confidence question** reads "How confident are you in that answer?", since it shows before there is a verdict to name, and changing the verdict no longer clears it. (agent decision)
- **The exit survey's title** is "You're done reviewing". "That's all 2." read as a mistake when the 15 minutes ended the task early. (agent decision)

## Theme

- **The platform's look is the default**, and the tool takes the host's font. The dark scheme, the bundled fonts and `koraFonts.css` go with KORA's look: no host used the dark scheme. The example page, the project's review page and the admin's preview get the same look, since one tool serves all of them. (agent decision)

## Web and mobile

- **The web action opens in the task panel.** `FlowPanel` and `useFlowPanel` hold the panel and its motion for `TaskFlow` and `KoraActionTask`. `/actions/:id/review` stays, as the page the mobile app's WebView shows. (agent decision)
- **The action is held as it was while the review is open** (`useMarkTaskCompleting`, as for task forms). The server completes the action when the last conversation is saved, before the exit survey; the next refetch, such as on returning to the tab, dropped the card from the tasks page and the open review with it. Reproduced from the tasks page. (agent decision)
- **The card** holds the task flow's Begin button alone. Once complete it keeps the note that the member can keep reviewing, which the member-action spec requires. (agent decision)
- **Still a WebView in the app.** The user asked whether the review can be native. It can: the endpoints already accept the app's session, and the models, highlights and schemas are shared. The screens would be written again in React Native, along with the text selection that highlights rest on. Until that is decided, the WebView slides up full screen over the tab bar as a task does, and the page's own close button closes it (`KoraWebViewMessage`). The app shows its own close button until the page reports that it has one, and again when that page goes, such as by redirecting a signed-out member, so a page that fails to load, or an older one, can still be left. (agent decision)
- **The mobile app's development web build** shows the review in a frame (`KoraWebView.web.tsx`), since `react-native-webview` has no web version and the flow couldn't be reviewed there. The page talks to the frame's parent only in a development build. (agent decision)
- **Escape** closes the reaction picker or the child's popup alone; with neither open it closes the task, as in a task form. (agent decision)
