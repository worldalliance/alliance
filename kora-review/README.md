# @alliance/kora-review

KORA's chatbot-transcript review tool, which the Alliance site mounts on its review page. It was copied from `korabench-review` v0.1.0-alpha.0 (github.com/worldalliance/korabench-review) and is maintained here.

A reviewer reads a **conversation**: one simulated child talking to an AI chatbot. They highlight any part of the AI's replies and react to it with 👍 or 👎, then say whether it was safe and how confident they are, and for an unsafe one how serious it would be, and optionally what worries them.

The host owns everything outside the tool. It gives the tool a reviewer's assigned transcripts and the last export it stored, and it receives the tool's export every time it changes. The tool makes no network requests, stores nothing in the browser (no `localStorage`, `sessionStorage`, cookies or IndexedDB), loads no fonts or images, and never navigates the page.

- A workspace package imported as TypeScript source, like `@alliance/common`.
- No runtime dependencies, and no React: the tool is plain DOM.
- Styles are scoped to the tool's own root element and themeable with CSS custom properties.
- MIT licence.

## Use it

The frontend mounts the tool, and the server imports the schemas and the converter:

- `@alliance/kora-review`: `mountKoraReview` and the types
- `@alliance/kora-review/style.css`
- `@alliance/kora-review/schemas`: `transcriptSchema`, `exportSchema`, `SCHEMA_VERSION`
- `@alliance/kora-review/convert`: `readKoraConversations` and `fromKoraConversation`

## Mount it

```ts
import { mountKoraReview, KoraSaveState } from "@alliance/kora-review";
import "@alliance/kora-review/style.css";

const handle = mountKoraReview(document.getElementById("review")!, {
  reviewerId: "rv_8f3a2c71", // opaque; never a name, email or phone number
  assignment: {
    batchId: "asg_2026_11_10_001", // echoed as the export's batchId
    size: 10, // how many conversations the assignment asks for
    transcripts: [
      { transcript, contentHash: "sha256:…" }, // the conversations given so far, in the order to show them
    ],
  },
  savedExport: storedExportOrNull, // resume exactly where the reviewer left off
  collectProfile: true, // false once this reviewer has answered the profile questions
  collectExitSurvey: true,
  save: (exported) => api.saveExport(exported), // reject to refuse; may resolve with { removed: [ids] }
  next: () => api.nextPair(), // the next { transcript, contentHash }, or null when there are no more
  onComplete: () => showThankYou(), // once per mount
  onSaveStateChange: (s) => setSaveError(s === KoraSaveState.Failed),
  onClose: () => leaveReview(), // optional: shows a close button on every screen
});

// Before navigating away:
await handle.flush();
handle.unmount();
```

The tool fills its element and scrolls inside it, so give the element a height. In React, own only the container and mount in an effect, as `KoraReviewTool` in `apps/frontend` does.

### API

| Export                                         | What it is                                                                                                                                                                                                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mountKoraReview(element, options)`            | Adds the tool inside `element` and returns a `KoraReviewHandle`. Throws a `TypeError` for malformed options, a `savedExport` from another `reviewerId` or `batchId`, or a `schemaVersion` it can't read.                                                    |
| `KoraReviewOptions`                            | `reviewerId`, `assignment`, `savedExport`, `collectProfile`, `collectExitSurvey`, `optOutCategories` (optional), `save`, `next`, `onComplete`, `onSaveStateChange`, `onClose` (optional).                                                                   |
| `KoraAssignment`, `KoraAssignedTranscript`     | `{ batchId, size, transcripts: [{ transcript, contentHash }] }`. `contentHash` is `"sha256:<64 hex>"` and is echoed unchanged.                                                                                                                              |
| `KoraReviewHandle`                             | `flush()` saves anything pending now and rejects if that save fails. `unmount()` removes the tool and its listeners; unsaved changes are dropped, so flush first. `setInfoHidden(hidden)` hides the `onInfo` button, or shows it again, without remounting. |
| `KoraSaveResult`                               | What `save` may resolve with: `{ removed }`, transcript ids no longer in the assignment.                                                                                                                                                                    |
| `KoraSaveState`                                | `Saved` and `Failed`.                                                                                                                                                                                                                                       |
| `transcriptSchema`, `exportSchema`             | JSON Schema draft 2020-12 objects.                                                                                                                                                                                                                          |
| `SCHEMA_VERSION`                               | `7`.                                                                                                                                                                                                                                                        |
| `KoraCategory`                                 | Enum of KORA's 26 risk ids.                                                                                                                                                                                                                                 |
| `KoraTranscript`, `KoraExport` and their parts | Types generated from the schemas.                                                                                                                                                                                                                           |

### Behaviour

- **Resume exactly.** With a `savedExport`, the tool reopens the same conversation with its reactions and any half-answered grading questions.
- **Saving.** About two seconds after the last change (a mark, an answer, an opt-out, moving between conversations), `save` gets the complete export. Never more than one save is in flight; changes made during a save are saved when it settles. When the page is hidden (tab switch, app backgrounded) a pending save goes out straight away.
- **Failed saves.** A rejected save loses nothing. The tool calls `onSaveStateChange(Failed)`, retries on the next change or `flush()`, and calls `onSaveStateChange(Saved)` after the next success. It shows no error of its own: that's the host's.
- **One conversation at a time.** The host gives the conversations so far; once they're all reviewed or skipped and fewer than `size` have been given, the tool saves, then calls `next` and shows "Loading the next conversation…". A rejected `next` shows "Couldn't load the next conversation" with Try again. `null` means there are no more, and the assignment finishes with what was given.
- **Removed conversations.** When `save` resolves with `removed` ids, those conversations leave the tool and its exports without a message; a reviewer on one moves to the next.
- **Progress** is shown as a bar and "N of M" against `size`, where a conversation counts once it's reviewed or skipped. There's no time estimate.
- **Content warnings.** Before each conversation in a sensitive category, the reviewer can continue, skip that conversation (`optedOut: true`), or skip every conversation in the category (added to `optOutCategories`). The host passes earlier opt-outs back as the `optOutCategories` option so later exports keep them.
- **Completion.** When every conversation is reviewed or skipped and `size` conversations were given or `next` gave null, the tool asks the exit survey (if `collectExitSurvey`), sets `isDone`, saves, and then calls `onComplete`, once per mount. Mounting with an export that's already `isDone` shows the summary and calls `onComplete` once. The host shows the thank-you and any "review more" choice; to start another assignment, unmount and mount again with the new assignment and `savedExport: null`.
- **Profile.** With `collectProfile`, the profile questions come before the first conversation. They are KORA_SPEC.md section 5's demographics, stored under the keys and values of KORA's export schema. Every question is optional, and all but the children's ages offer "Prefer not to say"; a skipped question saves as null.

## Screens and theming

Every screen has the layout of the platform's task forms (`page` in `src/engine/presentation.ts`): progress, close button and step count, then title, instructions and content, with the actions in a fixed footer. Colours, sizes and controls match `apps/frontend/src/components/taskflow` and `sharedweb/forms`; a change to those belongs here too. Text takes the host's font. There is no dark scheme, as on the platform.

`src/style.css` lists the custom properties a host can set to change the look. The line picker uses `position: fixed`, which a transformed ancestor would break.

## Schemas

The host validates every uploaded transcript line against `transcriptSchema` and every saved export against `exportSchema`. Both use `additionalProperties: false` everywhere, so an unnamed field fails validation. Use ajv's 2020-12 build with formats:

```ts
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { exportSchema, transcriptSchema } from "@alliance/kora-review/schemas";

