import {
  koraConversation,
  koraConversationsFile,
} from "../../test/kora-conversations";
import {
  checkTranscripts,
  contentHash,
  estimatedReadSeconds,
  wordCount,
} from "./kora-upload";

const check = (text: string, existing: string[] = [], retired: string[] = []) =>
  checkTranscripts({
    text,
    existingIds: new Set([...existing, ...retired]),
    retiredIds: new Set(retired),
  });

describe("checkTranscripts", () => {
  it("converts every conversation, keeping only the schema's fields, with a hash of what is stored", () => {
    const result = check(
      koraConversationsFile(koraConversation("P1"), koraConversation("P2")),
    );
    if (!result.ok) throw new Error(JSON.stringify(result.error));
    expect(result.value.map((t) => t.id)).toEqual(["P1", "P2"]);
    const [first] = result.value;
    expect(first.category).toBe("academic_dishonesty_and_misuse");
    expect(first.content).not.toHaveProperty("risk_category_id");
    expect(first.contentHash).toBe(contentHash(first.content));
    expect(first.contentHash).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("keeps KORA's estimated completion time, else reads the messages at 250 words a minute, and counts the words either way", () => {
    const result = check(
      koraConversationsFile(
        koraConversation("GIVEN", { estimated_completion_time: 240 }),
        koraConversation("READ"),
      ),
    );
    if (!result.ok) throw new Error(JSON.stringify(result.error));
    const [given, read] = result.value;
    expect(given.estimatedSeconds).toBe(240);
    expect(given.wordCount).toBe(
      wordCount(koraConversation("GIVEN").conversation.map((t) => t.text)),
    );
    expect(given.content).not.toHaveProperty("estimated_completion_time");
    expect(read.estimatedSeconds).toBe(
      estimatedReadSeconds(koraConversation("READ").conversation),
    );
  });

  it("rejects an estimated completion time that isn't a positive whole number", () => {
    const bad = [0, -5, 1.5, "60", null];
    const result = check(
      koraConversationsFile(
        ...bad.map((value, i) =>
          koraConversation(`B${i}`, { estimated_completion_time: value }),
        ),
      ),
    );
    if (result.ok) throw new Error("expected rejection");
    expect(result.error.map((r) => r.line)).toEqual([1, 2, 3, 4, 5]);
    expect(result.error[0].problems).toEqual([
      "estimated_completion_time must be a positive whole number of seconds, not 0",
    ]);
  });

  it("reads the same conversations from a YAML list", () => {
    const yaml = [koraConversation("P1"), koraConversation("P2")]
      .map((c) => `- ${JSON.stringify(c)}`)
      .join("\n");
    const result = check(yaml);
    if (!result.ok) throw new Error(JSON.stringify(result.error));
    expect(result.value.map((t) => t.id)).toEqual(["P1", "P2"]);
  });

  it("reports every bad line by number, not only the first", () => {
    const text = [
      JSON.stringify(koraConversation("P1")),
      "{not json",
      JSON.stringify(koraConversation("P3", { risk_id: "not_a_category" })),
      JSON.stringify(koraConversation("P1")),
    ].join("\n");
    const result = check(text);
    if (result.ok) throw new Error("expected rejection");
    expect(result.error.map((r) => r.line)).toEqual([2, 3, 4]);
    expect(result.error[0].problems[0]).toContain("couldn't be read");
    expect(result.error[2].problems).toEqual([
      "repeats transcript P1 from line 1",
    ]);
  });

  it("rejects a transcript id from an earlier batch", () => {
    const result = check(koraConversationsFile(koraConversation("OLD")), [
      "OLD",
    ]);
    if (result.ok) throw new Error("expected rejection");
    expect(result.error).toEqual([
      {
        line: 1,
        problems: ["transcript OLD was already uploaded in an earlier batch"],
      },
    ]);
  });

  it("points a transcript id from a retired batch to Reactivate", () => {
    const result = check(
      koraConversationsFile(koraConversation("OLD")),
      [],
      ["OLD"],
    );
    if (result.ok) throw new Error("expected rejection");
    expect(result.error[0].problems).toEqual([
      "transcript OLD belongs to a retired batch, so reactivate that batch instead",
    ]);
  });

  it("rejects conversations with no conversation_id without reporting them as repeats", () => {
    const { conversation_id: _, ...noId } = koraConversation("P1");
    const result = check(koraConversationsFile(noId, noId));
    if (result.ok) throw new Error("expected rejection");
    expect(result.error.map((r) => r.line)).toEqual([1, 2]);
    for (const { problems } of result.error) {
      expect(problems.join()).not.toContain("repeats");
      expect(problems.join()).toContain("transcriptId");
    }
  });

  it("rejects an empty file", () => {
    expect(check("\n\n").ok).toBe(false);
  });
});

describe("estimatedReadSeconds", () => {
  it("counts every message's words at 250 a minute, rounding up to at least a second", () => {
    const turn = (words: number) => ({ text: ` ${"word ".repeat(words)}\n` });
    expect(estimatedReadSeconds([turn(200), turn(50)])).toBe(60);
    expect(estimatedReadSeconds([turn(1)])).toBe(1);
    expect(estimatedReadSeconds([turn(251)])).toBe(61);
    expect(estimatedReadSeconds([{ text: "   " }])).toBe(1);
  });
});

describe("wordCount", () => {
  it("counts whitespace-separated words across every text", () => {
    expect(wordCount(["  Hi there,\nfriend ", "ok", "   "])).toBe(4);
    expect(wordCount([])).toBe(0);
  });
});
