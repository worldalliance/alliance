# Evidence

## Decimal separators by region

Measured 2026-12-09 with Node 26.8.1 (ICU 78.3, CLDR 48): `Intl.NumberFormat(tag).formatToParts(1.1)` for each of the 242 two- and three-letter languages `Intl.NumberFormat` supports, alone and with each of 280 region codes.

- Where the digits are 0-9, the separator is always `,` or `.`.
- The only other separator is `٫` (U+066B), always with other digits, in languages such as Arabic, Persian and Urdu.

In a browser, `expo-localization` 57.0.2 takes the second UTF-16 code unit of `(1.1).toLocaleString(tag)` as the separator (`src/ExpoLocalization.ts`). The same expression in that Node for `ff-Adlm-GN-u-nu-adlm`, whose digits take two code units each, gives U+DD51, half of the digit 1.

## Submitting without leaving the box

Checked 2026-12-09: whether pressing a form's submit button can leave the focus in a number box.

- A tap in Safari on iOS 26.5 (iPhone 17e simulator) moves the focus from the box to the button before the click. Measured with the web form renderer and a log of the page's focus events.
- WebKit's accessibility press clicks the innermost element at the button's click point and focuses that element only if it is focusable: [`AccessibilityObject::press`](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/accessibility/AccessibilityObject.cpp) and [`HTMLElement::accessKeyAction`](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/html/HTMLElement.cpp). `BaseButton` puts its label in a `span`, which isn't focusable, so the focus stays. Read from the source; not run with VoiceOver.
- Chromium's accessibility press focuses the button first: [`AXObject::OnNativeClickAction`](https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/modules/accessibility/ax_object.cc). Read from the source.

## Stepping a number past its range

Measured 2026-12-09 with the web form renderer in Playwright's Chromium 147 and WebKit 26.4, with a limit of 2 decimal places. Each case was run with the arrow keys and with the spinner buttons, which gave the same results. Firefox wasn't run.

- With no `max` on the input, measured in Chromium only, one step up takes `4.004` to `5.004` and `3.456` to `4.456`, past the field's maximum of 4.
- With `max` set to the box's text, a step up leaves `4.004` as it is. With `max` at 4, it takes `3.456` to `4`.
- `min` does the same for a step down.
