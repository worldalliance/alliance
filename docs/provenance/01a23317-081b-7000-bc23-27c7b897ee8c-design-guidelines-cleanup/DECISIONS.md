# Decisions

## One map, in the skill

The index of which design document owns what, and which wins a clash, is **Which document** in `agents/skills/ux-guidelines/SKILL.md`. Every UI task already opens that skill from the root `AGENTS.md`. `apps/AGENTS.md` keeps the when-to-read lines for the two product guides, in the same words the index uses, because work under `apps/` always reads that file. `DESIGN.md` and `STYLE.md` open by saying what they own and pointing at the index. The precedence stack is not copied into them.

Capitalisation stays only in the root `AGENTS.md`. The product guides point at it.

## What was cut, and what stayed

A rule that only restated the skill or the capitalisation rule became a pointer. The admin mechanisms stayed: templates, tokens, component names, confirm levels, typed phrases, URL param names, shell shortcuts, copy that is the admin's own ("Task", never "action"), and the redesign's process.

The skill still holds every checklist item, with its status and sources. `SOURCES.md` keys items by their opening words, so those openings stayed. The admin product rule that admins may do almost anything stays in the skill as a **U** item. `DESIGN.md` points at it and keeps the two facts the skill doesn't have: there are no roles, and for this redesign a new block's reason goes in the spec's `DECISIONS.md`.

## Departures that were already the admin's rules

Four admin rules contradicted the skill and were not marked as departures. They were already the admin's rules, so listing them in `DESIGN.md` **Departures** records the winner. It does not change which rule applies.

- Tokens only. The skill allows a one-off value until a second use.
- Icon-only actions also include undo, redo, and `InfoTip`'s info mark.
- A field that only sometimes applies stays on screen, disabled. The skill hides it until it is relevant.
- A guard today's page enforces by disabling a control stays disabled. The skill keeps a submit button enabled.

## Mobile

`apps/mobile` has no style guide. For look the UX skill does not settle, a mobile screen matches the screen beside it. Feature parity with the frontend stays the separate rule in `apps/AGENTS.md`.

## The skill's focus examples

The focus item cited `apps/admin/src/components/user-detail/MemberTextsSection.tsx` and `apps/admin/src/pages/FormulaPage.tsx`. The first file is gone. "Show older texts" now lives in `apps/admin/src/components/texts/TextHistory.tsx` and uses the admin button's `busy`. Save and Delete on `apps/admin/src/pages/formulas/FormulaPage.tsx` no longer demonstrate `aria-disabled` styling. The item now cites `apps/frontend/src/components/phone/PhoneConfirm.tsx` for the shared button, and the admin `busy` prop for a redesigned admin page. See `EVIDENCE.md`.

## Left as one file

`apps/admin/DESIGN.md` stays one redesign manual. Splitting it would add another document to the set this task is trying to make legible. It was under 500 non-blank lines before the edit.