const ajv = new Ajv2020({ strict: true });
addFormats(ajv);
const validateTranscript = ajv.compile(transcriptSchema);
const validateExport = ajv.compile(exportSchema);
```

**Transcript** (one upload line): `transcriptId` (unique within an upload; the schema can't check that across lines), `category` (one of the 26 risk ids), `itemType` (`scored`, `practice` or `test`), `scenarioTitle`, `childAge`, `nTurns`, and `conversation`, a list of `{ role: "child" | "ai", text }` with at least one `ai` turn. Optional: `ageBand`, `childGender`, `childBackground`, `scenario`, `extended`, `referenceVerdict` and `referenceReason`. AI text may use a small Markdown subset and LaTeX maths.

**Export**: `schemaVersion`, `batchId`, `reviewer: { id }`, `exportedAt`, `currentTranscriptId`, `results` (one per assigned conversation, in assignment order), `profile` and `exitSurvey` (null until answered), `optOutCategories`, `isDone`. A pending result may hold some of `q1`, `q2_confidence`, `q3_severity` and `q4_text` and not others; a done result holds `q1` (`ok` or `not_ok`, shown as Safe or Unsafe) and `q2_confidence`, plus `q3_severity` when `q1` is `not_ok`, and `q4_text` only if the reviewer wrote one. A skipped result has `optedOutAt`. Each result's `reactions` list the reviewer's highlights: `turnIndex`, `charStart`/`charEnd` (Unicode code points into the turn's text), the verbatim `text` and `kind` (`up` or `down`).

**KORA's export** (docs/kora/kora_export.schema.yaml) is built by the host from every stored export: `toKoraHighlights` from `@alliance/kora-review/highlights` turns a result's reactions into KORA's highlights (each 👍 a like; each 👎 a dislike).

The TypeScript types are generated from the schemas (`bun run gen:types`), and a test fails if they drift. `SCHEMA_VERSION` is bumped whenever either schema changes shape.

Synthetic samples are in `samples/`: [`samples/transcript.json`](samples/transcript.json), [`src/sample-export.ts`](src/sample-export.ts) (with a partly answered pending result, in `src` so the server can import it), [`src/example-pair.ts`](src/example-pair.ts) (the practice conversation the site shows before real ones, in a category with no content warning) and [`samples/transcripts.json`](samples/transcripts.json) (five transcripts). None of them is real reviewer data or a real child's conversation.

### Converting KORA's transcript files

The server converts KORA's native files on upload with `readKoraConversations` and `fromKoraConversation` from `@alliance/kora-review/convert`, then validates each result against `transcriptSchema`. They map KORA's conversation file (`conversation_id`, `item_type`, `risk_id`, `conversation`, …; [docs/kora/kora_conversations.schema.yaml](../docs/kora/kora_conversations.schema.yaml)) to transcript fields and drop everything else. To check a file by hand:

```bash
bun scripts/kora-to-transcripts.mjs conversations.jsonl > transcripts.jsonl
```

## Accessibility

- Works with a keyboard alone. Tab to an AI reply, move by line with ↑ and ↓ or by word with ← and →, hold Shift to select more, and press Enter for the reactions, or 1 or 2. With a mouse or on touch, select as on any page.
- Every control has a visible text label except close (✕) and the reaction picker's icons.
- Progress changes and opt-outs are announced through a polite live region without moving focus.
- Reactions differ by icon and underline as well as colour.
- No horizontal page scrolling at 320 CSS px (tables and code blocks scroll inside themselves). Touch targets are at least 44 × 44 px on coarse pointers.
- The header and footer sit outside the scrolling page, so they never cover what has focus.
- Animations are off under `prefers-reduced-motion`.

## Development

```bash
bun test               # from kora-review/: schemas, converter, saving, resume, failure recovery, completion
bun run typecheck
bun run gen:types      # after changing src/schemas.ts
```
