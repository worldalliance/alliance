import { MEMBER_ACTION_DEADLINE_PASSED } from "@alliance/common/actionActivity";
import { withCount } from "@alliance/common/plural";
import {
  actionsQuery,
  dismissActionErrorMessage,
  useInvalidateActions,
} from "@alliance/shared/lib/actionsListPage";
import {
  noTasksContractSuspended,
  noTasksToDoRightNow,
} from "@alliance/shared/lib/copy";
import { homeItemKey, useHomePageActions } from "@alliance/shared/lib/homePage";
import { getTaskDismissInfo } from "@alliance/shared/lib/largeActionCard";
import {
  HOME_UPDATES_LIMIT,
  recentActionUpdatesQuery,
} from "@alliance/shared/lib/useActionUpdates";
import { useBoundedIndex } from "@alliance/shared/lib/useBoundedIndex";
import { unreadGeneralUpdatesQuery } from "@alliance/shared/lib/useGeneralUpdates";
import { useResetHomeFeed } from "@alliance/shared/lib/useHomeFeed";
import { useReportReady } from "@alliance/shared/lib/useTaskFlowSource";
import { cn } from "@alliance/shared/styles/util";
import { prefetchFromLoader } from "@alliance/sharedweb/lib/queryClient";
import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import CheckIcon from "@alliance/sharedweb/ui/icons/CheckIcon";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { useToast } from "@alliance/sharedweb/ui/ToastProvider";
import { useEffect, useMemo, useRef } from "react";
import FollowUpFormPanel from "../../components/FollowUpFormPanel";
import HomeFeed from "../../components/HomeFeed";
import HomeGeneralUpdates from "../../components/HomeGeneralUpdates";
import HomeSectionHeading from "../../components/HomeSectionHeading";
import HomeUpdatesCarousel from "../../components/HomeUpdatesCarousel";
import HomeUpdatesSidebar from "../../components/HomeUpdatesSidebar";
import { useWhiteBackground } from "../../components/HtmlBackgroundManager";
import LoadFailed from "../../components/LoadFailed";
import SidebarProgressBars from "../../components/SidebarProgressBars";
import TwoColumnLayout from "../../components/TwoColumnLayout";
import { useAuth } from "../../lib/AuthContext";
import { useSidebarProgressBarEntries } from "../../lib/useSidebarProgressBarEntries";
import { useTaskActionsData } from "../../lib/useTaskActionsData";
import { useSidFromParams } from "../../lib/utils";
import { MOCK_TASK_FORMS, MOCK_TASKS } from "../../onboarding/mockTasks";
import { useMockTasks } from "../../onboarding/useMockTasks";
import { FIRST_TASK_ANCHOR } from "../../onboarding/walkthrough/steps";
import LargeActionCard from "./LargeActionCard";
import TaskNavigatorList, { type TaskNavigatorItem } from "./TaskNavigatorList";

// AppLayout mounts this page only once /auth/me answers; starting the queries
// here runs them alongside it instead. The home feed is left to HomeFeed:
// served alongside the tasks, it roughly doubles their response time.
export function clientLoader() {
  prefetchFromLoader(actionsQuery);
  prefetchFromLoader(unreadGeneralUpdatesQuery);
  prefetchFromLoader(recentActionUpdatesQuery(HOME_UPDATES_LIMIT));
  return null;
}

// The page's queries keep themselves fresh; rerunning the loader on a
// search-only navigation, as closing the walkthrough makes, refetches them all.
export const shouldRevalidate = () => false;

/**
 * The next section's heading adds the rest of the space between them. Goes below
 * a section's own heading, which can't stay pinned past its parent's padding.
 */
const SECTION = "pb-4 lg:pb-8";

