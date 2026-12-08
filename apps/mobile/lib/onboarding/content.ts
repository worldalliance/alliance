import { nextMilestone } from "@alliance/shared/lib/copy";
import { MilestoneKind, type Milestone } from "@alliance/shared/lib/milestones";
import type { ImageSourcePropType } from "react-native";

export const GATE_TITLE = "The Alliance";

export const COMMUNITY_HEADLINE =
  "We work together to combat global problems by committing 15 minutes every week.";

export const COMMITMENT_HEADLINE =
  "Since we know how many members will show up, we can plan projects with precision.";

export const COMMITMENT_NOTE = "Tap to explore";

export const SCALE_HEADLINE =
  "The larger we are, the more impact we can have. Every new member is vital to us at this experimental stage.";

export const SCALE_NOTE =
  "Our work is advised by scientists, founders, and other experts for rigor and effectiveness.";

export const PRIORITIES_NOTE =
  "We focus on urgent global crises that could be solved if people worked together consistently.";

export const AGREEMENT_HEADLINE =
  "Join a group of people who can count on each other.";

export const AGREEMENT_NOTE =
  "This agreement is what makes the Alliance work. Once you enter into it, you become a member.";

export const DETAILS_LINK = "View more details";

export type Priority = {
  id: string;
  /** Line breaks are authored, so the four titles stay visually balanced. */
  title: string;
  description: string;
  image: ImageSourcePropType;
};

export const priorities: Priority[] = [
  {
    id: "extreme-poverty",
    title: "Extreme\nPoverty",
    description:
      "Over 800 million people live on less than $3 a day, commonly suffering from malnutrition and dying from preventable diseases.",
    image: require("../../assets/images/onboarding/priority-poverty.jpg"),
  },
  {
    id: "environmental-destruction",
    title: "Environmental\nDestruction",
    description:
      "The overuse of land for development and agriculture, overexploitation of natural resources, climate change, pollution, and invasive species are driving a mass extinction in nature.",
    image: require("../../assets/images/onboarding/priority-environment.jpg"),
  },
  {
    id: "democratic-decline",
    title: "Democratic\nDecline",
    description:
      "More countries are losing democratic qualities than at any time since the 1940s, and measures of global freedom have fallen for 19 straight years.",
    image: require("../../assets/images/onboarding/priority-democracy.jpg"),
  },
  {
    id: "dangerous-technology",
    title: "Dangerous\nTechnologies",
    description:
      "Biotechnology is lowering the barrier to engineering deadly pathogens, and experts warn that artificial intelligence poses a risk of human extinction.",
    image: require("../../assets/images/onboarding/priority-technology.jpg"),
  },
];

/** The reachable half of the track, which is all onboarding shows. */
export const REACHED_MILESTONES: Milestone[] = [
  {
    members: 100,
    label: "Encourage a small business to adopt a sustainability policy",
  },
  { members: 300, label: "Conduct a large-scale citizen science project" },
  {
    members: nextMilestone.members,
    label: nextMilestone.action,
    kind: MilestoneKind.Plan,
  },
];

/**
 * Faces inside the action mockups on the commitment screen. Bundled rather than
 * drawn from the live roll: a mockup that reshuffles on every load stops being
 * the same picture twice. The agreement's own faces are real members, via
 * `useSignupFaces`.
 */
export const MEMBER_FACES: ImageSourcePropType[] = [
  require("../../assets/images/onboarding/avatar-xuijin.webp"),
  require("../../assets/images/onboarding/avatar-christina.webp"),
  require("../../assets/images/onboarding/avatar-nihar.webp"),
  require("../../assets/images/onboarding/avatar-kanishk.webp"),
];

export const MEMBERS_PHOTO = require("../../assets/images/onboarding/members-photo.webp");
