import { nextMilestone } from "@alliance/shared/lib/copy";
import { MilestoneKind, type Milestone } from "@alliance/shared/lib/milestones";
import { useAllianceMemberCount } from "@alliance/shared/lib/useAllianceMemberCount";
import { priorities } from "../site/content";
import {
  GrowthMilestones,
  MilestoneSize,
} from "../site/graphics/GrowthMilestones";
import { PriorityCard } from "../site/sections/Priorities";
import { riseStyle, StepHeadline, StepNote } from "./chrome";
import { CommitmentMocks } from "./graphics/CommitmentMocks";
import { usePriorityRowFit } from "./usePriorityRowFit";

export const COMMUNITY_HEADLINE =
  "We work together to combat global problems by committing 15 minutes every week.";

export const PRIORITIES_NOTE =
  "We focus on urgent global crises that could be solved if people worked together consistently.";

export const COMMITMENT_HEADLINE =
  "Since we know how many members will show up, we can plan projects with precision.";

export const COMMITMENT_NOTE = "Tap to view next project.";

export const SCALE_HEADLINE =
  "The larger we are, the more impact we can have. Every new member is vital to us at this experimental stage.";

export const SCALE_NOTE =
  "Our work is advised by scientists, founders, and other experts for rigor and effectiveness.";

/** The reachable half of the track, which is all onboarding shows. */
const REACHED_MILESTONES: Milestone[] = [
  {
    members: 30,
    label: "Jointly pitch the media on an underreported topic",
    kind: MilestoneKind.Completed,
  },
  {
    members: 100,
    label: "Encourage a small business to adopt a sustainability policy",
    kind: MilestoneKind.Completed,
  },
  {
    members: 300,
    label: "Conduct a large-scale citizen science project",
    kind: MilestoneKind.Completed,
  },
  {
    members: nextMilestone.members,
    label: nextMilestone.action,
    kind: MilestoneKind.Plan,
  },
];

export function CommunityStep() {
  const row = usePriorityRowFit<HTMLDivElement>();

  return (
    <>
      <StepHeadline>{COMMUNITY_HEADLINE}</StepHeadline>
      <div
        className="flex min-h-0 flex-1 flex-col lg:flex-none"
        style={{ gap: "var(--ob-gap)" }}
      >
        <div
          ref={row}
          className="ob-priorities ob-rise grid min-h-0 flex-1 grid-cols-2 gap-3 lg:h-[27vh] lg:flex-none lg:grid-cols-4"
          style={riseStyle(2)}
        >
          {priorities.map((priority, index) => (
            <PriorityCard
              key={priority.id}
              priority={priority}
              index={index}
              className="h-full min-h-0 rounded-lg"
            />
          ))}
        </div>
        <StepNote>{PRIORITIES_NOTE}</StepNote>
      </div>
    </>
  );
}

export function CommitmentStep() {
  return (
    <>
      <StepHeadline>{COMMITMENT_HEADLINE}</StepHeadline>
      {/* The note captions the deck, so it sits close under the cards. The
          deck takes every spare pixel of height, since a phone's cards are
          sized by it. */}
      <div
        className="flex min-h-0 flex-1 flex-col lg:flex-none"
        style={{ gap: "var(--ob-gap-tight)" }}
      >
        <div
          className="ob-rise flex min-h-0 flex-1 flex-col"
          style={riseStyle(2)}
        >
          <CommitmentMocks />
        </div>
        <StepNote className="ob-drop-landscape lg:hidden">
          {COMMITMENT_NOTE}
        </StepNote>
      </div>
    </>
  );
}

export function ScaleStep() {
  const { data: memberCount } = useAllianceMemberCount();

  return (
    <>
      <StepHeadline>{SCALE_HEADLINE}</StepHeadline>
      <div
        className="mx-auto flex min-h-0 w-full flex-col lg:w-[81%] lg:flex-none"
        style={{ gap: "var(--ob-gap)" }}
      >
        <div className="ob-rise flex min-h-0 flex-col" style={riseStyle(2)}>
          <GrowthMilestones
            near={REACHED_MILESTONES}
            members={memberCount ?? 0}
            size={MilestoneSize.Compact}
          />
        </div>
        <StepNote index={3} className="ob-drop-landscape">
          {SCALE_NOTE}
        </StepNote>
      </div>
    </>
  );
}
