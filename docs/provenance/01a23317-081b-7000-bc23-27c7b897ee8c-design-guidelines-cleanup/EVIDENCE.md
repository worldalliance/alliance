# Evidence

## Stale paths in the focus item

Checked 2026-12-01, against the working tree.

- `apps/admin/src/components/user-detail/MemberTextsSection.tsx` is not in the tree. A search for `Show older texts` finds the control in `apps/admin/src/components/texts/TextHistory.tsx`, on the admin `Button` with `busy`.
- `apps/admin/src/pages/FormulaPage.tsx` is not in the tree. The page is `apps/admin/src/pages/formulas/FormulaPage.tsx`. A search of that file finds `busy` on a delete control and no `aria-disabled` styling.
- `sharedweb/ui/Button.tsx` adds `opacity-50` when `disabled` is set, and sets the native `disabled` attribute. It has no `aria-disabled` styling.
- `apps/frontend/src/components/phone/PhoneConfirm.tsx` defines `BUSY_BUTTON` as `aria-disabled:opacity-50 aria-disabled:cursor-not-allowed`.
- `apps/admin/src/ui/Button.tsx` sets `aria-disabled` and `aria-busy` when `busy` is set, calls `preventDefault` on click, and does not set native `disabled` for `busy`. Opacity is tied to `disabled`, not to `busy`.