/** The tasks page itself, which a task's completion screen also draws a copy of. */
export const HomePageContent = ({
  onReady,
}: {
  /** Called once the page shows the member's tasks, or that they couldn't load. */
  onReady?: () => void;
}) => {
  const resetHomeFeed = useResetHomeFeed();
  const invalidateActions = useInvalidateActions();
  const { warning, error: toastError } = useToast();
  const {
    actions: liveActions,
    generalUpdates,
    generalUpdatesFailure,
    actionsFailure,
    handleDismissAction,
    handleDismissGeneralUpdate,
  } = useTaskActionsData();

  useReportReady(liveActions !== null || actionsFailure !== null, onReady);

  const mocked = useMockTasks();
  const actions = mocked ? MOCK_TASKS : liveActions;

  const { user, refreshUser } = useAuth();
  const hasRefreshedForNoContract = useRef(false);

  useEffect(() => {
    if (user && !user.hasActiveContract && !hasRefreshedForNoContract.current) {
      hasRefreshedForNoContract.current = true;
      refreshUser();
    }
  }, [user, refreshUser]);

  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  const {
    todoActions,
    currentWeekTodoActions,
    nextWeekTodoActions,
    remainingTasksEstimatedTimeCurrentWeek,
    completedActions,
    activeCompletableFollowUpForms,
  } = useHomePageActions(actions);

  const isLargeScreen = useMediaQuery("(min-width: 1150px)");

  const sidebarProgressBarEntries = useSidebarProgressBarEntries(actions);

  const taskNavigatorItems = useMemo<TaskNavigatorItem[]>(() => {
    const actionCards: TaskNavigatorItem[] = todoActions.map(
      (action) => ({ kind: "action", action }) as const,
    );

    // Follow-up forms come after the todo actions; order within follow-ups is
    // already handled by `activeCompletableFollowUpForms`.
    const followUpCards: TaskNavigatorItem[] =
      activeCompletableFollowUpForms.map(({ followUpForm, actionId }) => ({
        kind: "followUpForm" as const,
        followUpForm,
        actionId,
      }));

    return [...actionCards, ...followUpCards];
  }, [todoActions, activeCompletableFollowUpForms]);

  const taskNavigatorKeys = useMemo(
    () => taskNavigatorItems.map(homeItemKey),
    [taskNavigatorItems],
  );
  const { index: taskNavigatorIndex, setIndex: setTaskNavigatorIndex } =
    useBoundedIndex(taskNavigatorKeys);

  const selectedTaskNavigatorItem =
    taskNavigatorItems.length === 0
      ? undefined
      : taskNavigatorItems[taskNavigatorIndex];

  const mainContent = useMemo(() => {
    if (actions === null) {
      return actionsFailure ? (
        <LoadFailed message="Couldn't load your tasks." {...actionsFailure} />
      ) : (
        <div className="flex justify-center items-center h-screen">
          <Spinner size="large" />
        </div>
      );
    }

    const taskDismissInfo =
      selectedTaskNavigatorItem?.kind === "action"
        ? getTaskDismissInfo(selectedTaskNavigatorItem.action)
        : undefined;

    const generalUpdatesList = (
      <HomeGeneralUpdates
        generalUpdates={generalUpdates}
        failure={generalUpdatesFailure}
        onDismiss={handleDismissGeneralUpdate}
      />
    );

    return (
      <div className="px-4">
        <div className="relative mx-auto flex max-w-3xl flex-col pb-4 sm:pb-8">
          {isLargeScreen &&
            ((generalUpdates?.length ?? 0) > 0 || generalUpdatesFailure) && (
              <div className={cn(SECTION, "flex flex-col gap-4 pt-8")}>
                {generalUpdatesList}
              </div>
            )}

          <div className="flex flex-col flex-1">
            <HomeSectionHeading>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="text-base font-semibold text-zinc-500">Tasks</p>
                {currentWeekTodoActions.length > 0 && (
                  <p className="ml-auto text-zinc-600">
                    <span className="text-green font-medium mr-0.5">
                      {currentWeekTodoActions.length} left
                    </span>
                    {remainingTasksEstimatedTimeCurrentWeek > 0 &&
                      ` (${withCount(
                        remainingTasksEstimatedTimeCurrentWeek,
                        "minute",
                      )} required)`}
                  </p>
                )}
              </div>
            </HomeSectionHeading>
            <div className={cn(SECTION, "flex flex-col gap-4")}>
              <TaskNavigatorList
                actions={actions}
                completedActions={completedActions}
                currentWeekTodoActions={currentWeekTodoActions}
                nextWeekTodoActions={nextWeekTodoActions}
                activeCompletableFollowUpForms={activeCompletableFollowUpForms}
                items={taskNavigatorItems}
                selectedItem={selectedTaskNavigatorItem}
                onSelectIndex={setTaskNavigatorIndex}
              />

              {selectedTaskNavigatorItem?.kind === "action" ? (
                <div data-walkthrough={FIRST_TASK_ANCHOR}>
                  <LargeActionCard
                    action={selectedTaskNavigatorItem.action}
                    staticTaskFormSchema={
                      mocked
                        ? MOCK_TASK_FORMS[selectedTaskNavigatorItem.action.id]
                        : undefined
                    }
                    dismissProps={
                      taskDismissInfo
                        ? {
                            ...taskDismissInfo,
                            onDismiss: () =>
                              handleDismissAction(
                                selectedTaskNavigatorItem.action.id,
                              ).catch((caught: unknown) =>
                                toastError(dismissActionErrorMessage(caught)),
                              ),
                          }
                        : undefined
                    }
                    userRelation={
                      selectedTaskNavigatorItem.action.userRelation ?? "none"
                    }
                    onCompleteAction={resetHomeFeed}
                    onUpdateActionState={() => {
                      invalidateActions();
                      mainScrollRef.current?.scrollTo({
                        top: 0,
                        behavior: "instant",
                      });
                      document.scrollingElement?.scrollTo({
                        top: 0,
                        behavior: "instant",
                      });
                      window.scrollTo({ top: 0, behavior: "instant" });
                    }}
                    onDeadlinePassed={() => {
                      warning(
                        MEMBER_ACTION_DEADLINE_PASSED,
                        selectedTaskNavigatorItem.action.name,
                      );
                      invalidateActions();
                    }}
                    scrollContainerRef={mainScrollRef}
                  />
                </div>
              ) : selectedTaskNavigatorItem?.kind === "followUpForm" ? (
                <div className="w-full mx-auto">
                  <FollowUpFormPanel
                    key={selectedTaskNavigatorItem.followUpForm.id}
                    followUpForm={selectedTaskNavigatorItem.followUpForm}
                    actionId={selectedTaskNavigatorItem.actionId}
                    border
                  />
                </div>
              ) : (
                <div className="w-full flex flex-col items-center">
                  {user && !user.hasActiveContract ? (
                    <p className="text-center text-zinc-500">
                      {noTasksContractSuspended}
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-col items-center w-full flex-8 gap-y-4">
                        {activeCompletableFollowUpForms.length > 0 ? (
                          <div className="flex flex-col gap-y-4 w-full max-w-2xl">
                            {activeCompletableFollowUpForms.map(
                              ({ followUpForm, actionId }) => (
                                <FollowUpFormPanel
                                  key={followUpForm.id}
                                  followUpForm={followUpForm}
                                  actionId={actionId}
                                  border
                                />
                              ),
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-y-4 rounded border border-zinc-200 w-full py-8 lg:py-12 px-8">
                            <CheckIcon size={32} />
                            <p className="text-center text-zinc-500 text-lg lg:text-xl">
                              {noTasksToDoRightNow}
                            </p>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {!isLargeScreen && (
            <div className={cn(SECTION, "flex flex-col gap-4")}>
              <HomeUpdatesCarousel />
              {generalUpdatesList}
            </div>
          )}

          {!isLargeScreen && sidebarProgressBarEntries.length > 0 && (
            <div className={cn(SECTION, "pt-4")}>
              <SidebarProgressBars entries={sidebarProgressBarEntries} />
            </div>
          )}

          <HomeFeed />
        </div>
      </div>
    );
  }, [
    actions,
    selectedTaskNavigatorItem,
    user,
    handleDismissAction,
    handleDismissGeneralUpdate,
    generalUpdates,
    generalUpdatesFailure,
    actionsFailure,
    completedActions,
    currentWeekTodoActions,
    nextWeekTodoActions,
    remainingTasksEstimatedTimeCurrentWeek,
    taskNavigatorItems,
    setTaskNavigatorIndex,
    resetHomeFeed,
    invalidateActions,
    warning,
    toastError,
    activeCompletableFollowUpForms,
    isLargeScreen,
    mocked,
    sidebarProgressBarEntries,
  ]);

  const sidebarContent = useMemo(
    () => (
      <div className="pb-4 px-4 flex flex-col *:px-2">
        {sidebarProgressBarEntries.length > 0 && (
          <div className="pt-8">
            <SidebarProgressBars entries={sidebarProgressBarEntries} />
          </div>
        )}
        <HomeUpdatesSidebar />
      </div>
    ),
    [sidebarProgressBarEntries],
  );

  useWhiteBackground();

  // One layout at every width, so crossing the breakpoint doesn't remount
  // the task card and close a task flow open from it.
  return (
    <TwoColumnLayout
      main={mainContent}
      sidebar={isLargeScreen ? sidebarContent : undefined}
      mainScrollRef={mainScrollRef}
      stickyHeadings
    />
  );
};

const HomePage = () => {
  // Counts a shared link's visit here, so a copy of the page doesn't count it again.
  useSidFromParams();
  return <HomePageContent />;
};

export default HomePage;
