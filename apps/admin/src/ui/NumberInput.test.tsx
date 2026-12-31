import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { NumberInput } from "./NumberInput";

const box = () => screen.getByRole<HTMLInputElement>("spinbutton");
const type = (value: string) => fireEvent.change(box(), { target: { value } });

function Held({ start, log }: { start: number; log: number[] }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <NumberInput
        integer
        min={1}
        max={20}
        value={value}
        onChange={(next) => {
          log.push(next);
          setValue(next);
        }}
      />
      <button onClick={() => setValue(start)}>Undo</button>
    </>
  );
}

describe("NumberInput", () => {
  it("can be emptied and retyped, a digit at a time", () => {
    const log: number[] = [];
    render(<Held start={3} log={log} />);
    type("");
    expect(box().value).toBe("");
    type("5");
    expect(box().value).toBe("5");
    expect(log).toEqual([5]);
  });

  it("shows the number it still has when left empty", () => {
    const log: number[] = [];
    render(<Held start={3} log={log} />);
    type("");
    fireEvent.blur(box());
    expect(box().value).toBe("3");
    expect(log).toEqual([]);
  });

  it("ignores a number below the minimum", () => {
    const log: number[] = [];
    render(<Held start={3} log={log} />);
    type("0");
    fireEvent.blur(box());
    expect(box().value).toBe("3");
    expect(log).toEqual([]);
  });

  it("holds a number above the maximum to it", () => {
    const log: number[] = [];
    render(<Held start={3} log={log} />);
    type("25");
    expect(box().value).toBe("25");
    expect(log).toEqual([20]);
    fireEvent.blur(box());
    expect(box().value).toBe("20");
  });

  it("shows a change made elsewhere while it is being edited", () => {
    render(<Held start={3} log={[]} />);
    type("7");
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(box().value).toBe("3");
  });
});
