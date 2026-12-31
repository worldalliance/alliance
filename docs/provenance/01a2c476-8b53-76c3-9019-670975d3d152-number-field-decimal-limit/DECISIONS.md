# Decisions

Supersedes, in `01a25cb2-1e4d-7000-bb9e-69a2316dfbe0-number-field-trailing-zeros`, the decisions to keep extra digits visible until the member is done, and to widen the range the browser checks to the box's text.

- Only a web field with a decimal limit becomes a text box (agent decision). Other number fields can't show the fault, so they keep the browser's number box with its arrows, step and range.
- The text box drops the arrows (agent decision). They step by a whole unit, which is little use for an amount with decimals. The range is still checked: both member form screens turn off the browser's checks with `noValidate`, and `shared/forms/fieldValidation.ts` checks it.
- A digit past the limit is refused, but a longer text put in at once, such as a paste, is rounded (agent decision). Refusing a paste would leave the member with an empty box and no reason. So typing `33.337` gives 33.33, where it used to give 33.34, and pasting it still gives 33.34.
- A stored answer already past the limit, as when the limit was lowered later, stays editable and is rounded when the member leaves the box (agent decision).
- Where decimals are off, a typed point is still kept for validation to refuse (agent decision). Blocking it would turn `4.5` into 45.
- The limit is applied in `shared/forms/useNumberText.ts`, so the mobile app refuses the extra digits too, per **Web-mobile feature parity** in `apps/AGENTS.md` (agent decision).
- The web box drops the characters Chromium's number box drops, so `$1,234.50` still pastes as 1234.50 (agent decision; `EVIDENCE.md`, What the browser's number box accepts).
- The web box reads and shows a comma as the decimal separator where the browser's language does, as the browser's number box did (agent decision).
- On an iPhone, a typed comma is always the decimal separator (agent decision). The keypad has one separator key, which follows the phone's region, while the browser reports only its language. On an English-language iPhone in Germany, ignoring the comma would store `4,5` as 45.
- The numeric keypad is left out where the field's minimum is negative, since an iPhone's has no minus key (agent decision). A field with no minimum gets the keypad, so a negative number can't be typed there on an iPhone, as in the mobile app (ALL-2787).
