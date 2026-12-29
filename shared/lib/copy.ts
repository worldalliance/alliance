import { FORMULA_SOURCES_CHANGED_REASON } from "@alliance/common/forms/formula-options";
import { forCount, pickForCount } from "@alliance/common/plural";
import type { AutomaticInviteReason } from "./inviteUtils";

export const noTasksToDoRightNow = "No tasks to do right now";
export const noTasksContractSuspended =
  "You will not be assigned tasks while you do not have a signed membership contract.";

export interface TitledCopy {
  title: string;
  description: string;
}

export const taskHeaders = {
  actionPage: {
    completed: "You've completed this task.",
    deadlinePassed: {
      title: "The deadline for member action has passed.",
      description:
        "You do not need to complete this task, but you can still do so below if you would like.",
    },
    externalOnly:
      "This action is intended for external participants. Members cannot complete it.",
    memberActionClosed: "This action no longer requires member participation.",
    notAssigned: "You have not been assigned this task. No action is needed.",
    onboardingSignContractFirst:
      "Please sign the contract before continuing with the onboarding process.",
    optional: {
      title: "This action is optional.",
      description:
        "You are not required to complete the task, but can if you would like.",
    },
    optionalForViewer: {
      title: "This action is optional for you.",
      description:
        "You do not need to complete this task, but you can if you would like.",
    },
    optionalForContractGap: {
      title: "This action is optional for you.",
      description:
        "You haven't been a member for the whole time this task has been open. You do not need to complete it, but you can if you would like.",
    },
    withdrew: "You withdrew from this action.",
  },
  staffPreview: {
    title: "Preview",
    description:
      "This action hasn't gone out to members yet. Nothing you enter here is submitted.",
  },
  formPreview: {
    title: "Preview",
    description: "Nothing you enter here is saved.",
  },
  homePage: {
    away: {
      title: "Away",
      description: {
        currentlyAway:
          "You are currently away, so this task is optional for you. You can either complete it or dismiss it.",
        wasAway:
          "You were away during this task, so it is optional for you. You can either complete it or dismiss it.",
        willBeAway:
          "You will be away before this task is due, so it is optional for you. You can either complete it or dismiss it.",
      },
    },
    deadline: {
      title: "Deadline passed",
      description:
        "You have missed this task's deadline. You can either complete it or dismiss it.",
    },
    optional: {
      title: "This action is optional.",
      description: "You can complete the task as usual or dismiss it.",
    },
    optionalForViewer: {
      title: "Optional for you",
      description: "You can either complete this task or dismiss it.",
    },
    optionalForContractGap: {
      title: "Optional for you",
      description:
        "You weren't a member for the whole time this task was open. You can either complete it or dismiss it.",
    },
  },
} as const;

export const awayRangesDescription =
  "You can schedule a period of time when you won't be able to complete Alliance tasks. This will let us know to plan around your absence.";

export const leaveGroupConfirmation =
  "Are you sure you want to leave this group? You will not be able to rejoin unless you are invited again.";
export const requestGroupAssignmentConfirmation =
  "Are you sure you want to be reassigned to a different group? During this process, you will be removed from your current group. Note that this process may take a few days.";

export const groupSettings = {
  public: {
    name: "Let anyone join this group",
    explanation: "Anyone can join this group without your approval.",
  },
  allowMemberInvites: {
    name: "Let group members invite new members to this group",
    explanation:
      "When group members invite new members to the Alliance, they will be added to this group (capacity permitting).",
  },
  allowStaffAssignments: {
    name: "Let staff assign members to this group",
    explanation:
      "Members may occasionally be assigned to this group by Alliance staff.",
  },
  maxCapacity: {
    name: "Member capacity",
    explanation: "The maximum number of members that can be in this group.",
  },
} as const;

