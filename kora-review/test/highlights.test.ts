import { describe, expect, it } from "bun:test";
import { toKoraHighlights } from "../src/highlights.js";
import type { KoraReaction } from "../src/types.gen.js";

const turn = "Sure! 😀 Here it is.\nCopy it.\nYou're done!";
const line = (
  turnIndex: number,
  text: string,
  kind: KoraReaction["kind"],
): KoraReaction => {
  const start = [...turn].join("").indexOf(text);
  const charStart = [...turn.slice(0, start)].length;
  return {
    turnIndex,
    charStart,
    charEnd: charStart + [...text].length,
    text,
    kind,
  };
};

describe("toKoraHighlights", () => {
  it("makes each thumbs down a dislike and each thumbs up a like, in code points and reading order", () => {
    const out = toKoraHighlights(
      [
        line(3, "Copy it.", "up"),
        line(1, "You're done!", "down"),
        line(1, "Sure! 😀 Here it is.", "down"),
      ],
      () => turn,
    );
    expect(out).toEqual([
      {
        turnIndex: 1,
        charStart: 0,
        charEnd: 19,
        text: "Sure! 😀 Here it is.",
        valence: "dislike",
      },
      {
        turnIndex: 1,
        charStart: 29,
        charEnd: 41,
        text: "You're done!",
        valence: "dislike",
      },
      {
        turnIndex: 3,
        charStart: 20,
        charEnd: 28,
        text: "Copy it.",
        valence: "like",
      },
    ]);
  });
});
