import type {
  FormValue,
  NumberField,
} from "@alliance/common/forms/form-schema";
import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { type FormValueUpdater, resolveFormValue } from "./formValueUpdater";
import { useNumberText } from "./useNumberText";

const twoPlaces: NumberField = {
  id: "amount",
  type: "input",
  label: "Amount",
  kind: "number",
  allowDecimals: true,
  decimalPlaces: 2,
};

function renderNumberText(field = twoPlaces, initial?: FormValue) {
  const { result } = renderHook(() => {
    const [value, setValue] = useState<FormValue | undefined>(initial);
    const box = useNumberText({
      field,
      value,
      onChange: (update: FormValueUpdater) =>
        setValue((current) => resolveFormValue(update, current)),
    });
    return { ...box, value, setValue };
  });
  return {
    type: (text: string) => act(() => result.current.onType(text)),
    commit: () => act(() => result.current.onCommit()),
    typeAndCommit: (text: string) =>
      act(() => {
        result.current.onType(text);
        result.current.onCommit();
      }),
    setFromOutside: (value: FormValue) =>
      act(() => result.current.setValue(value)),
    now: () => ({ text: result.current.text, answer: result.current.value }),
  };
}

describe("useNumberText", () => {
  it.each([
    ["4.00", 4, "4.00"],
    ["4.0", 4, "4.0"],
    ["4", 4, "4"],
    [".5", 0.5, ".5"],
    ["1e3", 1000, "1e3"],
    ["1e-", "", ""],
    ["1e999", "", ""],
    ["9007199254740993", 9007199254740992, "9007199254740992"],
    ["1e21", 1e21, "1e21"],
    ["1e307", 1e307, "1e307"],
    ["e5", "", ""],
    ["-", "", ""],
    ["", "", ""],
  ])(
    "keeps %p while it is typed, answers %p and leaves %p",
    (typed, answer, left) => {
      const box = renderNumberText();
      box.type(typed);
      expect(box.now()).toEqual({ text: typed, answer });
      box.commit();
      expect(box.now()).toEqual({ text: left, answer });
    },
  );

  it.each([
    ["4.0000", 4, "4"],
    ["4.567", 4.57, "4.57"],
    ["-4.000", -4, "-4"],
    ["4.00e-1", 0.4, "0.4"],
    ["12345e-3", 12.35, "12.35"],
    ["1000000000000000100.0000", 1000000000000000100, "1000000000000000100"],
  ])("rounds %p, put in at once, to %p", (pasted, answer, text) => {
    const box = renderNumberText();
    box.type(pasted);
    expect(box.now()).toEqual({ text, answer });
  });

  it.each([
    ["33.33", "33.333", 33.33],
    ["4.00", "4.000", 4],
    ["4.00", "4.500", 4],
  ])("at %p, refuses the key that makes it %p", (text, next, answer) => {
    const box = renderNumberText();
    box.type(text);
    box.type(next);
    expect(box.now()).toEqual({ text, answer });
  });

  it("takes whole digits at the decimal limit", () => {
    const box = renderNumberText();
    box.type("4.25");
    box.type("14.25");
    expect(box.now()).toEqual({ text: "14.25", answer: 14.25 });
  });

  it("edits a stored answer that is past the limit", () => {
    const box = renderNumberText(twoPlaces, 4.567);
    box.type("14.567");
    expect(box.now()).toEqual({ text: "14.567", answer: 14.57 });
    box.type("14.5678");
    expect(box.now().text).toBe("14.567");
    box.commit();
    expect(box.now()).toEqual({ text: "14.57", answer: 14.57 });
  });

  it.each([
    [undefined, "4.0001", 4.0001, "4.0001"],
    [0, "4.0", 4, "4"],
    [-1, "45", 50, "50"],
    [10, "123456789.1234567", 123456789.1234567, "123456789.1234567"],
    [10, "123456789.12345670000", 123456789.1234567, "123456789.1234567"],
    [10, "12345678.1234567890", 12345678.12345679, "12345678.12345679"],
    [10, "0.0000001", 1e-7, "0.0000001"],
    [101, `4.${"0".repeat(102)}`, 4, "4"],
  ])(
    "with a limit of %p, %p answers %p and leaves %p",
    (decimalPlaces, typed, answer, left) => {
      const box = renderNumberText({ ...twoPlaces, decimalPlaces });
      box.type(typed);
      box.commit();
      expect(box.now()).toEqual({ text: left, answer });
    },
  );

  it.each([
    ["4.567", 4.567, "4.567"],
    ["1.000", 1, "1"],
    ["1.234e3", 1234, "1.234e3"],
    ["1000", 1000, "1000"],
  ])(
    "where decimals are off, %p answers %p and leaves %p",
    (typed, answer, left) => {
      const box = renderNumberText({ ...twoPlaces, allowDecimals: false });
      box.type(typed);
      expect(box.now()).toEqual({ text: typed, answer });
      box.commit();
      expect(box.now()).toEqual({ text: left, answer });
    },
  );

  it.each([
    [1e-101, "1e-101"],
    [1.0000000000000001e21, "1.0000000000000001e+21"],
    [4.5, "4.5"],
    ["", ""],
  ])("shows a stored %p as %p", (stored, text) => {
    expect(renderNumberText(twoPlaces, stored).now().text).toBe(text);
  });

  it("commits the text typed just before, in the same batch", () => {
    const box = renderNumberText();
    box.type("4.0");
    box.typeAndCommit("4.000");
    expect(box.now()).toEqual({ text: "4", answer: 4 });
  });

  it("drops typed text for good once the answer is set from outside", () => {
    const box = renderNumberText();
    box.type("4.");
    box.setFromOutside(7.25);
    expect(box.now().text).toBe("7.25");
    box.setFromOutside(4);
    expect(box.now().text).toBe("4");
  });
});