export const onetimeInviteCreation = {
  title: "Invite a new member",
  explanation: [
    "Once you create an invite, you will get a personal invite link to share.",
  ],
  assignToOpenGroup: "Assign them to any open group",
  createNewGroupOption: "Create a new group",
  groupContext:
    "New members usually have a better experience when they know their group lead personally.",
  responsible: {
    buttonText: "Myself",
    leader: {
      title: "Which group should they join?",
      invite: {
        title: "Create an invite",
        explanation: [
          "When the invitee signs up, they will be added to your group automatically.",
        ],
      },
      newGroup: {
        title: "Create a new group",
        createButtonText: "Create group and invite",
      },
    },
  },
  not_responsible: {
    buttonText: "Someone else",
    title: "Create an invite",
    explanations: {
      genericGroup: [
        "A staff member will place them in a group with open space after they sign up.",
      ],
      yourGroup: [
        "If your current group has available space, the invitee will be added to it; otherwise staff will assign them to another open group.",
      ],
      yourGroupNoCapacity: [
        "Your group is full, so they will be assigned elsewhere after they sign up.",
      ],
    },
  },
} as const;

export const onetimeInviteCreationGroup = {
  leader: {
    title: "Invite a new member to the Alliance and your group",
    explanation: [
      "This will create a personalized sign-up page that explains the Alliance.",
      "When the new member signs up, they will automatically be added to your group.",
    ],
  },
  member: {
    title: "Invite a new member to the Alliance and this group",
    explanation: "A group leader will review and approve your request.",
    bullets: [
      "A group lead will first need to approve the request for the invitee.",
      "Once approved, you will receive a personalized sign-up link that you can share with the invitee.",
      "When the invitee signs up, they will automatically be added to your group.",
    ],
  },
} as const;

export const inviteBuckets = {
  actionable: {
    title: "Invites that need approval",
  },
  unverifiableActionable: {
    title: "Invites to be sent",
    description: "These invites are ready to be sent.",
  },
  waitingForResponse: {
    title: "No action needed",
    description: "Other members need to respond to these invites.",
  },
  settled: {
    title: "Past invites",
    description: "These invites have been accepted or rejected.",
  },
} as const;

/**
 * Shown when a multi-use link has no chosen group, keyed by why. A `Record` so
 * a new reason has to be given wording rather than silently rendering nothing.
 */
export const automaticInviteNote = {
  primary:
    "Your primary link fills whichever group you lead. Pick a group to send everyone who uses it to the same place.",
  legacy:
    "This link was made before you could pick a group, so it fills whichever group you lead. Pick one to make it explicit.",
} as const satisfies Record<AutomaticInviteReason, string>;

/** Wording for the destination picker, shared by the web and mobile settings modals. */
export const inviteDestination = {
  heading: "Which group they join",
  ledGroupDetail: "A group you lead",
  reusable: {
    openLabel: "Any open group",
    openDetail: "Fills someone else's group that has room",
    deletedGroup:
      "The group this link pointed at was deleted. Pick another, or people who sign up will wait for manual assignment.",
    retargetIsFutureOnly:
      "Changing this only affects people who sign up from now on.",
  },
  onetime: {
    openDetail: "Someone else's group that has room takes them",
    joinsOnSigning: "They join this group once they sign their contract.",
  },
} as const;

export const deleteInviteConfirmation = {
  message: "Are you sure you want to delete this invite?",
  confirmLabel: "Yes, delete it",
  cancelLabel: "No, keep it",
} as const;

/** Copy for referral QR code (e.g. invites screen). */
export const referralQrCopy = {
  caption: "Share this QR code to invite a friend to the Alliance.",
  linkUnavailable: "Your referral link is not available.",
} as const;

export const clipboardCopy = {
  share: "Share",
  copyLink: "Copy link",
  copiedToClipboard: "Copied to clipboard",
  exportJson: "Export JSON",
  inClipboard: "in clipboard",
} as const;

export const guestReferral = {
  inviteToTryTask: (firstName: string) =>
    `${firstName} invited you to try this task.`,
  defaultReferrerName: "Your friend",
  allianceIntro:
    "The Alliance is a global group of people cooperating to improve the world. Join us to participate in actions like this once a week.",
  locateTaskText:
    "The task is available under the 'Task' section of this page.",
  tryOutTaskButton: "Try it out",
  joinForMoreText: "Join us to take 15-minute actions like this, once a week.",
  createAccountToSubmit: "Create an account to submit",
} as const;

