import {
  defaultAnnouncementEmailContents,
  defaultAnnouncementEmailSubject,
  defaultAnnouncementPushMessage,
  defaultAnnouncementTextMessage,
  defaultEmailContents,
  defaultEmailSubject,
  defaultGroupLeadsEmailContents,
  defaultGroupLeadsEmailSubject,
  defaultGroupLeadsPushMessage,
  defaultGroupLeadsTextMessage,
  defaultMissedDeadlineEmailContents,
  defaultMissedDeadlineEmailSubject,
  defaultMissedDeadlineTextMessage,
  defaultPushMessage,
  defaultTextMessage,
} from "@alliance/common/reminderPresetCopy";
import { CreateReminderGroupDto } from "@alliance/shared/client";
import { secondsInDay, secondsInHour } from "date-fns/constants";

export const presetNames = [
  "Announcement",
  "Catch-up late joiners",
  "Two day range",
  "One day range",
  "Three hour",
  "Missed deadline",
  "Group leads 3 days",
  "Group leads 2 days",
] as const;

export type ReminderPresetName = (typeof presetNames)[number];

/**
 * `anchorToDependencyDeadline` is a UI-only marker: the reminders tab resolves
 * it to a concrete `timingAnchorEventId` (the next upcoming dependency
 * deadline event) before the preset reaches the form/API.
 */
export type ReminderPreset = Omit<CreateReminderGroupDto, "suiteId"> & {
  anchorToDependencyDeadline?: boolean;
};

export const reminderPresets: Record<ReminderPresetName, ReminderPreset> = {
  Announcement: {
    timingMode: "event_launch",
    cohortType: "all_uncompleted",
    textMessage: defaultAnnouncementTextMessage,
    name: "Member action announcement",
    emailMessage: defaultAnnouncementEmailContents,
    emailSubject: defaultAnnouncementEmailSubject,
    pushMessage: defaultAnnouncementPushMessage,
    useSuiteTaskCount: true,
    excludeOptionalActions: false,
    excludePreviouslyNotified: false,
  },
  "Catch-up late joiners": {
    timingMode: "from_deadline",
    sendAtSecondsFromDeadline: 0,
    anchorToDependencyDeadline: true,
    cohortType: "all_uncompleted",
    textMessage: defaultAnnouncementTextMessage,
    name: "Catch-up announcement for late cohort joiners",
    emailMessage: defaultAnnouncementEmailContents,
    emailSubject: defaultAnnouncementEmailSubject,
    pushMessage: defaultAnnouncementPushMessage,
    useSuiteTaskCount: true,
    excludeOptionalActions: false,
    excludePreviouslyNotified: true,
  },
  "Two day range": {
    timingMode: "within_relative_range",
    relative_range_start_seconds_from_deadline: 48 * secondsInHour,
    relative_range_end_seconds_from_deadline: 24 * secondsInHour,
    cohortType: "all_uncompleted",
    textMessage: defaultTextMessage,
    emailSubject: defaultEmailSubject,
    emailMessage: defaultEmailContents,
    name: "24-48h reminder",
    pushMessage: defaultPushMessage,
    useSuiteTaskCount: true,
    excludeOptionalActions: false,
    excludePreviouslyNotified: false,
  },
  "One day range": {
    timingMode: "within_relative_range",
    relative_range_start_seconds_from_deadline: 24 * secondsInHour,
    relative_range_end_seconds_from_deadline: 6 * secondsInHour,
    cohortType: "all_uncompleted",
    textMessage: defaultTextMessage,
    emailSubject: defaultEmailSubject,
    emailMessage: defaultEmailContents,
    name: "6-24h reminder",
    pushMessage: defaultPushMessage,
    useSuiteTaskCount: true,
    excludeOptionalActions: false,
    excludePreviouslyNotified: false,
  },
  "Three hour": {
    timingMode: "from_deadline",
    sendAtSecondsFromDeadline: 3 * secondsInHour,
    cohortType: "all_uncompleted",
    textMessage: defaultTextMessage,
    emailSubject: defaultEmailSubject,
    emailMessage: defaultEmailContents,
    name: "3 hour reminder",
    pushMessage: defaultPushMessage,
    useSuiteTaskCount: true,
    excludeOptionalActions: false,
    excludePreviouslyNotified: false,
  },
  "Missed deadline": {
    timingMode: "from_deadline",
    sendAtSecondsFromDeadline: 0,
    cohortType: "all_uncompleted",
    textMessage: defaultMissedDeadlineTextMessage,
    emailMessage: defaultMissedDeadlineEmailContents,
    emailSubject: defaultMissedDeadlineEmailSubject,
    name: "Missed deadline message",
    pushMessage: defaultMissedDeadlineTextMessage,
    useSuiteTaskCount: true,
    excludeOptionalActions: true,
    excludePreviouslyNotified: false,
  },
  "Group leads 3 days": {
    timingMode: "within_relative_range",
    relative_range_start_seconds_from_deadline: 3 * secondsInDay,
    relative_range_end_seconds_from_deadline: 2 * secondsInDay,
    cohortType: "group_leads_with_uncompleted",
    textMessage: defaultGroupLeadsTextMessage,
    emailSubject: defaultGroupLeadsEmailSubject,
    emailMessage: defaultGroupLeadsEmailContents,
    name: "Group leads 3 days reminder",
    pushMessage: defaultGroupLeadsPushMessage,
    useSuiteTaskCount: true,
    excludeOptionalActions: true,
    excludePreviouslyNotified: false,
  },
  "Group leads 2 days": {
    timingMode: "within_relative_range",
    relative_range_start_seconds_from_deadline: 2 * secondsInDay,
    relative_range_end_seconds_from_deadline: secondsInDay,
    cohortType: "group_leads_with_uncompleted",
    textMessage: defaultGroupLeadsTextMessage,
    emailSubject: defaultGroupLeadsEmailSubject,
    emailMessage: defaultGroupLeadsEmailContents,
    name: "Group leads 2 days reminder",
    pushMessage: defaultGroupLeadsPushMessage,
    useSuiteTaskCount: true,
    excludeOptionalActions: true,
    excludePreviouslyNotified: false,
  },
};

const defaultDeadlinePresets: ReminderPresetName[] = [
  "Two day range",
  "One day range",
  "Three hour",
  "Missed deadline",
  "Group leads 3 days",
  "Group leads 2 days",
];

export const defaultReminderPresetNames = (
  hasDeadline: boolean,
): ReminderPresetName[] => [
  "Announcement",
  ...(hasDeadline ? defaultDeadlinePresets : []),
];

export const defaultReminderBodies = (params: {
  suiteId: number;
  hasDeadline: boolean;
}): CreateReminderGroupDto[] =>
  defaultReminderPresetNames(params.hasDeadline).map((preset) => ({
    suiteId: params.suiteId,
    ...reminderPresets[preset],
  }));
