import { ActionDto } from "@alliance/shared/client";
import {
  isActionEvent,
  processActionTimeline,
} from "@alliance/shared/lib/actionEventsPanel";
import { PageVideoAutoplay } from "@alliance/shared/lib/useVideoAutoplay";
import { formatTime } from "@alliance/shared/lib/utils";
import ActionUpdateCard from "@alliance/sharedweb/ui/ActionUpdateCard";
import { Fragment } from "react";
import Timeline from "./system/Timeline";
import TimelineItem from "./system/TimelineItem";

export interface ActionEventsPanelProps {
  action: ActionDto;
}

const ActionEventsPanel = ({ action }: ActionEventsPanelProps) => {
  const { interleaved, highlightedId, highlightedIndex } =
    processActionTimeline(action);

  return interleaved.length > 0 ? (
    <div className="flex flex-col w-full">
      <p className="text-title-small mb-4">Timeline</p>
      <PageVideoAutoplay>
        <Timeline currentIdx={highlightedIndex} ringColor="var(--color-page)">
          {interleaved.map((item) => (
            <Fragment key={item.id}>
              {isActionEvent(item) ? (
                <TimelineItem
                  title={item.title}
                  showCompletedBar={
                    item.newStatus === "member_action" &&
                    action.status !== "member_action"
                  }
                  action={action}
                  description={item.description}
                  highlighted={item.id === highlightedId}
                  time={formatTime(new Date(item.date), { addSuffix: true })}
                  updates={item.updates}
                />
              ) : (
                <ActionUpdateCard key={item.id} update={item} />
              )}
            </Fragment>
          ))}
        </Timeline>
      </PageVideoAutoplay>
    </div>
  ) : null;
};

export default ActionEventsPanel;
