import { useMemo } from "react";
import { useActionsQuery } from "./actionsListPage";
import { withAwayStatus } from "./actionUtils";
import { failedToLoad } from "./failedToLoad";
import { useHomePageActions } from "./homePage";
import { HOME_UPDATES_LIMIT, useRecentActionUpdates } from "./useActionUpdates";
import { useUnreadGeneralUpdates } from "./useGeneralUpdates";
import useHomeFeed, { HOME_FEED } from "./useHomeFeed";
import { useTaskForm } from "./useTaskForm";

type Loading = Parameters<typeof failedToLoad>[0];

const settled = (query: Loading) =>
  query.data !== undefined || failedToLoad(query);

/**
 * Whether everything the member's tasks page shows as it opens has loaded or
 * failed to, for a copy of the page to say it has drawn. With no task to do,
 * the page opens on its first follow-up form.
 */
export function useTasksHomeLoaded(): boolean {
  const actions = useActionsQuery();
  const generalUpdates = useUnreadGeneralUpdates();
  const updates = useRecentActionUpdates(HOME_UPDATES_LIMIT);
  const feed = useHomeFeed(HOME_FEED);
  const tasks = useMemo(
    () => actions.data?.map(withAwayStatus) ?? null,
    [actions.data],
  );
  const { todoActions, activeCompletableFollowUpForms } =
    useHomePageActions(tasks);
  const followUpFormId =
    todoActions.length === 0
      ? activeCompletableFollowUpForms[0]?.followUpForm.formId
      : undefined;
  const followUpForm = useTaskForm(followUpFormId);
  return (
    settled(actions) &&
    (!generalUpdates.isPending || generalUpdates.didFail) &&
    settled(updates) &&
    !feed.loading &&
    (followUpFormId === undefined || settled(followUpForm))
  );
}
