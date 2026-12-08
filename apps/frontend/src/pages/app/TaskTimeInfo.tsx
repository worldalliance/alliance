import { withCount } from "@alliance/common/plural";
import {
  deadlineColor,
  formatDeadline,
  TaskTimeInfoPropsShared,
} from "@alliance/shared/lib/taskTimeInfo";
import { formatTime } from "@alliance/shared/lib/utils";
import { CalendarCheck, Clock } from "lucide-react";

export function TaskDue({
  date,
  color,
  absolute,
}: {
  date: string;
  color: string;
  absolute: boolean;
}) {
  const left = `${formatTime(new Date(date), { addSuffix: false })} left`;
  return (
    <div className="flex flex-row items-center gap-x-1 text-sm group bg-zinc-100 rounded px-2 py-0.5">
      <CalendarCheck className="h-3 w-3" color={color} aria-label="Deadline" />
      {absolute ? (
        <p className="text-zinc-500">
          {formatDeadline(date)} ({left})
        </p>
      ) : (
        <p style={{ color }}>{left}</p>
      )}
    </div>
  );
}

const TaskTimeInfo = ({
  action,
  nextEvent,
  absoluteDeadline = false,
}: TaskTimeInfoPropsShared) => {
  const color = deadlineColor(nextEvent, action);

  return (
    <div className="flex flex-row flex-wrap gap-x-1">
      {!!action.timeEstimate && (
        <div className="flex flex-row items-center gap-x-1 text-sm bg-green rounded px-2 py-0.5">
          <Clock className="h-3 w-3 text-white" aria-label="Clock" />
          <p className="text-white">
            {withCount(action.timeEstimate, "minute")}
          </p>
        </div>
      )}
      {!!nextEvent && (
        <TaskDue
          date={nextEvent.date}
          color={color}
          absolute={absoluteDeadline}
        />
      )}
    </div>
  );
};

export default TaskTimeInfo;
