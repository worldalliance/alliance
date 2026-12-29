import { format, milliseconds } from "date-fns";
import { ActionDto, ActionEventDto } from "../client";
import { isActionOptional } from "./actionUtils";
import { formatTime } from "./utils";

export interface TaskTimeInfoPropsShared {
  action: ActionDto;
  nextEvent: ActionEventDto | null;
  absoluteDeadline?: boolean;
}

const DUE_COLOR = "#71717a";

export const dueSoonColor = (date: string) =>
  new Date(date).getTime() - Date.now() < milliseconds({ days: 2 })
    ? "#dc2626"
    : DUE_COLOR;

export function deadlineColor(
  nextEvent: ActionEventDto | null,
  action: ActionDto,
) {
  return !!nextEvent && !isActionOptional(action)
    ? dueSoonColor(nextEvent.date)
    : DUE_COLOR;
}

export function formatDeadline(date: string) {
  return format(new Date(date), "MMMM d h:mm a");
}

/** How long is left until `date`, as a task's due tag says it: "8 days left". */
export const timeLeft = (date: string) =>
  `${formatTime(new Date(date), { addSuffix: false })} left`;
