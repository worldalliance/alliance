import { isActionShareable } from "@alliance/common/actionShare";
import { showActionPageTaskSection } from "@alliance/shared/lib/actionPageTaskPanel";
import { useCompletedTaskForm } from "@alliance/shared/lib/actionTaskPanelCompleted";
import { hasViewerCompletedAction } from "@alliance/shared/lib/actionUtils";
import { clipboardCopy } from "@alliance/shared/lib/copy";
import { getActiveFollowUpForms } from "@alliance/shared/lib/followUpForm";
import { getNextEvent } from "@alliance/shared/lib/largeActionCard";
import {
  getCompletedShareableTextTemplate,
  getDefaultShareableTextTemplate,
} from "@alliance/shared/lib/shareText";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import { useTaskFormAggregateViews } from "@alliance/shared/lib/useTaskFormAggregateViews";
import AggregateProgressBarBlock from "@alliance/sharedweb/ui/AggregateProgressBarBlock";
import { Link2Icon } from "lucide-react";
import { useEffect, useMemo } from "react";
import {
  Link,
  Outlet,
  href,
  useLocation,
  useOutletContext,
} from "react-router";
import chevronLeft from "../assets/icons8-expand-arrow-96.png";
import { useAuth } from "../lib/AuthContext";
import { useCopyActionShareText } from "../lib/actionShare";
import ActionCompletedBarWithInfo from "../pages/app/ActionCompletedBarWithInfo";
import TaskTimeInfo from "../pages/app/TaskTimeInfo";
import { ActionAbout, ActionHeader } from "./ActionDetails";
import ActionEventsPanel from "./ActionEventsPanel";
import { TaskPanelContext } from "./ActionPageTaskPanel";
import Comments from "./Comments";
import FollowUpFormPanel from "./FollowUpFormPanel";
import ShareButton from "./ShareButton";

const ActionContents = () => {
  const context = useOutletContext<TaskPanelContext>();
  const location = useLocation();

  const action = context.action;

  const isCompleted = hasViewerCompletedAction(action);
  const { user, isAuthenticated } = useAuth();
  const copyActionShareText = useCopyActionShareText();
  const aggregateViews = useTaskFormAggregateViews(
    isAuthenticated ? action.taskFormId : null,
  );
  const loggedInMode = !action.publicOnly;
  const formResponse = useCompletedTaskForm(action, isCompleted);
  const { data: taskForm } = useTaskForm(action.taskFormId, {
    enabled: !isCompleted,
  });
  const shareTemplate = isCompleted
    ? getCompletedShareableTextTemplate({
        schemaSnapshot: formResponse?.schemaSnapshot as
          | Record<string, unknown>
          | undefined,
        currentSchema: taskForm?.schema as Record<string, unknown> | undefined,
      })
    : getDefaultShareableTextTemplate(
        taskForm?.schema as Record<string, unknown> | undefined,
      );

  useEffect(() => {
    if (location.hash === "#description") {
      const el = document.getElementById("description");
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 100);
      }
    }
  }, [location.hash]);

  const activeFollowUpForms = useMemo(() => {
    return getActiveFollowUpForms(action);
    // dont want to show follow up before cohort recomputed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action.followUpForms]);

  const progressViews = useMemo(
    () => aggregateViews.filter((view) => view.kind === "progressbar"),
    [aggregateViews],
  );

  if (!action) {
    return null;
  }

  const nextEvent = getNextEvent(action);
  const inPreview = !!action.viewer?.staffPreview;

  const handleShareAction = () =>
    copyActionShareText({
      actionId: action.id,
      isAuthenticated,
      template: shareTemplate,
      formResponse,
      userName: user?.name,
    });

  return (
    <div className="flex flex-col gap-y-3 flex-2 w-full">
      <ActionHeader
        action={action}
        titleAside={
          isActionShareable(action) && (
            <ShareButton
              onClick={handleShareAction}
              icon={Link2Icon}
              label={clipboardCopy.copyLink}
              copiedLabel={clipboardCopy.copiedToClipboard}
              className="mt-2 text-zinc-500 hover:text-zinc-700"
              iconClassName="w-5 h-5 shrink-0"
              iconOnly
            />
          )
        }
      >
        {loggedInMode ? (
          <p className="text-base md:text-lg">{action.shortDescription}</p>
        ) : (
          <TaskTimeInfo
            action={action}
            nextEvent={nextEvent}
            absoluteDeadline={true}
          />
        )}
      </ActionHeader>
      <div className="flex flex-col gap-y-8 sm:gap-y-12">
        {loggedInMode && <ActionEventsPanel action={action} />}
        {progressViews.length > 0 && (
          <div className="flex flex-col gap-y-4">
            {progressViews.map((view) => (
              <div
                key={view.id}
                className="bg-grey-0 rounded-md p-6 flex flex-col gap-y-2"
              >
                <AggregateProgressBarBlock
                  view={view}
                  titleClassName="font-semibold text-lg text-zinc-900"
                  captionClassName="text-sm text-zinc-600"
                  className="flex flex-col gap-y-2"
                  dark
                />
              </div>
            ))}
          </div>
        )}
        {loggedInMode && action.status === "member_action" && (
          <div className="flex flex-col gap-y-4 md:hidden">
            <ActionCompletedBarWithInfo
              friendActivities={[]}
              action={action}
              textSize="base"
              textColor="zinc-500"
            />
            <Link
              to={href("/feed/:actionId", { actionId: action.id.toString() })}
              className="self-start flex flex-row items-center gap-x-1 border border-zinc-200 hover:bg-zinc-50 px-2 py-1 rounded"
            >
              <p className="font-medium text-sm">See activity</p>
              <img src={chevronLeft} className="w-3 h-3 rotate-270" />
            </Link>
          </div>
        )}
        {showActionPageTaskSection(action) && (
          <div className="flex flex-col">
            {loggedInMode && !inPreview && activeFollowUpForms.length > 0 && (
              <div className="flex flex-col gap-y-4 mb-6">
                <p className="text-title-small">Follow-up</p>
                {activeFollowUpForms.map((fuf) => (
                  <FollowUpFormPanel
                    key={fuf.id}
                    followUpForm={fuf}
                    actionId={action.id}
                    border={true}
                  />
                ))}
              </div>
            )}
            {loggedInMode && <h2 className="text-title-small mb-4">Task</h2>}
            <Outlet context={context} />
          </div>
        )}
        {loggedInMode && (
          <>
            <ActionAbout action={action} />

            {isAuthenticated && (
              <div>
                <p className="text-title-small mb-4">Discussion</p>
                <p className="mb-4">
                  Questions and comments about this action that other members
                  would find helpful.
                </p>
                <Comments
                  objectId={action.id}
                  type={"action"}
                  showForm={!inPreview}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ActionContents;
