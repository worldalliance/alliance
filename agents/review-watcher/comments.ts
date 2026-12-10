import { type Level, levelLabel } from "./level";
import { type Outcome, Tier } from "./outcome";

const TIER_NAMES: Record<Tier, string> = {
  [Tier.MustFix]: "Must fix",
  [Tier.ShouldFix]: "Should fix",
  [Tier.Nit]: "Nit",
};

function remainingList(remaining: Outcome["remaining"]): string {
  if (remaining.length === 0) return "";
  const items = remaining.map(
    ({ tier, description }) => `- **${TIER_NAMES[tier]}:** ${description}`,
  );
  return `\n\n### Still open\n\n${items.join("\n")}`;
}

export function readyComment(summary: string): string {
  return `## Review finished: ready for review\n\n${summary}`;
}

export function reviewSummary(outcome: Outcome): string {
  return `${outcome.summary}${remainingList(outcome.remaining)}`;
}

export function mustFixRemainsComment(outcome: Outcome, next: Level): string {
  return `## Review finished: must-fix problems remain\n\nThis PR stays a draft. Fix these, or add the \`${levelLabel(next)}\` label for a deeper review.\n\n${reviewSummary(outcome)}`;
}

export function questionsComment(questions: string): string {
  return `## The review has questions\n\nReply in a comment on this PR and the review carries on. "I don't care" leaves a choice to the reviewer.\n\n${questions}`;
}

export function stoppedComment(reason: string): string {
  return `## Review stopped\n\nThis PR keeps its current draft state.\n\n${reason}\n\nTo try again, add a review label.`;
}
