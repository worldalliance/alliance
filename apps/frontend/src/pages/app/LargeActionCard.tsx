import type { FormSchema } from "@alliance/common/forms/form-schema";
import { UserActionRelation } from "@alliance/shared/client";
import { mustSignContractFirst } from "@alliance/shared/lib/actionPageTaskPanel";
import { taskFlow, taskHeaders } from "@alliance/shared/lib/copy";
import {
  getNextEvent,
  LargeActionCardPropsShared,
} from "@alliance/shared/lib/largeActionCard";
import useActivities, {
  ActivityList,
} from "@alliance/shared/lib/useActivities";
import { CardStyle } from "@alliance/shared/styles/card";
import { cn } from "@alliance/shared/styles/util";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import Card from "@alliance/sharedweb/ui/Card";
import { ArrowRight, Eye } from "lucide-react";
import { useCallback, useEffect, useState, type RefObject } from "react";
import { href, Link, useNavigate } from "react-router";
import ActionTaskPanel from "../../components/ActionTaskPanel";
import { CardMenuSlotContext } from "../../components/taskflow/CardMenuSlot";
import FlowButton, {
  FlowButtonKind,
} from "../../components/taskflow/FlowButton";
import { TASK_FLOW_ORIGIN } from "../../components/taskflow/useExpandingPanel";
import { useAuth } from "../../lib/AuthContext";
import ActionCompletedBarWithInfo from "./ActionCompletedBarWithInfo";
import TaskTimeInfo from "./TaskTimeInfo";

export interface LargeActionCardProps extends LargeActionCardPropsShared {
  showDetails?: boolean;
  className?: string;
  onCompleteAction: () => void;
  userRelation: UserActionRelation;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  staticTaskFormSchema?: FormSchema;
  staticTaskInitialPageIndex?: number;
}

enum LargeActionCardState {
  Default = "default",
  Closed = "closed",
}

const LargeActionCard: React.FC<LargeActionCardProps> = ({
  action,
  dismissProps,
  userRelation,
  onUpdateActionState,
  onDeadlinePassed,
  onCompleteAction,
  showDetails = true,
  className = "",
  scrollContainerRef,
  staticTaskFormSchema,
  staticTaskInitialPageIndex,
}: LargeActionCardProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const contractSigned = user?.hasActiveContract ?? false;
  const showSignContractFirst = mustSignContractFirst(action, contractSigned);

  const [menuSlot, setMenuSlot] = useState<HTMLDivElement | null>(null);
  const [state, setState] = useState<LargeActionCardState>(
    LargeActionCardState.Default,
  );

  const { activities: friendActivities } = useActivities({
    list: ActivityList.FriendsForAction,
    objectId: action.id,
    comments: false,
    limit: 8,
  });

  useEffect(() => {
    setState(LargeActionCardState.Default);
  }, [action]);

  const handleUpdateActionState = useCallback(() => {
    setState(LargeActionCardState.Closed);
    setTimeout(() => {
      onUpdateActionState();
    }, 200);
  }, [onUpdateActionState]);

  const handleCompleteAction = useCallback(() => {
    onCompleteAction();
    handleUpdateActionState();
  }, [onCompleteAction, handleUpdateActionState]);

  const goToActionPage = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      navigate(
        href("/actions/:id", { id: action.id.toString() }) + "#description",
      );
    },
    [navigate, action],
  );

  const nextEvent = getNextEvent(action);

  return (
    <>
      <Card
        style={CardStyle.WhiteBorder}
        className={cn(
          "p-4 sm:p-6 transition-all duration-300 w-full relative rounded-md",
          TASK_FLOW_ORIGIN,
          state === LargeActionCardState.Closed && "opacity-0 overflow-hidden",
          state !== LargeActionCardState.Closed && "opacity-100",
          className,
        )}
      >
        {action.viewer?.staffPreview && (
          <Card style={CardStyle.Alert} className="mb-3 border-none rounded-md">
            <p className="font-semibold flex items-center gap-x-2">
              <Eye size={16} aria-hidden />
              {taskHeaders.staffPreview.title}
            </p>
            <p>{taskHeaders.staffPreview.description}</p>
          </Card>
        )}
        {dismissProps && (
          <Card style={CardStyle.Alert} className="mb-3 border-none rounded-md">
            <p className="font-semibold">{dismissProps.header}</p>
            <p className="mb-3">{dismissProps.message}</p>
            <Button
              color={ButtonColor.WhiteBorderless}
              onClick={dismissProps.onDismiss}
              className="w-full"
            >
              Dismiss
            </Button>
          </Card>
        )}
        <div className="p-0 sm:p-2">
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2">
            <p className="text-title text-xl! col-span-2 row-start-2 sm:col-span-1 sm:row-start-1">
              {action.name}
            </p>
            <div className="col-start-1 row-start-1 sm:row-start-2">
              <TaskTimeInfo action={action} nextEvent={nextEvent} />
            </div>
            <div className="col-start-2 row-start-1 flex items-center gap-x-2 sm:row-span-2 sm:self-start">
              <div ref={setMenuSlot} className="empty:hidden" />
              {showDetails && (
                <FlowButton
                  kind={FlowButtonKind.Icon}
                  onClick={goToActionPage}
                  aria-label={taskFlow.taskDetails}
                >
                  <ArrowRight size={20} aria-hidden />
                </FlowButton>
              )}
            </div>
          </div>
          <p className="my-4">{action.shortDescription}</p>
          <ActionCompletedBarWithInfo
            friendActivities={friendActivities}
            action={action}
            textSize="base"
          />
          <div className="mt-6">
            {showSignContractFirst && (
              <div className="mb-4 flex flex-row justify-between items-center gap-x-2 rounded-md border border-zinc-200 bg-zinc-50 p-4">
                <p>{taskHeaders.actionPage.onboardingSignContractFirst}</p>
                <Link
                  to="/tasks"
                  className="text-green flex items-center gap-x-2 shrink-0"
                >
                  Go back
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
            <CardMenuSlotContext.Provider value={menuSlot}>
              <ActionTaskPanel
                key={action.id}
                action={action}
                userRelation={userRelation}
                onCompleteAction={handleCompleteAction}
                onOptOutAction={handleUpdateActionState}
                onDeadlinePassed={onDeadlinePassed}
                scrollContainerRef={scrollContainerRef}
                disabled={showSignContractFirst}
                staticTaskFormSchema={staticTaskFormSchema}
                staticTaskInitialPageIndex={staticTaskInitialPageIndex}
              />
            </CardMenuSlotContext.Provider>
          </div>
        </div>
      </Card>
    </>
  );
};

export default LargeActionCard;
