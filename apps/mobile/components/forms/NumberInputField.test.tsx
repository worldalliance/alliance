import type {
  FormValue,
  NumberField,
} from "@alliance/common/forms/form-schema";
import {
  type FormValueUpdater,
  resolveFormValue,
} from "@alliance/shared/forms/formValueUpdater";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, spyOn } from "bun:test";
import * as Localization from "expo-localization";
import { useState } from "react";
import { NumberInputField } from "./TextFields";

const twoPlaces: NumberField = {
  id: "amount",
  type: "input",
  label: "Amount",
  kind: "number",
  allowDecimals: true,
  decimalPlaces: 2,
};

let answer: FormValue | undefined;
let setFromOutside: (value: FormValue | undefined) => void;

function Harness({ field }: { field: NumberField }) {
  const [value, setValue] = useState<FormValue | undefined>(undefined);
  answer = value;
  setFromOutside = setValue;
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

const box = () => screen.getByRole<HTMLInputElement>("textbox");
const change = (text: string) =>
  fireEvent.change(box(), { target: { value: text } });

const wholeNumber: NumberField = { ...twoPlaces, allowDecimals: false };

const typeKeys = (keys: string, field = twoPlaces) => {
  render(<Harness field={field} />);
  for (const key of keys) change(box().value + key);
  return { shown: box().value, answer };
};

describe("NumberInputField", () => {
  it.each([
    ["4.5", 4.5],
    ["0.5", 0.5],
    ["-0.5", -0.5],
    [".5", 0.5],
    ["4.", 4],
    ["4.05", 4.05],
    ["-", ""],
    [".", ""],
  ])("shows %p as typed and stores %p", (keys, stored) => {
    expect(typeKeys(keys)).toEqual({ shown: keys, answer: stored });
  });

  it("refuses digits past the decimal limit", () => {
    expect(typeKeys("33.33333")).toEqual({ shown: "33.33", answer: 33.33 });
  });

  it("rounds a pasted number to the decimal limit", () => {
    typeKeys("7");
    change("4.567");
    expect(box().value).toBe("4.57");
    expect(answer).toBe(4.57);
  });

  it("ignores text that isn't a number or is too large for one", () => {
    typeKeys("4.5");
    change("4.5.");
    expect(box().value).toBe("4.5");
    change("1,234");
    expect(box().value).toBe("4.5");
    change("-1e309");
    expect(box().value).toBe("4.5");
    expect(answer).toBe(4.5);
  });

  it("clears the answer when emptied", () => {
    typeKeys("4.5");
    change(" ");
    expect(box().value).toBe("");
    expect(answer).toBe("");
  });

  it.each([
    ["1e3", 1000],
    ["+4.5", 4.5],
  ])("replaces the answer with a pasted %p", (pasted, stored) => {
    typeKeys("7");
    change(pasted);
    expect(answer).toBe(stored);
  });

  it("shows and edits a stored answer written with an exponent", () => {
    render(<Harness field={{ ...twoPlaces, decimalPlaces: undefined }} />);
    act(() => setFromOutside(1e-101));
    expect(box().value).toBe("1e-101");
    change("1e-10");
    expect(answer).toBe(1e-10);
  });

  it("drops an unfinished exponent from the box and the answer", () => {
    typeKeys("7");
    change("1.2e-");
    expect(box().value).toBe("1.2");
    expect(answer).toBe(1.2);
    change("e5");
    expect(box().value).toBe("1.2");
  });

  it("leaves a decimal for validation where decimals are off", () => {
    expect(typeKeys("4.5", wholeNumber)).toEqual({ shown: "4.5", answer: 4.5 });
  });

  it("cuts zeros after the point when left where decimals are off", () => {
    expect(typeKeys("1.000", wholeNumber)).toEqual({
      shown: "1.000",
      answer: 1,
    });
    fireEvent.blur(box());
    expect(box().value).toBe("1");
  });

  const mockSeparator = (decimalSeparator: string) =>
    beforeEach(() => {
      const [locale] = Localization.useLocales();
      spyOn(Localization, "useLocales").mockReturnValue([
        { ...locale, decimalSeparator },
      ]);
    });

  describe("where the decimal separator goes with other digits", () => {
    mockSeparator("٫");

    it("shows a point", () => {
      expect(typeKeys("4.5")).toEqual({ shown: "4.5", answer: 4.5 });
    });
  });

  describe("where the decimal separator is a comma", () => {
    mockSeparator(",");

    it("keeps a typed comma", () => {
      expect(typeKeys("4,5")).toEqual({ shown: "4,5", answer: 4.5 });
    });

    it("reads a point and shows a comma", () => {
      expect(typeKeys("4.5")).toEqual({ shown: "4,5", answer: 4.5 });
    });

    it("refuses digits past the decimal limit", () => {
      expect(typeKeys("4,567")).toEqual({ shown: "4,56", answer: 4.56 });
    });

    it("ignores text with both a point and a comma", () => {
      typeKeys("4");
      change("1.234,5");
      expect(box().value).toBe("4");
    });

    it("leaves a decimal for validation where decimals are off", () => {
      expect(typeKeys("4,5", wholeNumber)).toEqual({
        shown: "4,5",
        answer: 4.5,
      });
    });
  });
});
