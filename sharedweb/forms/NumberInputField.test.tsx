import type {
  FormValue,
  NumberField,
} from "@alliance/common/forms/form-schema";
import {
  type FormValueUpdater,
  resolveFormValue,
} from "@alliance/shared/forms/formValueUpdater";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { SiteAppProvider } from "../ui/SiteAppProvider";
import { base } from "./RenderField.fixtures";
import { NumberInputField } from "./TextFields";

const twoPlaces: NumberField = {
  ...base,
  kind: "number",
  allowDecimals: true,
  decimalPlaces: 2,
};

function renderBox(field = twoPlaces, initial: FormValue = "") {
  let answer: FormValue | undefined;
  function Harness() {
    const [value, setValue] = useState<FormValue | undefined>(initial);
    answer = value;
    return (
      <NumberInputField
        field={field}
        value={value}
        onChange={(update: FormValueUpdater) =>
          setValue((current) => resolveFormValue(update, current))
        }
        errorMessage={null}
        required={false}
      />
    );
  }
  render(
    <MemoryRouter>
      <SiteAppProvider>
        <Harness />
      </SiteAppProvider>
    </MemoryRouter>,
  );
  const input = screen.getByLabelText<HTMLInputElement>("Question");
  /** Puts `text` in at the caret, as a key or a paste does. */
  const insert = (text: string, caret = input.value.length) => {
    const next = input.value.slice(0, caret) + text + input.value.slice(caret);
    const after = caret + text.length;
    fireEvent.change(input, {
      target: { value: next, selectionStart: after, selectionEnd: after },
    });
  };
  return {
    input,
    insert,
    typeKeys: (keys: string) => {
      for (const key of keys) insert(key);
    },
    now: () => ({ shown: input.value, answer }),
  };
}

const mockBrowser = (property: "language" | "userAgent", value: string) =>
  Object.defineProperty(navigator, property, { value, configurable: true });

describe("NumberInputField with a decimal limit", () => {
  afterEach(() => {
    // Uncovers the prototype's own values.
    Reflect.deleteProperty(navigator, "language");
    Reflect.deleteProperty(navigator, "userAgent");
  });

  it("refuses digits past the limit, zeros included", () => {
    const box = renderBox();
    box.typeKeys("33.33333");
    expect(box.now()).toEqual({ shown: "33.33", answer: 33.33 });
    fireEvent.change(box.input, { target: { value: "" } });
    box.typeKeys("4.0000");
    expect(box.now()).toEqual({ shown: "4.00", answer: 4 });
  });

  it("keeps the caret where a refused digit was typed", () => {
    const box = renderBox();
    box.typeKeys("4.00");
    box.insert("5", 2);
    expect(box.now()).toEqual({ shown: "4.00", answer: 4 });
    expect(box.input.selectionStart).toBe(2);
    box.insert("1", 0);
    expect(box.now()).toEqual({ shown: "14.00", answer: 14 });
  });

  it.each([
    ["33.33333", "33.33", 33.33],
    ["4.567", "4.57", 4.57],
    ["$1,234.50", "1234.50", 1234.5],
    [" 4.5 ", "4.5", 4.5],
    ["abc", "", ""],
  ])("reads a pasted %p as %p", (pasted, shown, answer) => {
    const box = renderBox();
    box.insert(pasted);
    expect(box.now()).toEqual({ shown, answer });
  });

  it("ignores grouping commas and letters as they are typed", () => {
    const box = renderBox();
    box.typeKeys("1,00x0e.5");
    expect(box.now()).toEqual({ shown: "1000.5", answer: 1000.5 });
  });

  it("reads and shows a comma where the language writes decimals with one", () => {
    mockBrowser("language", "de-DE");
    const box = renderBox();
    box.typeKeys("4,567");
    expect(box.now()).toEqual({ shown: "4,56", answer: 4.56 });
  });

  it("reads the comma of an iPhone keypad as the decimal separator", () => {
    mockBrowser("userAgent", "Mozilla/5.0 (iPhone; CPU iPhone OS 26_5)");
    const box = renderBox();
    box.typeKeys("4,5");
    expect(box.now()).toEqual({ shown: "4.5", answer: 4.5 });
  });

  it("rounds a stored answer past the limit on leaving, or on Enter", () => {
    const box = renderBox(twoPlaces, 4.567);
    box.insert("1", 0);
    expect(box.now()).toEqual({ shown: "14.567", answer: 14.57 });
    const allowsSubmit = fireEvent.keyDown(box.input, { key: "Enter" });
    expect(allowsSubmit).toBe(true);
    expect(box.input.value).toBe("14.57");
  });

  it("clears the answer when emptied", () => {
    const box = renderBox();
    box.typeKeys("4");
    fireEvent.change(box.input, { target: { value: "" } });
    expect(box.now()).toEqual({ shown: "", answer: "" });
  });

  it.each([
    [undefined, "decimal"],
    [0, "decimal"],
    [-5, ""],
  ])("with a minimum of %p, asks for the keypad %p", (min, inputMode) => {
    expect(renderBox({ ...twoPlaces, min }).input.inputMode).toBe(inputMode);
  });
});

it("steps and ranges a number field without a decimal limit", () => {
  const { input } = renderBox({
    ...base,
    kind: "number",
    min: 1,
    max: 9,
    step: 2,
  });
  expect([input.type, input.min, input.max, input.step]).toEqual([
    "number",
    "1",
    "9",
    "2",
  ]);
});
