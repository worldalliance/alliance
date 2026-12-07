# Evidence

## One field behind the digit boxes

Checked 2026-12-04 against the copies in `agents/skills/ux-guidelines/sources/`.

- WCAG 2.2 success criterion 3.3.8, Accessible Authentication (Minimum) (`wcag-accessible-authentication-minimum.md`, formal standard): a service that requires manually transcribing a verification code does not comply; the user must at least be able to paste the code and let the browser fill it. Its Figure 3 shows six separate inputs where pasting the whole code fills only the first, as the failing case.
- GOV.UK Design System, text input (`govuk-text-input.md`, common practice): help users check a security code by styling one input's text to separate each character, rather than splitting it into several inputs.

Six drawn boxes backed by one input meet both: the boxes are the look the user asked for, and paste, autofill and screen readers see one field.
