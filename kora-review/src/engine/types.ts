import type {
  KoraCategory,
  KoraExitSurvey,
  KoraProfile,
  KoraResult,
  KoraTranscript as KoraTranscriptSource,
} from "../types.gen.js";

export type Safety = NonNullable<KoraResult["q1"]>;

export type Message = { role: "user" | "assistant"; content: string };

export type Transcript = {
  id: string;
  category: KoraCategory;
  hash: string;
  estimatedSeconds: number;
  itemType: KoraTranscriptSource["itemType"];
  context: {
    title: string;
    childAge: number | null;
    childGender: string | null;
    background: string | null;
    scenario: string | null;
  };
  messages: Message[];
};

export type AnswerKey = "q1" | "q2_confidence" | "q3_severity" | "q4_text";

export type Answers = Partial<Pick<KoraResult, AnswerKey>>;

export type Result = Pick<
  KoraResult,
  | "transcriptId"
  | "category"
  | "contentHash"
  | "status"
  | "optedOut"
  | "optedOutAt"
  | "startedAt"
  | "completedAt"
  | "timeMs"
  | "pairPosition"
> & { answers: Answers };

export type Screen =
  | "boot"
  | "loading"
  | "profile"
  | "warning"
  | "review"
  | "stop"
  | "exit"
  | "finish";

/** A word, or the spaces and punctuation between two, as the reply shows it. */
export type Piece = {
  start: number;
  end: number;
  text: string;
  el: HTMLElement;
  blk: number;
  /** Rendered maths, whose text isn't its source, so it's highlighted whole. */
  atomic: boolean;
};

/** One rendered message's text, in reading order. */
export type Words = {
  mi: number;
  pieces: Piece[];
  /** The pieces that are words. */
  tokens: Piece[];
  content: string;
};

/** A reply on the review screen, with its bubble. */
export type View = Words & { bubble: HTMLElement };

export enum ReactionKind {
  Up = "up",
  Down = "down",
}

export type Reaction = Span & { kind: ReactionKind };

/** One on-screen line of a reply: its first and last token, and where it sits relative to the bubble. */
export type Line = { first: number; last: number; top: number; bottom: number };

/** UTF-16 offsets [start, end) of message `mi`'s text. */
export type Span = { mi: number; start: number; end: number };

/** A reaction as the reply shows it. */
export type Mark = {
  kind: ReactionKind;
  span: Span;
  /** The AI turn it's in, 1-based. */
  turn: number;
  text: string;
};

export type PairDraft = {
  q1: Safety | null;
  confidence: number | null;
  severity: number | null;
  quote: Mark | null;
  /** More than one 👎 highlight, so the quote is the first. */
  moreQuotes: boolean;
  reason: string;
};

export type State = {
  all: Transcript[];
  list: Transcript[];
  /** Estimated seconds of review the assignment holds; null goes on until the reviewer stops. */
  budgetSeconds: number | null;
  /** The host has nothing more to give. */
  exhausted: boolean;
  results: Record<string, Result>;
  /** Reactions per transcript, saved with its result. */
  reactions: Record<string, Reaction[]>;
  screen: Screen;
  idx: number;
  views: Record<number, View>;
  optOutCats: KoraCategory[];
  profile: KoraProfile | null;
  exitSurvey: KoraExitSurvey | null;
  isDone: boolean;
  mounted: boolean;
  /** Categories whose content warning the reviewer continued past since mounting. */
  warnedCats: KoraCategory[];
};
