import { countAnswers, NO_ANSWER } from "./kora-answers";

describe("countAnswers", () => {
  it("counts each reviewer's profile once, every exit survey but its free text and time, and each value of a list answer", () => {
    const result = countAnswers([
      {
        reviewerId: "r1",
        exported: {
          profile: { is_parent: "yes", children_age_bands: ["7to9", "10to12"] },
          exitSurvey: null,
        },
      },
      {
        reviewerId: "r1",
        exported: {
          profile: { is_parent: "no", children_age_bands: null },
          exitSurvey: {
            answeredAt: "2026-11-30T12:00:00.000Z",
            exit_q1: "very",
            exit_q7: "a note",
          },
        },
      },
      {
        reviewerId: "r2",
        exported: {
          profile: { is_parent: "yes", children_age_bands: null },
          exitSurvey: { exit_q1: "very" },
        },
      },
      {
        reviewerId: "r3",
        exported: { profile: null, exitSurvey: { exit_q1: null } },
      },
    ]);
    expect(result.profiles).toBe(2);
    expect(result.profile).toEqual([
      { question: "is_parent", answers: [{ value: "yes", count: 2 }] },
      {
        question: "children_age_bands",
        answers: [
          { value: "10to12", count: 1 },
          { value: "7to9", count: 1 },
          { value: NO_ANSWER, count: 1 },
        ],
      },
    ]);
    expect(result.exitSurveys).toBe(3);
    expect(result.exitSurvey).toEqual([
      {
        question: "exit_q1",
        answers: [
          { value: "very", count: 2 },
          { value: NO_ANSWER, count: 1 },
        ],
      },
    ]);
  });
});
