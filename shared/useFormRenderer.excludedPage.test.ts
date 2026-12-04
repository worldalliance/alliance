import type { FormSchema, Page } from "@alliance/common/forms/form-schema";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import {
  NO_AGGREGATES_READY,
  NO_SOURCES_READY,
  SETTLED_INPUTS,
} from "./lib/testing/formVisibility";
import { useFormVisibility } from "./useFormRenderer";

const schema: FormSchema = {
  pages: [
    { id: "p1", fields: [] },
    { id: "p2", fields: [] },
    { id: "p3", fields: [] },
  ],
  outputViews: [],
  aggregateViews: [],
};

const visibility = (params: {
  currentPageIndex: number;
  isPageExcluded: (page: Page) => boolean;
  moves?: number[];
}) =>
  renderHook(() =>
    useFormVisibility({
      schema,
      formData: {},
      setFormData: () => {},
      readOnly: false,
      currentPageIndex: params.currentPageIndex,
      setCurrentPageIndex: (index) => params.moves?.push(index),
      effectiveDeviceType: "mobile",
      isPageExcluded: params.isPageExcluded,
      visibilityValidatorResults: {},
      fieldLookup: new Map(),
      previousAnswerData: undefined,
      sourceHistories: NO_SOURCES_READY,
      variableAggregates: NO_AGGREGATES_READY,
      randomizationKey: "form:1:user:1",
      userHasCity: false,
      firstContractSignedAt: null,
      completedActionCount: 0,
      visibilityInputs: SETTLED_INPUTS,
    }),
  ).result.current;

describe("useFormVisibility with an excluded page", () => {
  it("steps past the page, and moves off it", () => {
    const moves: number[] = [];
    const isPageExcluded = (page: Page) => page.id === "p2";

    const atStart = visibility({ currentPageIndex: 0, isPageExcluded, moves });
    expect(atStart.visiblePageIndices).toEqual([0, 2]);
    expect(atStart.nextVisiblePageIndex).toBe(2);
    expect(moves).toEqual([]);
    visibility({ currentPageIndex: 1, isPageExcluded, moves });
    expect(moves).toEqual([2]);
  });

  it("keeps the pages when every one of them is excluded", () => {
    expect(
      visibility({ currentPageIndex: 0, isPageExcluded: () => true })
        .visiblePageIndices,
    ).toEqual([0, 1, 2]);
  });
});
