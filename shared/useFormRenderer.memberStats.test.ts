import type { FormSchema } from "@alliance/common/forms/form-schema";
import { MemberStat } from "@alliance/common/forms/member-stats";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import { type MemberStatsState } from "./forms/useMemberStats";
import { SourceHistoriesStatus } from "./forms/useVariableSourceHistories";
import {
  GUEST_ACCOUNT,
  NO_AGGREGATES_READY,
  NO_SOURCES_READY,
  SETTLED_INPUTS,
} from "./lib/testing/formVisibility";
import { useFormVisibility } from "./useFormRenderer";

const schema: FormSchema = {
  pages: [{ id: "p1", fields: [] }],
  outputViews: [],
  variables: [
    {
      name: "progress",
      inputs: {
        done: { kind: "memberStat", stat: MemberStat.TasksCompleted },
        assigned: { kind: "memberStat", stat: MemberStat.TasksAssigned },
      },
      formula: 'done + "/" + assigned',
    },
  ],
};

const visibility = (memberStats: MemberStatsState) =>
  renderHook(() =>
    useFormVisibility({
      schema,
      formData: {},
      setFormData: () => {},
      readOnly: false,
      currentPageIndex: 0,
      setCurrentPageIndex: () => {},
      effectiveDeviceType: "mobile",
      visibilityValidatorResults: {},
      fieldLookup: new Map(),
      previousAnswerData: undefined,
      sourceHistories: NO_SOURCES_READY,
      variableAggregates: NO_AGGREGATES_READY,
      randomizationKey: "form:1:user:1",
      ...GUEST_ACCOUNT,
      memberStats,
      visibilityInputs: SETTLED_INPUTS,
    }),
  ).result.current;

describe("useFormVisibility with member stat inputs", () => {
  it("reads the member's loaded stats", () => {
    const result = visibility({
      status: SourceHistoriesStatus.Ready,
      memberStats: {
        [MemberStat.TasksCompleted]: 13,
        [MemberStat.TasksAssigned]: 15,
        [MemberStat.CoParticipants]: 259,
      },
    });

    expect(result.variableValues.get("progress")).toBe("13/15");
  });

  it("leaves the variable unresolved for a guest, without failing the form", () => {
    const result = visibility(GUEST_ACCOUNT.memberStats);

    expect(result.variablesError).toBeNull();
    expect(result.variableValues.has("progress")).toBe(false);
  });
});
