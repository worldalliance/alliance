import { ContractEventType } from "src/user/entities/contract-event.entity";
import {
  PublicFormResponseDefault,
  ReferralSource,
  User,
} from "src/user/entities/user.entity";
import { env } from "../config/env";

export const testUser = new User({
  id: -1,
  name: "Test User",
  email: "test@example.com",
  phoneNumber: env("NOTIF_TEST_PHONE_NUMBER") ?? null,
  phoneNumberVerifiedAt: null,
  phoneConfirmationRequired: false,
  emailVerified: false,
  devices: [],
  contractEvents: [
    {
      id: -1,
      type: ContractEventType.SIGNED,
      date: new Date(0),
      updatedAt: new Date(),
      automatic: false,
      autoSuspendKey: null,
      signedName: null,
      viaTaskForm: false,
      contractId: null,
      deletedAt: null,
      user: { id: -1 } as User,
    },
  ],
  shareInfoPublicly: false,
  inAppByDefault: true,
  pushByDefault: false,
  textByDefault: true,
  emailByDefault: false,
  legacyForumDigestPreference: null,
  legacyEmailNotifsForActions: null,
  legacyTextNotifsForActions: null,
  legacyPushNotifsForActions: null,
  legacySocialNotifsPreference: null,
  legacyTurnedOffAllNotifs: null,
  legacyPushesForLikes: null,
  legacyPushesForComments: null,
  legacyPushesForFriendRequests: null,
  legacyPushesForMessages: null,
  legacyPushesForActionUpdates: null,
  legacyPushesForNewGroupMembers: null,
  legacyTextsForNewGroupMembers: null,
  legacyRemindAboutUncompletedGroupMembers: null,
  legacyReceiveReplyNotifications: null,
  switchedDomainAt: null,
  contractReminderSentAt: null,
  password: "",
  admin: false,
  isTestUser: false,
  staff: false,
  staffTitle: null,
  staffLink: null,
  staffDisplayOrder: 0,
  ambassador: false,
  leaderOfIds: [],
  profilePicture: null,
  profileDescription: null,
  customCityString: null,
  activities: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  formDataPreference: PublicFormResponseDefault.Public,
  sentFriendRequests: [],
  receivedFriendRequests: [],
  notifications: [],
  referredBy: null,
  referredById: null,
  referredByInvite: null,
  referredByCampaignId: null,
  inviteAssignmentKind: null,
  inviteAssignmentCommunityId: null,
  inviteCommunityId: null,
  referredUsers: [],
  shareEmailWithCommunityLead: true,
  undergoingGroupAssignment: false,
  sharePhoneNumberWithCommunityLead: true,
  referralCode: "",
  referralSource: ReferralSource.ReferralLink,
  hashPassword: function (): Promise<void> {
    throw new Error("Function not implemented.");
  },
  generateReferralCode: function (): Promise<void> {
    throw new Error("Function not implemented.");
  },
  checkPassword: function (): Promise<boolean> {
    throw new Error("Function not implemented.");
  },
  over18: false,
  awayRanges: [],
  anonymous: false,
  actionEventNotifs: [],
  welcomeMail: null,
  tags: [],
  communities: [],
  leaderOf: [],
  invitedCommunities: [],
  participants: [],
  phoneNumberUnsubscribed: false,
  clusterId: null,
  preferredReminderTime: null,
  timeZone: null,
  sessionGeneration: 0,
  deletedAt: null,
} satisfies Omit<
  User,
  | "friends"
  | "hasActiveContract"
  | "isCommunityLeader"
  | "_hasActiveContractAt"
  | "hasActiveContractAt"
  | "_hasActiveContractInFullRange"
  | "hasActiveContractInFullRange"
  | "_isAwayAtAnyPointInRange"
  | "isAwayAtAnyPointInRange"
  | "_leaderOfIdSet"
  | "leaderOfIdSet"
>);
