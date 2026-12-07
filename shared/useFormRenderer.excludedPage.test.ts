import type { FormSchema, Page } from "@alliance/common/forms/form-schema";
import type { FormValue } from "@alliance/common/forms/form-value";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "bun:test";
import {
  NO_AGGREGATES_READY,
  NO_SOURCES_READY,
  SETTLED_INPUTS,
  textField,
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
  schema?: FormSchema;
  formData?: Record<string, FormValue>;
}) =>
  renderHook(() =>
    useFormVisibility({
      schema: params.schema ?? schema,
      formData: params.formData ?? {},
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

  it("keeps an excluded page while a question on it shows", () => {
    const followUp: FormSchema = {
      ...schema,
      pages: [
        { id: "p1", fields: [textField("f1")] },
        {
          id: "p2",
          fields: [
            {
              ...textField("f2"),
              visibleIfFormula: {
                conditions: {
                  c1: { kind: "hasValue", when: "f1", hasValue: true },
                },
                formula: "c1",
              },
            },
          ],
        },
      ],
    };
    const isPageExcluded = (page: Page) => page.id === "p2";

    expect(
      visibility({ currentPageIndex: 0, isPageExcluded, schema: followUp })
        .visiblePageIndices,
    ).toEqual([0]);
    expect(
      visibility({
        currentPageIndex: 0,
        isPageExcluded,
        schema: followUp,
        formData: { f1: "yes" },
      }).visiblePageIndices,
    ).toEqual([0, 1]);
  });

  it("keeps the pages when every one of them is excluded", () => {
    expect(
      visibility({ currentPageIndex: 0, isPageExcluded: () => true })
        .visiblePageIndices,
    ).toEqual([0, 1, 2]);
  });
});
