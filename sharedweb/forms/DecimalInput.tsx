import { readNumberText } from "@alliance/shared/forms/useNumberText";
import { type ComponentProps, useSyncExternalStore } from "react";

type Separator = "," | ".";

const browserSeparator = (): Separator =>
  (1.1).toLocaleString(navigator.language).includes(",") ? "," : ".";

const neverChanges = () => () => {};

/** Drops what a browser's number input drops, such as "$" and grouping commas. */
function readTyped(typed: string, separator: Separator): string | null {
  return readNumberText(
    typed.replace(separator === "," ? /[^\d.,e+-]/gi : /[^\d.e+-]/gi, ""),
    separator,
  );
}

/**
 * A number box that can refuse a digit without moving the caret, which a page
 * can't read or set in an `<input type="number">`.
 */
export function DecimalInput({
  text,
  onType,
  allowsNegative,
  ...inputProps
}: Omit<ComponentProps<"input">, "type" | "value" | "onChange"> & {
  text: string;
  /** Takes the box's text with a point, and returns the text to show. */
  onType: ((text: string) => string) | undefined;
  allowsNegative: boolean;
}) {
  const separator = useSyncExternalStore(
    neverChanges,
    browserSeparator,
    (): Separator => ".",
  );
  const show = (value: string) => value.replace(".", separator);

  const handleType = (input: HTMLInputElement, type: (t: string) => string) => {
    const typed = input.value;
    const afterCaret = typed.length - (input.selectionEnd ?? typed.length);
    // An iPhone's keypad has one separator key, which follows the phone's
    // region, while the browser reports only its language.
    const isKeypadComma =
      typed.length === text.length + 1 && /iPhone/.test(navigator.userAgent);
    const next = readTyped(
      isKeypadComma ? typed.replace(",", separator) : typed,
      separator,
    );
    const shown = show(next === null ? text : type(next));
    if (shown === typed) return;
    // React would restore the text itself, but leave the caret at the end.
    input.value = shown;
    const caret = Math.max(0, shown.length - afterCaret);
    input.setSelectionRange(caret, caret);
  };

  return (
    <input
      {...inputProps}
      type="text"
      // An iPhone's decimal keypad has no minus key.
      inputMode={allowsNegative ? undefined : "decimal"}
      value={show(text)}
      onChange={onType ? (e) => handleType(e.target, onType) : undefined}
    />
  );
}
