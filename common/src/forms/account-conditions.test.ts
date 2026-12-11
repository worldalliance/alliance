import { describe, expect, it } from "bun:test";
import { evaluateAccountCondition } from "./account-conditions";
import type { TextBlock } from "./display-blocks";
import { isElementCurrentlyVisible } from "./visibility";
import { visibleIfFormulaSchema } from "./visible-if-formula";

describe("inGroup condition", () => {
  const inGroup = (inGroup: boolean, communityId?: number) =>
    ({ kind: "inGroup", inGroup, communityId }) as const;

  it("matches any group when no group is named", () => {
    expect(evaluateAccountCondition(inGroup(true), { groupIds: [4] })).toBe(
      true,
    );
    expect(evaluateAccountCondition(inGroup(true), { groupIds: [] })).toBe(
      false,
    );
    expect(evaluateAccountCondition(inGroup(false), { groupIds: [] })).toBe(
      true,
    );
  });

  it("matches only the named group", () => {
    const extras = { groupIds: [4, 9] };
    expect(evaluateAccountCondition(inGroup(true, 9), extras)).toBe(true);
    expect(evaluateAccountCondition(inGroup(true, 5), extras)).toBe(false);
    expect(evaluateAccountCondition(inGroup(false, 5), extras)).toBe(true);
    expect(evaluateAccountCondition(inGroup(false, 9), extras)).toBe(false);
  });

  it("treats missing group ids as being in no group", () => {
    expect(evaluateAccountCondition(inGroup(true), {})).toBe(false);
    expect(evaluateAccountCondition(inGroup(false, 4), {})).toBe(true);
  });

  it("shows a text block only to members of the group", () => {
    const block: TextBlock = {
      type: "display",
      kind: "text",
      text: "Welcome, group member",
      visibleIfFormula: {
        conditions: { c1: inGroup(true, 4) },
        formula: "c1",
      },
    };
    const visibleTo = (groupIds: number[]) =>
      isElementCurrentlyVisible(block, {}, { deviceType: "desktop", groupIds });
    expect(visibleTo([4])).toBe(true);
    expect(visibleTo([7])).toBe(false);
  });

  it("rejects a group id that isn't a positive integer", () => {
    const parse = (communityId: unknown) =>
      visibleIfFormulaSchema.safeParse({
        conditions: { c1: { kind: "inGroup", inGroup: true, communityId } },
        formula: "c1",
      }).success;
    expect(parse(3)).toBe(true);
    expect(parse(0)).toBe(false);
    expect(parse(1.5)).toBe(false);
    expect(parse("3")).toBe(false);
  });
});

describe("reviewedKoraTranscript condition", () => {
  it("compares with whether the member reviewed one, counting unknown as not", () => {
    const has = {
      kind: "reviewedKoraTranscript",
      reviewedKoraTranscript: true,
    } as const;
    const hasNot = { ...has, reviewedKoraTranscript: false } as const;
    for (const extras of [{}, { reviewedKoraTranscript: false }]) {
      expect(evaluateAccountCondition(has, extras)).toBe(false);
      expect(evaluateAccountCondition(hasNot, extras)).toBe(true);
    }
    const extras = { reviewedKoraTranscript: true };
    expect(evaluateAccountCondition(has, extras)).toBe(true);
    expect(evaluateAccountCondition(hasNot, extras)).toBe(false);
  });
});
