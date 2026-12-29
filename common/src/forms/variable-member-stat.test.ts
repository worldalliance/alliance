import { describe, expect, it } from "bun:test";
import type { FormSchema, SelectField } from "./form-schema";
import { validateFormSchema } from "./form-schema-validate";
import { MemberStat, type MemberStats } from "./member-stats";
import { evaluateVariable } from "./variable-evaluation";
import { variableInputSchema } from "./variable-inputs";
import { variableFieldScope } from "./variable-scope";
import { variableTypeEnv, type FormVariable } from "./variables";

const STATS: MemberStats = {
  [MemberStat.TasksCompleted]: 13,
  [MemberStat.TasksAssigned]: 15,
  [MemberStat.CoParticipants]: 259,
};

const progress: FormVariable = {
  name: "progress",
  inputs: {
    done: { kind: "memberStat", stat: MemberStat.TasksCompleted },
    assigned: { kind: "memberStat", stat: MemberStat.TasksAssigned },
  },
  formula: 'done + "/" + assigned',
};

const schemaOf = (overrides: Partial<FormSchema>): FormSchema => ({
  pages: [{ id: "p1", fields: [] }],
  outputViews: [],
  ...overrides,
});

const messages = (schema: FormSchema) =>
  validateFormSchema(schema).map(({ message }) => message);

describe("variableInputSchema for member stat inputs", () => {
  it("round-trips a known stat", () => {
    const input = {
      kind: "memberStat",
      stat: MemberStat.CoParticipants,
    } as const;
    expect(variableInputSchema.parse(input)).toEqual(input);
  });

  it("rejects a stat this build doesn't know", () => {
    expect(
      variableInputSchema.safeParse({ kind: "memberStat", stat: "streak" })
        .success,
    ).toBe(false);
  });
});

describe("evaluateVariable with member stat inputs", () => {
  it("reads the member's stats", () => {
    expect(
      evaluateVariable(progress, {
        answers: {},
        fields: new Map(),
        memberStats: STATS,
      }),
    ).toEqual({ ok: true, value: "13/15" });
  });

  it("fails without stats rather than reading zeros", () => {
    expect(
      evaluateVariable(progress, { answers: {}, fields: new Map() }),
    ).toEqual({ ok: false, error: "The member's stats are not loaded" });
  });
});

describe("variableTypeEnv for member stat inputs", () => {
  it("types each stat as a number", () => {
    const env = variableTypeEnv(
      progress,
      variableFieldScope(schemaOf({}), new Map()),
    );
    expect(env.get("done")).toBe("number");
    expect(env.get("assigned")).toBe("number");
  });
});

describe("validateFormSchema with member stat inputs", () => {
  it("accepts a stat used in a visibility-style comparison", () => {
    expect(
      messages(
        schemaOf({
          variables: [
            {
              name: "few",
              inputs: {
                done: { kind: "memberStat", stat: MemberStat.TasksCompleted },
              },
              formula: "done < 3",
            },
          ],
        }),
      ),
    ).toEqual([]);
  });

  it("accepts a member stat in text an output view shows", () => {
    expect(
      validateFormSchema(
        schemaOf({
          pages: [
            {
              id: "p1",
              fields: [
                {
                  id: "n",
                  type: "input",
                  kind: "number",
                  label: "I did #{progress} tasks",
                },
              ],
            },
          ],
          variables: [progress],
          outputViews: [
            {
              type: "default",
              id: "view",
              blocks: [{ id: "b", fieldId: "n" }],
            },
          ],
        }),
      ),
    ).toEqual([]);
  });

  it("rejects a period that ends before it starts", () => {
    const periodOf = (from: string, to: string) =>
      messages(schemaOf({ memberStatsPeriod: { from, to } }));
    expect(periodOf("2026-01-01", "2026-01-01")).toEqual([]);
    expect(periodOf("2026-12-31", "2026-01-01")).toHaveLength(1);
  });

  it("rejects a member stat in an options formula", () => {
    const field: SelectField = {
      id: "pick",
      type: "input",
      kind: "select",
      label: "Pick",
      options: [],
      optionsFormula: {
        inputs: {
          done: { kind: "memberStat", stat: MemberStat.TasksCompleted },
        },
        formula: "[]",
      },
    };
    expect(
      messages(schemaOf({ pages: [{ id: "p1", fields: [field] }] })),
    ).toEqual([
      `Options formula: Input "done" reads the member's stats, which an options formula can't read`,
    ]);
  });
});