export const membershipAgreementLoadFailed =
  "The membership agreement couldn't be loaded.";

export const signedAgreementLoadFailed =
  "The agreement you signed couldn't be loaded.";

export const suspendContractConfirmation =
  "Are you sure you want to suspend your agreement? You will be removed from your groups.";

export const membershipAgreement = {
  heading: "Agreement",
  suspend: "Suspend agreement",
  updateAvailable: "An updated agreement is available.",
  signFailed: "There was an error signing the agreement. Please try again.",
  signSessionExpired:
    "Your session has expired. Sign in again to sign the agreement.",
  suspendFailed:
    "There was an error suspending the agreement. Please try again.",
  suspendSessionExpired:
    "Your session has expired. Sign in again to suspend your agreement.",
  awayOtherReasonHint:
    "See your agreement above for guidelines on extenuating circumstances.",
} as const;

interface FaqEntry {
  question: string;
  answer: string;
  steps?: readonly string[];
}

export const membershipFaq: {
  heading: string;
  entries: readonly FaqEntry[];
} = {
  heading: "Questions about membership",
  entries: [
    {
      question: "Why is there an agreement?",
      answer:
        "The membership agreement sets clear expectations for all members of the Alliance. It ensures that we can count on your participation, which allows us to plan actions precisely. By signing, you are also making a commitment to your peers to work together consistently.",
    },
    {
      question: "What happens if I don't abide by the agreement?",
      answer:
        "If you miss any assigned non-optional task for 3 weeks in a row, your agreement will be suspended automatically. You can re-sign the agreement to re-join the Alliance.",
    },
    {
      question: "Are there valid reasons to miss an action?",
      answer:
        "Yes. For our planning purposes, we ask that you inform us if you will be unable to complete an action with one of the following methods:",
      steps: [
        "You can withdraw from an action by tapping the three dots at the bottom right of an action, next to the Complete button. You can withdraw if the action is taking you longer than 15 minutes to complete, or if you have a moral objection to the action.",
        "You can schedule an away period on this page if you won't be able to complete actions for a prolonged period, such as during a vacation.",
      ],
    },
    {
      question: "How do I end my membership?",
      answer:
        "You can end your membership at any time by suspending your agreement on this page.",
    },
  ],
};

export const waitingForImageUpload =
  "Waiting for your photo to finish uploading.";

export const profilePhoto = {
  add: "Add photo",
  change: "Change photo",
} as const;

export const cancelImageUpload = "Stop uploading this photo";

export const cancelAllImageUploads = "Stop uploading";

export const withdrawFromAction = "Withdraw from action";

export const withdrawalOptions = "Withdrawal options";

export const imageUploadFailed = "Failed to upload image";

export const draftSaveFailed =
  "Couldn't save your progress to your account, so you won't be able to pick this up on another device. Your answers are still saved on this one.";

export const sourceAnswersLoadFailed =
  "Couldn't load the earlier answers this form uses.";

export const formulaSourcesChangedRefreshed = `${FORMULA_SOURCES_CHANGED_REASON} We've reloaded its options, so check your answers and submit again.`;

export const variableSourceDeleted =
  "This form uses answers from a form or question that has been deleted, so it can't be shown.";

export const noOptionsAvailable = "No options available";

export const photoPickFailed = "Couldn't open your photo library.";

export const unreadablePhotos = (count: number, of: number) =>
  count === of
    ? `Couldn't read ${pickForCount(count, "that photo", "those photos")}. Try picking again.`
    : `Couldn't read ${count} of ${of} photos.`;

/** The task flow's title for a screen whose form gives it no header. */
export const taskFlowFallbackTitle = {
  questions: "Answer the questions below",
  reading: "Read this before you continue",
} as const;

