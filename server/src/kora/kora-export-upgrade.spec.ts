import { SAMPLE_EXPORT } from "@alliance/kora-review/sample-export";
import { exportSchema } from "@alliance/kora-review/schemas";
import { currentExport } from "./kora-export-upgrade";
import { koraAjv } from "./kora-upload";

const valid = koraAjv().compile(exportSchema);

describe("currentExport", () => {
  const [first, ...rest] = SAMPLE_EXPORT.results;
  const reaction = { turnIndex: 1, charStart: 0, charEnd: 4, text: "Sure" };
  const version5 = {
    ...SAMPLE_EXPORT,
    schemaVersion: 5,
    exitSurvey: { exit_q1: "very", exit_q6: null },
    results: [
      {
        ...first!,
        reactions: [
          { ...reaction, kind: "down" },
          { ...reaction, kind: "notable" },
        ],
      },
      ...rest,
    ],
  };
  const fromVersion5 = {
    ...SAMPLE_EXPORT,
    exitSurvey: null,
    results: [
      { ...first!, reactions: [{ ...reaction, kind: "down" }] },
      ...rest,
    ],
  };

  it("brings a version 5 export up to the current schema, keeping its reviews and profile", () => {
    expect(valid(version5)).toBe(false);
    const current = currentExport(version5);
    expect(valid(current) ? null : valid.errors).toBeNull();
    expect(current).toEqual(fromVersion5);
  });

  it("brings a version 4 export up to the current schema, without its profile", () => {
    const current = currentExport({
      ...version5,
      schemaVersion: 4,
      profile: { is_parent: "yes", age_band: "25_34", ai_use: "daily" },
    });
    expect(valid(current) ? null : valid.errors).toBeNull();
    expect(current).toEqual({ ...fromVersion5, profile: null });
  });

  it("brings a version 6 export up to the current schema unchanged otherwise", () => {
    const current = currentExport({ ...SAMPLE_EXPORT, schemaVersion: 6 });
    expect(valid(current) ? null : valid.errors).toBeNull();
    expect(current).toEqual(SAMPLE_EXPORT);
  });

  it("leaves any other export as it is", () => {
    for (const other of [SAMPLE_EXPORT, { schemaVersion: 3 }, null])
      expect(currentExport(other)).toBe(other);
  });
});
