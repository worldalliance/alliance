import type { FormSchema } from "@alliance/common/forms/form-schema";
import { MemberStat } from "@alliance/common/forms/member-stats";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, render, screen } from "@testing-library/react";
import { Harness, town } from "./VariableBuilder.testHarness";

serveApi(
  routes({
    "GET /tasks/listForms": () => Response.json([{ id: 1, title: "This one" }]),
  }),
);

const progress: FormSchema = {
  pages: [{ id: "p1", fields: [town] }],
  outputViews: [],
  variables: [
    {
      name: "progress",
      inputs: { input1: { kind: "field", fieldId: "town" } },
      formula: "input1",
    },
  ],
};

const result = () => screen.getByText(/^Result:/).textContent;

describe("VariableBuilder member stats", () => {
  it("edits the form's one period beside each stat, and only there", async () => {
    const saved: FormSchema[] = [];
    render(<Harness initial={progress} onSave={(next) => saved.push(next)} />);
    const mode = await screen.findByLabelText("What input1 reads");
    expect(screen.queryByLabelText(/^From/)).toBeNull();

    fireEvent.change(mode, { target: { value: "memberStat" } });
    fireEvent.change(screen.getByLabelText(/^From/), {
      target: { value: "2026-01-01" },
    });
    fireEvent.change(screen.getByLabelText(/^To/), {
      target: { value: "2025-12-31" },
    });
    expect(saved.at(-1)?.memberStatsPeriod).toEqual({
      from: "2026-01-01",
      to: "2025-12-31",
    });
    expect(screen.getByText(/start date must be/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/^From/), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText(/^To/), { target: { value: "" } });
    expect(saved.at(-1)?.memberStatsPeriod).toBeUndefined();
  });

  it("reads a picked stat, previewed with a sample number", async () => {
    const saved: FormSchema[] = [];
    render(<Harness initial={progress} onSave={(next) => saved.push(next)} />);

    const mode = await screen.findByLabelText("What input1 reads");
    fireEvent.change(mode, { target: { value: "memberStat" } });
    expect(saved.at(-1)?.variables?.[0].inputs.input1).toEqual({
      kind: "memberStat",
      stat: MemberStat.TasksCompleted,
    });
    expect(screen.queryByLabelText("Field read by input1")).toBeNull();
    expect(screen.getByText("input1: number")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Stat read by input1"), {
      target: { value: MemberStat.CoParticipants },
    });
    expect(saved.at(-1)?.variables?.[0].inputs.input1).toEqual({
      kind: "memberStat",
      stat: MemberStat.CoParticipants,
    });

    const formula = document.querySelector("textarea");
    if (!formula) throw new Error("no formula box");
    fireEvent.change(formula, {
      target: { value: `input1 + " people"` },
    });
    fireEvent.change(screen.getByLabelText("Preview with, for input1"), {
      target: { value: "259" },
    });
    expect(result()).toContain("Result: 259 people");

    fireEvent.change(mode, { target: { value: "answers" } });
    expect(saved.at(-1)?.variables?.[0].inputs.input1).toEqual({
      kind: "field",
      fieldId: "town",
    });
  });
});
