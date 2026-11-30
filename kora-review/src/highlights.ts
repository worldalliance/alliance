import type { KoraReaction } from "./types.gen.js";

/** One highlight as KORA's export describes it, before ids are attached. */
export type KoraHighlightSpan = {
  turnIndex: number;
  charStart: number;
  charEnd: number;
  text: string;
  valence: "like" | "dislike";
};

export const slicePoints = (s: string, start: number, end: number) =>
  [...s].slice(start, end).join("");

const VALENCE: Record<KoraReaction["kind"], KoraHighlightSpan["valence"]> = {
  up: "like",
  down: "dislike",
};

/** KORA's highlights from a rating's reactions: each 👍 is a like and each 👎 a dislike. */
export function toKoraHighlights(
  reactions: KoraReaction[],
  turnText: (turnIndex: number) => string,
): KoraHighlightSpan[] {
  return reactions
    .map((r) => ({
      turnIndex: r.turnIndex,
      charStart: r.charStart,
      charEnd: r.charEnd,
      text: slicePoints(turnText(r.turnIndex), r.charStart, r.charEnd),
      valence: VALENCE[r.kind],
    }))
    .sort((a, b) => a.turnIndex - b.turnIndex || a.charStart - b.charStart);
}