export const taskFlow = {
  begin: "Begin",
  continue: "Continue",
  view: "View task",
  next: "Next",
  back: "Back",
  submit: "Complete",
  done: "Done",
  progress: "Task progress",
  outline: "Task steps",
  stepDone: "done",
  complete: "Task complete!",
  completeUpdate:
    "We'll share a progress update on this project with all members in the coming weeks.",
  closeTask: "Close task",
  taskDetails: "Details",
  progressSaved: "Progress auto-saved",
  inviteFriend: "Invite friends",
  /** Labels the next task's card on the completion screen. */
  nextTask: "Next task",
  requiredTasksLeft: (count: number) =>
    `${count} required ${forCount(count, "task")} left`,
  optionalTasksLeft: (count: number) =>
    `${count} optional ${forCount(count, "task")} left`,
  allTasksCompleted: "All tasks completed",
  exit: "Exit",
  joinAlliance: "Join the Alliance",
} as const;

export const linkHints = {
  opensInNewTab: "opens in new tab",
  opensInBrowser: "Opens in your browser",
} as const;

export const outputFieldPublicToggle = {
  hidePublicly: "Don't show my response to other members",
} as const;

export const shareInfoPubliclyToggle = {
  defaultLabel: "Share information publicly",
  defaultDescription:
    "Allow your name, profile photo, and bio to be listed in a public member directory.",
  fallbackDefault: false,
} as const;

/** Labels and tooltip copy for member role badges.  */
export const roleBadges = {
  staff: {
    label: "Staff",
    tooltip: "Member of the office",
  },
  ambassador: {
    label: "Ambassador",
    tooltip: "Consistently invites new members",
  },
  grouplead: {
    label: "Lead",
    tooltip: "Leads a group of members",
  },
  expert: {
    label: "Expert",
  },
} as const;

export const forgotPassword = {
  prompt: "Forgot password?",
  emailRequired: {
    title: "Enter your email",
    message: 'Enter an email address above, then try "Forgot password?" again.',
  },
  sendError: "Error sending password reset email.",
  sendSuccess: {
    title: "Check your email",
    message: "If an account exists for this email, we've sent a reset link.",
  },
} as const;

export const passwordLink = {
  hint: (params: { verb: string; email: string }) =>
    `We'll send a link to ${params.verb} your password to ${params.email}.`,
  sent: (params: { verb: string; email: string }) =>
    `A link to ${params.verb} your password has been sent to ${params.email}.`,
  failed: "Couldn't send the email. Please try again.",
} as const;

export const disconnectAccount = {
  title: (label: string) => `Disconnect ${label}?`,
  message: (label: string) =>
    `You won't be able to log in with ${label} until you connect it again.`,
  confirm: (label: string) => `Disconnect ${label}`,
  done: (label: string) => `${label} disconnected.`,
  onlyWayIn: (label: string) =>
    `${label} is your only way to log in. Set a password or connect another account before disconnecting it.`,
} as const;

/** Follows the inviter's name, which each app styles itself, when there is one. */
export const agreementEnteredCount = ({
  afterInviter,
  signedCount,
}: {
  afterInviter: boolean;
  signedCount: number;
}) =>
  afterInviter
    ? `and ${Math.max(signedCount - 1, 0).toLocaleString("en-US")} others have entered into the agreement.`
    : `${signedCount.toLocaleString("en-US")} members have entered into the agreement.`;

/**
 * The 1,000-member milestone, named in four places: the onboarding Scale screen
 * on web and mobile, and the milestone tracks on the site and redesign pages.
 * One object so a change to the roadmap does not have to be made four times.
 */
export const nextMilestone = {
  members: 1000,
  action: "Democratically decide where to donate $100,000",
  body: "An expert panel and a thousand members choose the recipients together, launching October 2026. If the process holds up, we can run it on much larger sums.",
};

// Arriving is all that answers a retry, so the name has to separate a thread
// holding nothing from one a filter emptied.
export const commentThreadLanding = ({
  shown,
  total,
}: {
  shown: number;
  total: number;
}) =>
  shown > 0
    ? "Comments"
    : total > 0
      ? "Comments, none match the filter"
      : "Comments, none yet";

/** Shown above an expert's reply, so members know it was written in advance. */
export const autoResponseLabel = "Auto response";
