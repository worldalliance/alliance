import { errorMessage, refusalMessage } from "@alliance/common/errorMessage";
import { R, type Result } from "@alliance/common/result";
import {
  queryOptions,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import {
  tasksGetForm,
  tasksGetFormAdmin,
  tasksUpdateFormAdmin,
  type FormDto,
  type UpdateFormDto,
} from "../client";
import { statusError } from "./hey-api";
import { queryKeys } from "./queryKeys";
import { useInvalidateFormsAdmin } from "./useFormsAdmin";

const readForm = async (get: typeof tasksGetForm, formId: number) => {
  const response = await get({ path: { id: formId } });
  if (!response.data) {
    throw statusError(
      errorMessage({ error: response.error, fallback: "Unable to load form" }),
      response.response,
    );
  }
  return response.data;
};

const formQuery = ({
  formId,
  queryKey,
  get,
}: {
  formId: number | null | undefined;
  queryKey: readonly unknown[];
  get: typeof tasksGetForm;
}) =>
  queryOptions({
    queryKey,
    queryFn: formId == null ? skipToken : () => readForm(get, formId),
  });

/** The form as the signed-in member is served it, filled from their row. */
export const taskFormQuery = (formId: number | null | undefined) =>
  formQuery({
    formId,
    queryKey: queryKeys.taskForm(formId ?? null),
    get: tasksGetForm,
  });

/** The stored form, unfilled: for admin screens that edit, clone or report on it. */
export const adminTaskFormQuery = (formId: number | null | undefined) =>
  formQuery({
    formId,
    queryKey: queryKeys.taskFormAdmin(formId ?? null),
    get: tasksGetFormAdmin,
  });

export function useAdminTaskForm(formId: number | null | undefined) {
  return useQuery(adminTaskFormQuery(formId));
}

export enum FormUpdateFailure {
  /** Someone saved the form since `expectedFormSnapshotId`. */
  Conflict = "conflict",
  Failed = "failed",
}

export type FormUpdateError =
  | { kind: FormUpdateFailure.Conflict }
  /** `message` is the server's refusal, null when it gave none worth showing. */
  | { kind: FormUpdateFailure.Failed; message: string | null };

/** For admin code that acts on the stored form once; a screen that renders
 * it as it changes reads `useAdminTaskForm`. */
export function useAdminTaskFormActions() {
  const queryClient = useQueryClient();
  const invalidateForms = useInvalidateFormsAdmin();

  // A request of its own, not fetchQuery: that would join a screen's fetch
  // already in flight, older read and retries included. Once this read lands,
  // any screen fetch still in flight is cancelled, even one sent after it, so
  // the cache ends on this read.
  const fetchLatest = useCallback(
    async (formId: number): Promise<Result<FormDto, unknown>> => {
      const read = await R.fromPromise(
        readForm(tasksGetFormAdmin, formId),
        (error) => error,
      );
      if (!read.ok) return read;
      const { queryKey } = adminTaskFormQuery(formId);
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, read.value);
      return read;
    },
    [queryClient],
  );

  /** Reloads the form for the screens showing it, rejecting if it fails. */
  const refetch = useCallback(
    (formId: number | undefined) =>
      queryClient.refetchQueries(
        { queryKey: adminTaskFormQuery(formId).queryKey },
        { throwOnError: true },
      ),
    [queryClient],
  );

  const { mutateAsync: updateForm } = useMutation({
    mutationFn: async ({
      formId,
      body,
    }: {
      formId: number;
      body: UpdateFormDto;
    }): Promise<Result<FormDto, FormUpdateError>> => {
      const sent = await R.fromPromise(
        tasksUpdateFormAdmin({ path: { formId }, body }),
        (error): FormUpdateError => {
          console.error("Failed to save form:", error);
          return { kind: FormUpdateFailure.Failed, message: null };
        },
      );
      if (!sent.ok) return sent;
      const response = sent.value;
      if (response.data) return R.success(response.data);
      const { status } = response.response;
      if (status === 409)
        return R.failure({ kind: FormUpdateFailure.Conflict });
      const message = refusalMessage({
        status,
        error: response.error,
        fallback: "",
        sessionExpired: "",
      });
      return R.failure({
        kind: FormUpdateFailure.Failed,
        message: message || null,
      });
    },
    onSuccess: (result, { formId }) => {
      if (!result.ok) return;
      queryClient.setQueryData(
        adminTaskFormQuery(formId).queryKey,
        result.value,
      );
      // Not awaited, so refetching every open field list does not hold up
      // the save.
      void invalidateForms();
    },
  });

  return { fetchLatest, refetch, updateForm };
}

export function useTaskForm(
  formId: number | null | undefined,
  params?: { enabled?: boolean },
) {
  return useQuery({
    ...taskFormQuery(formId),
    enabled: params?.enabled ?? true,
  });
}

export function useInvalidateTaskForms(): () => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.taskFormsAll() }),
    [queryClient],
  );
}
