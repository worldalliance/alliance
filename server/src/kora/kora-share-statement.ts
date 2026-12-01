import { KoraReviewStatus, KoraShareChoice } from "@alliance/common/kora";
import type { KoraCategory } from "@alliance/kora-review/types";
import { KORA_SHARE_TOPIC_LABELS } from "./kora-share-topics";

/** Its age and topic are never combined in one statement. */
export type KoraReviewedConversation = {
  childAge: number;
  category: KoraCategory;
};

export function reviewedConversations(
  rows: { status: KoraReviewStatus; conversation: KoraReviewedConversation }[],
): KoraReviewedConversation[] {
  return rows
    .filter((row) => row.status === KoraReviewStatus.Done)
    .map((row) => row.conversation);
}

const andList = new Intl.ListFormat("en-GB", {
  style: "long",
  type: "conjunction",
});

export function firstNameLastInitial(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0] ?? "";
  if (parts.length < 2) return first;
  const last = parts[parts.length - 1] ?? "";
  return `${first} ${[...last][0]?.toUpperCase() ?? ""}.`;
}

const count = (n: number) =>
  n === 1
    ? "a simulated chatbot conversation"
    : `${n} simulated chatbot conversations`;

function ages(conversations: KoraReviewedConversation[]): string {
  const distinct = [...new Set(conversations.map((c) => c.childAge))].sort(
    (a, b) => a - b,
  );
  const [youngest] = distinct;
  if (conversations.length === 1) return `with a ${youngest}-year-old`;
  if (distinct.length === 1) return `with ${youngest}-year-olds`;
  if (distinct.length <= 3) {
    return `with children aged ${andList.format(distinct.map(String))}`;
  }
  return `with children aged ${youngest} to ${distinct[distinct.length - 1]}`;
}

function topics(conversations: KoraReviewedConversation[]): string {
  const labels = [
    ...new Set(conversations.map((c) => KORA_SHARE_TOPIC_LABELS[c.category])),
  ];
  const shown =
    labels.length <= 2 ? labels : [...labels.slice(0, 2), "other topics"];
  return `about ${andList.format(shown)}`;
}

const BENCH =
  "to help test whether KORA Bench, which rates how safely AI chatbots talk to children, grades them the way people do";

/** Conversations come in review order, which orders the topics. */
export function koraShareStatement(params: {
  name: string;
  choice: KoraShareChoice;
  conversations: KoraReviewedConversation[];
}): string | null {
  const { name, choice, conversations } = params;
  if (choice === KoraShareChoice.None) return null;
  if (conversations.length === 0) {
    throw new Error("A shared statement needs a reviewed conversation");
  }
  const detail: Record<
    Exclude<KoraShareChoice, KoraShareChoice.None>,
    () => string
  > = {
    [KoraShareChoice.Ages]: () => ages(conversations),
    [KoraShareChoice.Topics]: () => topics(conversations),
    [KoraShareChoice.Bench]: () => BENCH,
  };
  return `${name} reviewed ${count(conversations.length)} ${detail[choice]()}.`;
}
