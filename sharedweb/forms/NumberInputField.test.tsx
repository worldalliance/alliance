import type { FormValue } from "@alliance/common/forms/form-schema";
import {
  type FormValueUpdater,
  resolveFormValue,
} from "@alliance/shared/forms/formValueUpdater";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { SiteAppProvider } from "../ui/SiteAppProvider";
import { base } from "./RenderField.fixtures";
import { NumberInputField } from "./TextFields";

function renderBox(range: { min?: number; max?: number } = {}) {
  const answers: FormValue[] = [];
  function Harness() {
    const [value, setValue] = useState<FormValue | undefined>("");
    return (
      <NumberInputField
        field={{
          ...base,
          kind: "number",
          allowDecimals: true,
          decimalPlaces: 2,
          ...range,
        }}
        value={value}
        onChange={(update: FormValueUpdater) => {
          const next = resolveFormValue(update, value);
          answers.push(next);
          setValue(next);
        }}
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
  const input = screen.getByRole<HTMLInputElement>("spinbutton");
  return {
    input,
    answers,
    change: (text: string) =>
      fireEvent.change(input, { target: { value: text } }),
  };
}

describe("NumberInputField", () => {
  it("cuts the box to the decimal limit when left, not while typing", () => {
    const { input, answers, change } = renderBox();
    for (const text of ["4.00", "4.500", "4.5700"]) {
      change(text);
      expect(input.value).toBe(text);
    }
    expect(answers).toEqual([4, 4.5, 4.57]);
    fireEvent.blur(input);
    expect(input.value).toBe("4.57");
  });

  it("shows the rounded answer on Enter, which submits without leaving", () => {
    const { input, answers, change } = renderBox();
    change("4.004");
    fireEvent.keyDown(input, { key: "0" });
    expect(input.value).toBe("4.004");
    const allowsSubmit = fireEvent.keyDown(input, { key: "Enter" });
    expect(allowsSubmit).toBe(true);
    expect(input.value).toBe("4");
    expect(answers).toEqual([4]);
  });

  it("passes the browser's check by its answer, as a press can leave the focus", () => {
    const { input, answers, change } = renderBox({ min: 2, max: 4 });
    change("4.004");
    expect(input.checkValidity()).toBe(true);
    change("1.996");
    expect(input.checkValidity()).toBe(true);
    expect(answers).toEqual([4, 2]);
    for (const text of ["5", "4.006", "1.994"]) {
      change(text);
      expect(input.checkValidity()).toBe(false);
    }
  });

  it("keeps a range while the text rounds, as the browser steps within it", () => {
    const { input, change } = renderBox({ min: 2, max: 4 });
    const range = () => [input.min, input.max];
    change("3.456");
    expect(range()).toEqual(["2", "4"]);
    change("4.004");
    expect(range()).toEqual(["2", "4.004"]);
    change("1.996");
    expect(range()).toEqual(["1.996", "4"]);
  });

  it("counts trailing zeros towards the decimal limit", () => {
    const { input, answers, change } = renderBox();
    change("4.0000");
    fireEvent.blur(input);
    expect(input.value).toBe("4");
    expect(answers).toEqual([4]);
  });

  it("clears the answer when emptied", () => {
    const { input, answers, change } = renderBox();
    change("4");
    change("");
    expect(input.value).toBe("");
    expect(answers).toEqual([4, ""]);
  });
});
