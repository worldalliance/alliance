import {
  actionAvailabilityRelaunchAdmin,
  actionAvailabilitySetAdmin,
  type ActionAvailability,
} from "@alliance/shared/client";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/** Changes a task's availability or relaunches it, then reloads the task. */
export function useTaskAvailability(taskId: number) {
  const queryClient = useQueryClient();
  const onSuccess = () =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.actionAdmin(taskId),
    });
  const setAvailability = useMutation({
    mutationFn: async (availability: ActionAvailability) =>
      (
        await actionAvailabilitySetAdmin({
          path: { id: taskId },
          body: { availability },
          throwOnError: true,
        })
      ).data,
    onSuccess,
  });
  const relaunch = useMutation({
    mutationFn: async () =>
      (
        await actionAvailabilityRelaunchAdmin({
          path: { id: taskId },
          throwOnError: true,
        })
      ).data,
    onSuccess,
  });
  return { setAvailability, relaunch };
}
