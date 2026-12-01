import type { MarksCtx } from "./context.js";
import type {
  Mark,
  Piece,
  Reaction,
  ReactionKind,
  Span,
  View,
} from "./types.js";

/** The conversation's reactions, as the text of its replies they cover. */
export function createMarks(ctx: MarksCtx) {
  const { S, aiTurn, cur } = ctx;

  const list = (): Reaction[] => (S.reactions[cur().id] ||= []);

  const views = () => Object.values(S.views).sort((a, b) => a.mi - b.mi);

  const overlaps = (a: Span, b: Span) =>
    a.mi === b.mi && a.start < b.end && b.start < a.end;
  /** The reaction every one of these spans already has. */
  function kindOf(spans: Span[]): ReactionKind | null {
    const kinds = spans.map(
      (s) =>
        list().find(
          (r) => r.mi === s.mi && r.start <= s.start && r.end >= s.end,
        )?.kind ?? null,
    );
    return kinds.every((k) => k === kinds[0]) ? (kinds[0] ?? null) : null;
  }
  const piecesIn = (v: View, s: Span): Piece[] =>
    v.pieces.filter((p) => p.start < s.end && p.end > s.start);
  /** The part of a piece's text a span covers, as offsets into that text. */
  const within = (p: Piece, s: Span): [number, number] =>
    p.atomic
      ? [0, p.text.length]
      : [
          Math.max(0, s.start - p.start),
          Math.min(p.text.length, s.end - p.start),
        ];
  function spanText(s: Span): string {
    const v = S.views[s.mi];
    if (!v) return "";
    let text = "";
    let blk: number | null = null;
    for (const p of piecesIn(v, s)) {
      if (blk !== null && p.blk !== blk) text += "\n";
      blk = p.blk;
      text += p.text.slice(...within(p, s));
    }
    return text
      .replace(/[^\S\n]+/g, " ")
      .replace(/ *\n */g, "\n")
      .trim();
  }
  /** The span without the spaces at its ends, or null when it's all spaces. */
  function trimmed(s: Span): Span | null {
    const text = S.views[s.mi]?.content.slice(s.start, s.end) ?? "";
    if (!text.trim()) return null;
    const start = s.start + text.length - text.trimStart().length;
    return { mi: s.mi, start, end: start + text.trim().length };
  }
  /** The reactions on the replies, in reading order. */
  const marks = (): Mark[] =>
    list()
      .filter((r) => S.views[r.mi])
      .sort((a, b) => a.mi - b.mi || a.start - b.start)
      .map((r) => ({
        kind: r.kind,
        span: { mi: r.mi, start: r.start, end: r.end },
        turn: aiTurn(cur(), r.mi),
        text: spanText(r),
      }));

  /**
   * Gives the spans this reaction, or none. Text has one reaction, so it takes
   * the text from any other, and joins one of its own kind that it touches.
   */
  function setReaction(spans: Span[], kind: ReactionKind | null) {
    let all = list();
    for (const s of spans) {
      const content = S.views[s.mi]?.content ?? "";
      let { start, end } = s;
      const touches = (r: Span) =>
        !content.slice(Math.min(end, r.end), Math.max(start, r.start)).trim();
      const kept: Reaction[] = [];
      const keep = (part: Span, k: ReactionKind) => {
        const rest = part.start < part.end ? trimmed(part) : null;
        if (rest) kept.push({ ...rest, kind: k });
      };
      for (const r of all) {
        if (r.mi !== s.mi) kept.push(r);
        else if (r.kind === kind && touches(r)) {
          start = Math.min(start, r.start);
          end = Math.max(end, r.end);
        } else if (!overlaps(r, s)) kept.push(r);
        else {
          keep({ mi: r.mi, start: r.start, end: s.start }, r.kind);
          keep({ mi: r.mi, start: s.end, end: r.end }, r.kind);
        }
      }
      if (kind) kept.push({ mi: s.mi, start, end, kind });
      all = kept;
    }
    S.reactions[cur().id] = all;
  }

  return {
    kindOf,
    marks,
    overlaps,
    piecesIn,
    setReaction,
    spanText,
    trimmed,
    views,
    within,
  };
}
