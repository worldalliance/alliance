import type { FormSchema, FormValue } from "./form-schema";
import { MemberStat } from "./member-stats";
import { postedOutput, type SavedResponse } from "./posted-output";

const schema: FormSchema = {
  pages: [
    {
      id: "p1",
      fields: [
        {
          id: "org",
          type: "input",
          kind: "text",
          label: "Where did you donate?",
          output: { output: true },
        },
        {
          id: "vote",
          type: "input",
          kind: "radio",
          label: "Would you donate again?",
          options: [
            { label: "Yes", value: "yes" },
            { label: "No", value: "no" },
          ],
          output: { output: true },
        },
        {
          id: "notes",
          type: "input",
          kind: "text",
          label: "Notes for staff",
        },
      ],
    },
  ],
  outputViews: [
    {
      type: "default",
      id: "v1",
      blocks: [
        {
          id: "sentence",
          type: "display",
          kind: "text",
          text: "I donated to #{org}.",
        },
        { id: "b-vote", fieldId: "vote", showLabel: true },
      ],
    },
  ],
  variables: [
    {
      name: "org",
      inputs: { org: { kind: "field", fieldId: "org" } },
      formula: "org",
    },
  ],
};

const response = (
  answers: Record<string, FormValue>,
  publicAnswers: Record<string, boolean>,
): SavedResponse => ({
  schema,
  answers,
  publicAnswers,
  validatorResults: {},
  deviceType: undefined,
  formulaChoices: {},
  randomizationKey: undefined,
  memberStats: { [MemberStat.TasksCompleted]: 18 },
});

const post = (
  answers: Record<string, FormValue>,
  publicAnswers: Record<string, boolean>,
) => postedOutput(response(answers, publicAnswers)).output;

describe("postedOutput", () => {
  it("shows the stats saved with the response", () => {
    const withStats: FormSchema = {
      ...schema,
      variables: [
        {
          name: "org",
          inputs: {
            done: { kind: "memberStat", stat: MemberStat.TasksCompleted },
          },
          formula: 'done + " tasks"',
        },
      ],
    };
    const { output } = postedOutput({
      ...response({ org: "GiveDirectly", vote: "yes" }, { vote: true }),
      schema: withStats,
    });
    expect(output?.schema.outputViews[0].blocks[0]).toEqual(
      expect.objectContaining({ text: "I donated to 18 tasks." }),
    );
  });

  it("posts the public answers the output view draws", () => {
    const output = post(
      { org: "GiveDirectly", vote: "yes" },
      { org: true, vote: true },
    );
    expect(output?.answers).toEqual({ vote: "yes" });
    expect(output?.schema.outputViews[0].blocks).toEqual([
      expect.objectContaining({ text: "I donated to GiveDirectly." }),
      expect.objectContaining({ fieldId: "vote" }),
    ]);
  });

  it("leaves out an answer the member kept private", () => {
    const output = post(
      { org: "GiveDirectly", vote: "yes" },
      { org: true, vote: false },
    );
    expect(output?.answers).toEqual({});
    expect(output?.schema.outputViews[0].blocks).toEqual([
      expect.objectContaining({ text: "I donated to GiveDirectly." }),
    ]);
  });

  it("posts nothing when every answer was kept private", () => {
    expect(
      post({ org: "GiveDirectly", vote: "yes" }, { org: false, vote: false }),
    ).toBeNull();
  });

  it("posts nothing when no output question was answered", () => {
    expect(post({}, { org: true, vote: true })).toBeNull();
    expect(post({ org: "", vote: "" }, { org: true, vote: true })).toBeNull();
  });

  it("shows the random pick the submitter saw", () => {
    const picking: FormSchema = {
      ...schema,
      outputViews: [
        {
          type: "default",
          id: "v1",
          blocks: [
            { id: "t", type: "display", kind: "text", text: "Pick: #{pick}" },
            { id: "b-vote", fieldId: "vote", showLabel: true },
          ],
        },
      ],
      variables: [
        {
          name: "pick",
          inputs: { input1: { kind: "random" } },
          formula: '["Red"][input1 % 1]',
        },
      ],
    };
    const { output } = postedOutput({
      ...response({ vote: "yes" }, { vote: true }),
      schema: picking,
      randomizationKey: "form:9:user:42",
    });
    expect(output?.schema.outputViews[0].blocks[0]).toEqual(
      expect.objectContaining({ text: "Pick: Red" }),
    );
  });

  it("posts no member's own display content", () => {
    const personal: FormSchema = {
      ...schema,
      outputViews: [
        {
          type: "default",
          id: "v1",
          blocks: [
            {
              id: "t",
              type: "display",
              kind: "text",
              text: "Thanks",
              manualPerUser: true,
              manualUserContent: { "42": { text: "Thanks, Ana" } },
            },
            { id: "b-vote", fieldId: "vote", showLabel: true },
          ],
        },
      ],
    };
    const { output } = postedOutput({
      ...response({ vote: "yes" }, { vote: true }),
      schema: personal,
    });
    expect(output?.schema.outputViews[0].blocks[0]).not.toHaveProperty(
      "manualUserContent",
      expect.anything(),
    );
  });

  it("posts nothing for answers only to questions not marked for output", () => {
    expect(post({ notes: "Call me" }, { notes: true })).toBeNull();
  });
});
