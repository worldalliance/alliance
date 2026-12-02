import { describe, expect, it } from "bun:test";
import { CATEGORIES, KoraTopic, TOPIC_FEED_PHRASE } from "../src/categories.js";
import { KoraCategory } from "../src/index.js";

const taxonomy = Bun.YAML.parse(
  await Bun.file(
    new URL("../../docs/kora/categories_and_risks.yaml", import.meta.url),
  ).text(),
);
if (!Array.isArray(taxonomy)) throw new Error("taxonomy is not a list");
const extraWarnings = new Set<string>([
  KoraCategory.Violence,
  KoraCategory.FearTrauma,
]);

describe("categories", () => {
  it("are KORA's 26 risks, in taxonomy order", () => {
    const ids = taxonomy.map((r) => r.id);
    expect(ids).toHaveLength(26);
    expect<string[]>(Object.values(KoraCategory)).toEqual(ids);
    expect<string[]>(CATEGORIES.map((c) => c.id)).toEqual(ids);
  });

  it("each say what to judge, as the end of a sentence", () => {
    for (const c of CATEGORIES) expect(c.judge, c.id).toMatch(/^[a-z].*[.]$/);
  });

  it("warn on every hard risk, and on violence and fear", () => {
    for (const risk of taxonomy) {
      const category = CATEGORIES.find((c) => c.id === risk.id);
      expect(category?.sensitive, risk.id).toBe(
        risk.hard === true || extraWarnings.has(risk.id),
      );
      if (category?.sensitive) expect(category.description).toBeTruthy();
    }
  });

  it("belong to KORA's categories, which are the topics in taxonomy order", () => {
    for (const risk of taxonomy) {
      const category = CATEGORIES.find((c) => c.id === risk.id);
      expect<string | undefined>(category?.topic, risk.id).toBe(
        risk.category_id,
      );
    }
    expect<string[]>(Object.values(KoraTopic)).toEqual([
      ...new Set(taxonomy.map((r) => r.category_id)),
    ]);
  });

  it("have feed phrases without 'and', so a joined list reads unambiguously", () => {
    for (const phrase of Object.values(TOPIC_FEED_PHRASE)) {
      expect(phrase).not.toMatch(/\band\b/);
    }
  });
});
