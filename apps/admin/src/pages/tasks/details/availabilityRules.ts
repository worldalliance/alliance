import type { ActionEventDto } from "@alliance/shared/client";

/** The events making always-on removes: every one after the Members taking action event. */
export function eventsAfterLaunch<
  T extends Pick<ActionEventDto, "newStatus" | "date">,
>(events: readonly T[]): T[] {
  const launch = events.find((event) => event.newStatus === "member_action");
  if (!launch) return [];
  const launchedAt = new Date(launch.date).getTime();
  return events.filter((event) => new Date(event.date).getTime() > launchedAt);
}
